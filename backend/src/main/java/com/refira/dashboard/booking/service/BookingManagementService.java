package com.refira.dashboard.booking.service;

import com.refira.dashboard.booking.audit.BookingAuditLog;
import com.refira.dashboard.booking.entity.Booking;
import com.refira.dashboard.booking.entity.BookingReferralCommission;
import com.refira.dashboard.booking.entity.BookingStatus;
import com.refira.dashboard.booking.repository.BookingAuditLogRepository;
import com.refira.dashboard.booking.repository.BookingReferralCommissionRepository;
import com.refira.dashboard.booking.repository.BookingRepository;
import com.refira.dashboard.user.service.BloggerTierService;
import com.refira.dashboard.clinic.entity.Clinic;
import com.refira.dashboard.clinic.entity.ClinicStatus;
import com.refira.dashboard.clinic.entity.ClinicViolation;
import com.refira.dashboard.clinic.repository.ClinicRepository;
import com.refira.dashboard.clinic.repository.ClinicViolationRepository;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.util.MessageResolver;
import com.refira.dashboard.config.settings.PlatformSettingService;
import com.refira.dashboard.ledger.entity.LedgerTransaction;
import com.refira.dashboard.ledger.repository.LedgerTransactionRepository;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.user.entity.User;
import com.refira.dashboard.user.entity.UserStatus;
import com.refira.dashboard.user.repository.UserRepository;
import com.refira.dashboard.wallet.entity.Wallet;
import com.refira.dashboard.wallet.repository.WalletRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import java.util.Set;

@Service
public class BookingManagementService {

    private static final int MAX_OTP_ATTEMPTS = 5;
    private static final Set<BookingStatus> FOLLOWUP_ALLOWED_TARGETS = Set.of(
            BookingStatus.CONTACTED, BookingStatus.CONFIRMED, BookingStatus.NO_SHOW, BookingStatus.CANCELLED
    );
    private static final Set<BookingStatus> CHECKIN_ELIGIBLE_STATUSES = Set.of(
            BookingStatus.NEW, BookingStatus.CONTACTED, BookingStatus.CONFIRMED
    );

    public record FollowUpRequest(
            @NotNull BookingStatus status,
            @Size(max = 500) String receptionNotes
    ) {}

    /** Supports EITHER qrToken (camera scan) OR bookingCode + otpCode (manual entry). */
    public record CheckInRequest(
            @Size(max = 64) String qrToken,
            @Size(max = 20) String bookingCode,
            @Size(max = 10) String otpCode
    ) {}

    public record IssueStrikeRequest(
            Long bookingId,
            boolean forceCompleteBooking,
            @NotBlank @Size(max = 500) String reason
    ) {}

    private final BookingRepository bookingRepository;
    private final BookingAuditLogRepository auditRepository;
    private final BookingReferralCommissionRepository referralCommissionRepository;
    private final ClinicRepository clinicRepository;
    private final ClinicViolationRepository violationRepository;
    private final WalletRepository walletRepository;
    private final LedgerTransactionRepository ledgerRepository;
    private final UserRepository userRepository;
    private final PlatformSettingService settingService;
    private final MessageResolver messages;

    public BookingManagementService(BookingRepository bookingRepository,
                                    BookingAuditLogRepository auditRepository,
                                    BookingReferralCommissionRepository referralCommissionRepository,
                                    ClinicRepository clinicRepository,
                                    ClinicViolationRepository violationRepository,
                                    WalletRepository walletRepository,
                                    LedgerTransactionRepository ledgerRepository,
                                    UserRepository userRepository,
                                    PlatformSettingService settingService,
                                    MessageResolver messages) {
        this.bookingRepository = bookingRepository;
        this.auditRepository = auditRepository;
        this.referralCommissionRepository = referralCommissionRepository;
        this.clinicRepository = clinicRepository;
        this.violationRepository = violationRepository;
        this.walletRepository = walletRepository;
        this.ledgerRepository = ledgerRepository;
        this.userRepository = userRepository;
        this.settingService = settingService;
        this.messages = messages;
    }

    @Transactional(readOnly = true)
    public Page<Booking> listClinicBookings(AuthenticatedUser user, BookingStatus status, Pageable pageable) {
        Long clinicId = user.requireClinicId();
        return status != null
                ? bookingRepository.findByClinicIdAndStatusOrderByCreatedAtDesc(clinicId, status, pageable)
                : bookingRepository.findByClinicIdOrderByCreatedAtDesc(clinicId, pageable);
    }

    @Transactional(readOnly = true)
    public Page<Booking> listAllBookingsForAdmin(Long clinicId, BookingStatus status, Pageable pageable) {
        if (clinicId != null && status != null) {
            return bookingRepository.findByClinicIdAndStatusOrderByCreatedAtDesc(clinicId, status, pageable);
        }
        if (clinicId != null) {
            return bookingRepository.findByClinicIdOrderByCreatedAtDesc(clinicId, pageable);
        }
        if (status != null) {
            return bookingRepository.findByStatusOrderByCreatedAtDesc(status, pageable);
        }
        return bookingRepository.findAllByOrderByCreatedAtDesc(pageable);
    }

    @Transactional
    public Booking updateFollowUp(AuthenticatedUser user, Long bookingId, FollowUpRequest req) {
        if (!FOLLOWUP_ALLOWED_TARGETS.contains(req.status())) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Invalid follow-up status transition");
        }
        Booking booking = bookingRepository.findByIdAndClinicId(bookingId, user.requireClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, messages.get("common.not.found")));

        if (booking.getStatus() == BookingStatus.COMPLETED || booking.getStatus() == BookingStatus.FORCE_COMPLETED) {
            throw new BusinessException(HttpStatus.CONFLICT, messages.get("booking.already.completed"));
        }

        BookingStatus previous = booking.getStatus();
        booking.setStatus(req.status());
        if (req.receptionNotes() != null) {
            booking.setReceptionNotes(req.receptionNotes().trim());
        }
        booking = bookingRepository.save(booking);
        recordAudit(booking.getId(), previous, req.status(), user.userId(), req.receptionNotes());
        return booking;
    }

    @Transactional
    public Booking checkIn(AuthenticatedUser user, CheckInRequest req) {
        Long clinicId = user.requireClinicId();
        boolean viaQr = req.qrToken() != null && !req.qrToken().isBlank();
        boolean viaCode = req.bookingCode() != null && !req.bookingCode().isBlank()
                && req.otpCode() != null && !req.otpCode().isBlank();

        if (!viaQr && !viaCode) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, messages.get("booking.checkin.invalid"));
        }

        Booking booking = viaQr
                ? bookingRepository.findByQrTokenAndClinicIdForUpdate(req.qrToken().trim(), clinicId)
                    .orElseThrow(() -> new BusinessException(HttpStatus.BAD_REQUEST, messages.get("booking.checkin.invalid")))
                : bookingRepository.findByBookingCodeAndClinicIdForUpdate(req.bookingCode().trim().toUpperCase(), clinicId)
                    .orElseThrow(() -> new BusinessException(HttpStatus.BAD_REQUEST, messages.get("booking.checkin.invalid")));

        if (booking.getStatus() == BookingStatus.COMPLETED || booking.getStatus() == BookingStatus.FORCE_COMPLETED) {
            throw new BusinessException(HttpStatus.CONFLICT, messages.get("booking.already.completed"));
        }
        if (!CHECKIN_ELIGIBLE_STATUSES.contains(booking.getStatus())) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Booking cannot be checked in from status: " + booking.getStatus());
        }
        if (booking.getOtpAttempts() >= MAX_OTP_ATTEMPTS) {
            throw new BusinessException(HttpStatus.TOO_MANY_REQUESTS, messages.get("booking.checkin.locked"));
        }

        if (!viaQr && !booking.getOtpCode().equals(req.otpCode().trim())) {
            booking.setOtpAttempts(booking.getOtpAttempts() + 1);
            bookingRepository.save(booking);
            throw new BusinessException(HttpStatus.BAD_REQUEST, messages.get("booking.checkin.invalid"));
        }

        return finalizeCompletedVisit(booking, BookingStatus.COMPLETED, user.userId(),
                viaQr ? "Checked in via QR scan" : "Checked in via manual code + OTP");
    }

    /**
     * Admin anti-bypass enforcement: records a verified strike on a clinic (WARNING -> RESTRICTED -> SUSPENDED)
     * and optionally force-completes a bypassed booking so blogger & platform commissions are protected.
     */
    @Transactional
    public ClinicViolation issueClinicStrike(Long clinicId, IssueStrikeRequest req, AuthenticatedUser admin) {
        Clinic clinic = clinicRepository.findByIdForUpdate(clinicId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));

        if (req.bookingId() != null && req.forceCompleteBooking()) {
            Booking b = bookingRepository.findByIdForUpdate(req.bookingId())
                    .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Booking not found"));
            if (!b.getClinicId().equals(clinicId)) {
                throw new BusinessException(HttpStatus.BAD_REQUEST, "Booking does not belong to this clinic");
            }
            if (b.getStatus() != BookingStatus.COMPLETED && b.getStatus() != BookingStatus.FORCE_COMPLETED) {
                finalizeCompletedVisit(b, BookingStatus.FORCE_COMPLETED, admin.userId(), "Admin force-completed due to bypass violation: " + req.reason());
            }
        }

        int maxStrikes = settingService.getInt(PlatformSettingService.MAX_STRIKES, 3);
        int nextStrike = clinic.getStrikesCount() + 1;
        clinic.setStrikesCount(nextStrike);

        String action;
        if (nextStrike >= maxStrikes) {
            action = "SUSPENDED";
            clinic.setStatus(ClinicStatus.SUSPENDED);
            clinic.setAcceptingBookings(false);
        } else if (nextStrike == 2) {
            action = "RESTRICTED";
            clinic.setStatus(ClinicStatus.RESTRICTED);
            clinic.setCreditLimit(clinic.getCreditLimit().divide(new BigDecimal("2"), 2, RoundingMode.HALF_UP));
        } else {
            action = "WARNING";
        }
        clinicRepository.save(clinic);

        ClinicViolation violation = new ClinicViolation();
        violation.setClinicId(clinicId);
        violation.setBookingId(req.bookingId());
        violation.setReason(req.reason().trim());
        violation.setStrikeNumber(nextStrike);
        violation.setActionTaken(action);
        violation.setCreatedByAdminId(admin.userId());
        return violationRepository.save(violation);
    }

    @Transactional(readOnly = true)
    public List<BookingAuditLog> auditLogs(Long bookingId) {
        return auditRepository.findByBookingIdOrderByCreatedAtAsc(bookingId);
    }

    @Transactional(readOnly = true)
    public List<ClinicViolation> clinicViolations(Long clinicId) {
        return violationRepository.findByClinicIdOrderByCreatedAtDesc(clinicId);
    }

    private Booking finalizeCompletedVisit(Booking booking, BookingStatus targetStatus, Long actorUserId, String note) {
        BookingStatus previous = booking.getStatus();
        booking.setStatus(targetStatus);
        booking.setCheckedInByUserId(actorUserId);
        booking.setCheckedInAt(Instant.now());

        // Lock clinic row and resolve 3-level silent Blogger upline splits + 0.5% Doctor referral
        Clinic clinic = clinicRepository.findByIdForUpdate(booking.getClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));

        BigDecimal tierPoolAmt = booking.getPartnerReferralAmount() != null ? booking.getPartnerReferralAmount() : BigDecimal.ZERO;
        BigDecimal platformFeeAmt = booking.getPlatformFeeAmount() != null ? booking.getPlatformFeeAmount() : BigDecimal.ZERO;
        java.util.List<BookingReferralCommission> referralSplits = new java.util.ArrayList<>();

        // A) Blogger 3-level silent tier upline distribution (funded strictly from the blogger's silent tier pool)
        if (booking.getBloggerUserId() != null && tierPoolAmt.compareTo(BigDecimal.ZERO) > 0 && booking.getPriceSnapshot() != null) {
            User blogger = userRepository.findById(booking.getBloggerUserId()).orElse(null);
            int tier = blogger != null ? BloggerTierService.clampTier(blogger.getCommissionTier()) : 1;
            BigDecimal stepPct = settingService.getDecimal(PlatformSettingService.BLOGGER_TIER_STEP_PERCENT, new BigDecimal("1.50"));
            BigDecimal oneStepAmt = booking.getPriceSnapshot()
                    .multiply(stepPct)
                    .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            BigDecimal remainingPool = tierPoolAmt;

            User upline1 = findEligibleBloggerUpline(blogger, clinic.getOwnerUserId(), null);
            if (upline1 != null && remainingPool.compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal amt1 = (tier == 2) ? remainingPool : oneStepAmt.min(remainingPool);
                if (amt1.compareTo(BigDecimal.ZERO) > 0) {
                    BookingReferralCommission rc1 = new BookingReferralCommission();
                    rc1.setBookingId(booking.getId());
                    rc1.setRecipientUserId(upline1.getId());
                    rc1.setSourceUserId(blogger.getId());
                    rc1.setReferralType("BLOGGER_UPLINE_L1");
                    rc1.setTierLevel(1);
                    rc1.setPercentSnapshot(stepPct);
                    rc1.setAmount(amt1);
                    referralSplits.add(rc1);
                    remainingPool = remainingPool.subtract(amt1);
                }
            }

            if (tier >= 3 && upline1 != null && remainingPool.compareTo(BigDecimal.ZERO) > 0) {
                User upline2 = findEligibleBloggerUpline(upline1, clinic.getOwnerUserId(), blogger.getId());
                if (upline2 != null) {
                    BookingReferralCommission rc2 = new BookingReferralCommission();
                    rc2.setBookingId(booking.getId());
                    rc2.setRecipientUserId(upline2.getId());
                    rc2.setSourceUserId(blogger.getId());
                    rc2.setReferralType("BLOGGER_UPLINE_L2");
                    rc2.setTierLevel(2);
                    rc2.setPercentSnapshot(stepPct);
                    rc2.setAmount(remainingPool);
                    referralSplits.add(rc2);
                    remainingPool = BigDecimal.ZERO;
                }
            }

            // Any unallocated tier pool (e.g., direct Tier-2 signup after Level-1 seats filled) reverts to Refira
            if (remainingPool.compareTo(BigDecimal.ZERO) > 0) {
                platformFeeAmt = platformFeeAmt.add(remainingPool);
            }
        } else if (tierPoolAmt.compareTo(BigDecimal.ZERO) > 0) {
            platformFeeAmt = platformFeeAmt.add(tierPoolAmt);
        }

        // B) Doctor/Clinic referral (default 0.5%, funded strictly from Refira's platform fee — zero extra cost on clinic)
        if (clinic.getOwnerUserId() != null && booking.getPriceSnapshot() != null) {
            BigDecimal doctorRefPct = settingService.getDecimal(PlatformSettingService.DOCTOR_REFERRAL_PERCENT, new BigDecimal("0.50"));
            if (doctorRefPct.compareTo(BigDecimal.ZERO) > 0) {
                User owner = userRepository.findById(clinic.getOwnerUserId()).orElse(null);
                if (owner != null && owner.getReferredByUserId() != null
                        && !owner.getReferredByUserId().equals(owner.getId())) {
                    User clinicInviter = userRepository.findById(owner.getReferredByUserId()).orElse(null);
                    if (clinicInviter != null && clinicInviter.getStatus() == UserStatus.ACTIVE) {
                        BigDecimal rawDocRef = booking.getPriceSnapshot()
                                .multiply(doctorRefPct)
                                .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
                        BigDecimal docRefAmt = rawDocRef.min(platformFeeAmt);
                        if (docRefAmt.compareTo(BigDecimal.ZERO) > 0) {
                            platformFeeAmt = platformFeeAmt.subtract(docRefAmt);
                            BookingReferralCommission rcDoc = new BookingReferralCommission();
                            rcDoc.setBookingId(booking.getId());
                            rcDoc.setRecipientUserId(clinicInviter.getId());
                            rcDoc.setSourceUserId(owner.getId());
                            rcDoc.setReferralType("DOCTOR_REFERRAL");
                            rcDoc.setTierLevel(1);
                            rcDoc.setPercentSnapshot(doctorRefPct);
                            rcDoc.setAmount(docRefAmt);
                            referralSplits.add(rcDoc);
                        }
                    }
                }
            }
        }

        BigDecimal totalReferralAmt = referralSplits.stream()
                .map(BookingReferralCommission::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalReferralPct = referralSplits.stream()
                .map(BookingReferralCommission::getPercentSnapshot)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        booking.setPlatformFeeAmount(platformFeeAmt);
        booking.setPartnerReferralAmount(totalReferralAmt);
        booking.setPartnerReferralPercentSnapshot(totalReferralPct);
        booking.setPartnerReferrerUserId(referralSplits.isEmpty() ? null : referralSplits.getFirst().getRecipientUserId());

        BigDecimal totalCharge = booking.totalClinicCharge();
        BigDecimal prepaidUsed = BigDecimal.ZERO;
        if (totalCharge.compareTo(BigDecimal.ZERO) > 0) {
            if (clinic.getPrepaidBalance().compareTo(totalCharge) >= 0) {
                clinic.setPrepaidBalance(clinic.getPrepaidBalance().subtract(totalCharge));
                prepaidUsed = totalCharge;
                booking.setSettledAmount(totalCharge);
                booking.setSettledWithClinic(true);
            } else {
                prepaidUsed = clinic.getPrepaidBalance();
                BigDecimal remainder = totalCharge.subtract(prepaidUsed);
                clinic.setPrepaidBalance(BigDecimal.ZERO);
                clinic.setCurrentDebt(clinic.getCurrentDebt().add(remainder));
                booking.setSettledAmount(prepaidUsed);
            }
            // Auto-pause clinic offers when debt reaches or exceeds credit_limit
            if (clinic.getCurrentDebt().compareTo(clinic.getCreditLimit()) >= 0) {
                clinic.setAcceptingBookings(false);
            }
            clinicRepository.save(clinic);

            LedgerTransaction clinicTx = new LedgerTransaction();
            clinicTx.setTxType("BOOKING_CLINIC_CHARGE");
            clinicTx.setClinicId(clinic.getId());
            clinicTx.setBookingId(booking.getId());
            clinicTx.setAmount(totalCharge);
            clinicTx.setDirection("DEBIT");
            clinicTx.setDescription("Commission & platform fee for booking " + booking.getBookingCode());
            clinicTx.setCreatedByUserId(actorUserId);
            ledgerRepository.save(clinicTx);
        }

        // Credit blogger wallet: available immediately if clinic prepaid, otherwise pending until clinic settlement
        Long bloggerId = booking.getBloggerUserId();
        if (bloggerId != null && booking.getBloggerCommissionAmount().compareTo(BigDecimal.ZERO) > 0) {
            Wallet wallet = walletRepository.findByUserIdForUpdate(bloggerId)
                    .orElseGet(() -> {
                        Wallet w = new Wallet();
                        w.setUserId(bloggerId);
                        return walletRepository.save(w);
                    });

            BigDecimal comm = booking.getBloggerCommissionAmount();
            BigDecimal immediateAvail;
            if (booking.isSettledWithClinic()) {
                immediateAvail = comm;
            } else if (prepaidUsed.compareTo(BigDecimal.ZERO) > 0 && totalCharge.compareTo(BigDecimal.ZERO) > 0) {
                immediateAvail = comm.multiply(prepaidUsed)
                        .divide(totalCharge, 2, java.math.RoundingMode.HALF_UP)
                        .min(comm);
            } else {
                immediateAvail = BigDecimal.ZERO;
            }
            BigDecimal pendingPart = comm.subtract(immediateAvail).max(BigDecimal.ZERO);

            if (immediateAvail.compareTo(BigDecimal.ZERO) > 0) {
                wallet.setAvailableBalance(wallet.getAvailableBalance().add(immediateAvail));
                booking.setBloggerReleasedAmount(immediateAvail);
            }
            if (pendingPart.compareTo(BigDecimal.ZERO) > 0) {
                wallet.setPendingBalance(wallet.getPendingBalance().add(pendingPart));
            }
            wallet.setTotalEarned(wallet.getTotalEarned().add(comm));
            walletRepository.save(wallet);

            if (immediateAvail.compareTo(BigDecimal.ZERO) > 0) {
                LedgerTransaction availTx = new LedgerTransaction();
                availTx.setTxType("BLOGGER_COMMISSION_AVAILABLE");
                availTx.setWalletId(wallet.getId());
                availTx.setBookingId(booking.getId());
                availTx.setAmount(immediateAvail);
                availTx.setDirection("CREDIT");
                availTx.setDescription("Blogger commission available immediately (covered by clinic prepaid balance) for " + booking.getBookingCode());
                availTx.setCreatedByUserId(actorUserId);
                ledgerRepository.save(availTx);
            }
            if (pendingPart.compareTo(BigDecimal.ZERO) > 0) {
                LedgerTransaction pendingTx = new LedgerTransaction();
                pendingTx.setTxType("BLOGGER_COMMISSION_PENDING");
                pendingTx.setWalletId(wallet.getId());
                pendingTx.setBookingId(booking.getId());
                pendingTx.setAmount(pendingPart);
                pendingTx.setDirection("CREDIT");
                pendingTx.setDescription("Blogger commission pending clinic settlement for " + booking.getBookingCode());
                pendingTx.setCreatedByUserId(actorUserId);
                ledgerRepository.save(pendingTx);
            }
        }

        // Credit all referral recipients (Blogger L1/L2 uplines + Doctor referral) and persist split rows
        for (BookingReferralCommission split : referralSplits) {
            split.setSettled(booking.isSettledWithClinic());
            referralCommissionRepository.save(split);

            Long referrerId = split.getRecipientUserId();
            BigDecimal refAmt = split.getAmount();
            Wallet refWallet = walletRepository.findByUserIdForUpdate(referrerId)
                    .orElseGet(() -> {
                        Wallet w = new Wallet();
                        w.setUserId(referrerId);
                        return walletRepository.save(w);
                    });
            if (booking.isSettledWithClinic()) {
                refWallet.setAvailableBalance(refWallet.getAvailableBalance().add(refAmt));
            } else {
                refWallet.setPendingBalance(refWallet.getPendingBalance().add(refAmt));
            }
            refWallet.setTotalEarned(refWallet.getTotalEarned().add(refAmt));
            walletRepository.save(refWallet);

            LedgerTransaction refTx = new LedgerTransaction();
            refTx.setTxType(booking.isSettledWithClinic() ? "PARTNER_REFERRAL_AVAILABLE" : "PARTNER_REFERRAL_PENDING");
            refTx.setWalletId(refWallet.getId());
            refTx.setBookingId(booking.getId());
            refTx.setAmount(refAmt);
            refTx.setDirection("CREDIT");
            refTx.setDescription(split.getReferralType() + " (" + split.getPercentSnapshot() + "%) for booking " + booking.getBookingCode());
            refTx.setCreatedByUserId(actorUserId);
            ledgerRepository.save(refTx);
        }

        booking = bookingRepository.save(booking);
        recordAudit(booking.getId(), previous, targetStatus, actorUserId, note);
        return booking;
    }

    private User findEligibleBloggerUpline(User child, Long clinicOwnerUserId, Long excludeUserId) {
        if (child == null || child.getReferredByUserId() == null) return null;
        Long inviterId = child.getReferredByUserId();
        if (inviterId.equals(child.getId())) return null;
        if (clinicOwnerUserId != null && inviterId.equals(clinicOwnerUserId)) return null;
        if (excludeUserId != null && inviterId.equals(excludeUserId)) return null;
        User inviter = userRepository.findById(inviterId).orElse(null);
        if (inviter == null || inviter.getStatus() != UserStatus.ACTIVE) return null;
        return inviter;
    }

    private void recordAudit(Long bookingId, BookingStatus from, BookingStatus to, Long userId, String note) {
        BookingAuditLog log = new BookingAuditLog();
        log.setBookingId(bookingId);
        log.setFromStatus(from);
        log.setToStatus(to);
        log.setChangedByUserId(userId);
        log.setNote(note);
        auditRepository.save(log);
    }
}
