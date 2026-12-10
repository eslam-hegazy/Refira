package com.refira.dashboard.booking.service;

import com.refira.dashboard.booking.audit.BookingAuditLog;
import com.refira.dashboard.booking.entity.Booking;
import com.refira.dashboard.booking.entity.BookingStatus;
import com.refira.dashboard.booking.repository.BookingAuditLogRepository;
import com.refira.dashboard.booking.repository.BookingRepository;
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
    private final ClinicRepository clinicRepository;
    private final ClinicViolationRepository violationRepository;
    private final WalletRepository walletRepository;
    private final LedgerTransactionRepository ledgerRepository;
    private final UserRepository userRepository;
    private final PlatformSettingService settingService;
    private final MessageResolver messages;

    public BookingManagementService(BookingRepository bookingRepository,
                                    BookingAuditLogRepository auditRepository,
                                    ClinicRepository clinicRepository,
                                    ClinicViolationRepository violationRepository,
                                    WalletRepository walletRepository,
                                    LedgerTransactionRepository ledgerRepository,
                                    UserRepository userRepository,
                                    PlatformSettingService settingService,
                                    MessageResolver messages) {
        this.bookingRepository = bookingRepository;
        this.auditRepository = auditRepository;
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

        // Lock clinic row and resolve Partner-to-Partner referral commission (added as separate clinic commission)
        Clinic clinic = clinicRepository.findByIdForUpdate(booking.getClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));

        Long partnerReferrerId = resolvePartnerReferrerId(booking, clinic);
        if (partnerReferrerId != null && booking.getPriceSnapshot() != null) {
            BigDecimal partnerPct = settingService.getDecimal(PlatformSettingService.PARTNER_REFERRAL_PERCENT, new BigDecimal("1.50"));
            if (partnerPct.compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal rawPartnerAmt = booking.getPriceSnapshot()
                        .multiply(partnerPct)
                        .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
                // Funded from Refira's platform fee (never adds extra cost on clinic or deducts from blogger)
                BigDecimal currentPlatformFee = booking.getPlatformFeeAmount() != null ? booking.getPlatformFeeAmount() : BigDecimal.ZERO;
                BigDecimal partnerAmt = rawPartnerAmt.min(currentPlatformFee);
                if (partnerAmt.compareTo(BigDecimal.ZERO) > 0) {
                    booking.setPlatformFeeAmount(currentPlatformFee.subtract(partnerAmt));
                    booking.setPartnerReferrerUserId(partnerReferrerId);
                    booking.setPartnerReferralPercentSnapshot(partnerPct);
                    booking.setPartnerReferralAmount(partnerAmt);
                }
            }
        }

        BigDecimal totalCharge = booking.totalClinicCharge();
        if (totalCharge.compareTo(BigDecimal.ZERO) > 0) {
            if (clinic.getPrepaidBalance().compareTo(totalCharge) >= 0) {
                clinic.setPrepaidBalance(clinic.getPrepaidBalance().subtract(totalCharge));
                booking.setSettledWithClinic(true);
            } else {
                BigDecimal remainder = totalCharge.subtract(clinic.getPrepaidBalance());
                clinic.setPrepaidBalance(BigDecimal.ZERO);
                clinic.setCurrentDebt(clinic.getCurrentDebt().add(remainder));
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
            if (booking.isSettledWithClinic()) {
                wallet.setAvailableBalance(wallet.getAvailableBalance().add(comm));
            } else {
                wallet.setPendingBalance(wallet.getPendingBalance().add(comm));
            }
            wallet.setTotalEarned(wallet.getTotalEarned().add(comm));
            walletRepository.save(wallet);

            LedgerTransaction bloggerTx = new LedgerTransaction();
            bloggerTx.setTxType(booking.isSettledWithClinic() ? "BLOGGER_COMMISSION_AVAILABLE" : "BLOGGER_COMMISSION_PENDING");
            bloggerTx.setWalletId(wallet.getId());
            bloggerTx.setBookingId(booking.getId());
            bloggerTx.setAmount(comm);
            bloggerTx.setDirection("CREDIT");
            bloggerTx.setDescription("Blogger commission for booking " + booking.getBookingCode());
            bloggerTx.setCreatedByUserId(actorUserId);
            ledgerRepository.save(bloggerTx);
        }

        // Credit Partner-to-Partner referrer wallet (Doctor or Blogger who invited this partner)
        Long referrerId = booking.getPartnerReferrerUserId();
        if (referrerId != null && booking.getPartnerReferralAmount().compareTo(BigDecimal.ZERO) > 0) {
            Wallet refWallet = walletRepository.findByUserIdForUpdate(referrerId)
                    .orElseGet(() -> {
                        Wallet w = new Wallet();
                        w.setUserId(referrerId);
                        return walletRepository.save(w);
                    });
            BigDecimal refAmt = booking.getPartnerReferralAmount();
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
            refTx.setDescription("Partner referral commission (" + booking.getPartnerReferralPercentSnapshot() + "%) for booking " + booking.getBookingCode());
            refTx.setCreatedByUserId(actorUserId);
            ledgerRepository.save(refTx);
        }

        booking = bookingRepository.save(booking);
        recordAudit(booking.getId(), previous, targetStatus, actorUserId, note);
        return booking;
    }

    private Long resolvePartnerReferrerId(Booking booking, Clinic clinic) {
        // Priority 1: Partner who invited the booking's blogger
        // Guard: skip if the inviter is the same clinic's owner (prevents circular self-charge -> self-payout loop)
        if (booking.getBloggerUserId() != null) {
            User blogger = userRepository.findById(booking.getBloggerUserId()).orElse(null);
            if (blogger != null && blogger.getReferredByUserId() != null
                    && !blogger.getReferredByUserId().equals(blogger.getId())
                    && !blogger.getReferredByUserId().equals(clinic.getOwnerUserId())) {
                User inviter = userRepository.findById(blogger.getReferredByUserId()).orElse(null);
                if (inviter != null && inviter.getStatus() == UserStatus.ACTIVE) {
                    return inviter.getId();
                }
            }
        }
        // Priority 2: Partner who invited the clinic's owner doctor
        if (clinic.getOwnerUserId() != null) {
            User owner = userRepository.findById(clinic.getOwnerUserId()).orElse(null);
            if (owner != null && owner.getReferredByUserId() != null
                    && !owner.getReferredByUserId().equals(owner.getId())) {
                User inviter = userRepository.findById(owner.getReferredByUserId()).orElse(null);
                if (inviter != null && inviter.getStatus() == UserStatus.ACTIVE) {
                    return inviter.getId();
                }
            }
        }
        return null;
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
