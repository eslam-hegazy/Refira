package com.refira.dashboard.settlement.service;

import com.refira.dashboard.booking.entity.Booking;
import com.refira.dashboard.booking.entity.BookingReferralCommission;
import com.refira.dashboard.booking.repository.BookingReferralCommissionRepository;
import com.refira.dashboard.booking.repository.BookingRepository;
import com.refira.dashboard.clinic.entity.Clinic;
import com.refira.dashboard.clinic.repository.ClinicRepository;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.notify.TelegramBotService;
import com.refira.dashboard.common.util.MessageResolver;
import com.refira.dashboard.config.settings.PlatformSettingService;
import com.refira.dashboard.ledger.entity.LedgerTransaction;
import com.refira.dashboard.ledger.repository.LedgerTransactionRepository;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.settlement.entity.ClinicSettlement;
import com.refira.dashboard.settlement.repository.ClinicSettlementRepository;
import com.refira.dashboard.user.entity.User;
import com.refira.dashboard.user.repository.UserRepository;
import com.refira.dashboard.wallet.entity.Wallet;
import com.refira.dashboard.wallet.repository.WalletRepository;
import jakarta.validation.constraints.DecimalMin;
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
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class SettlementService {

    private static final Set<String> PAYMENT_METHODS = Set.of("INSTAPAY", "E_WALLET");
    private static final Set<String> SETTLEMENT_TYPES = Set.of("DEBT_PAYMENT", "PREPAID_TOPUP");

    public record PaymentInstructions(
            String instaPayAccount,
            String eWalletNumber,
            BigDecimal currentDebt,
            BigDecimal prepaidBalance,
            BigDecimal creditLimit,
            BigDecimal minSettlementAmount,
            BigDecimal maxSettlementAmount
    ) {}

    public record SubmitSettlementRequest(
            @NotNull @DecimalMin("1.00") BigDecimal amount,
            @NotBlank String settlementType, // DEBT_PAYMENT or PREPAID_TOPUP
            @NotBlank String paymentMethod,  // INSTAPAY or E_WALLET
            @Size(max = 150) String senderAccount,
            @NotBlank @Size(min = 3, max = 120) String transferReference,
            @Size(max = 400) String receiptUrl
    ) {}

    public record ReviewSettlementRequest(
            boolean approved,
            @Size(max = 300) String adminNote
    ) {}

    public record SettlementDetailView(
            Long id,
            Long clinicId,
            String clinicName,
            String clinicCity,
            String doctorName,
            String doctorPhone,
            BigDecimal clinicCurrentDebt,
            BigDecimal clinicCreditLimit,
            BigDecimal amount,
            BigDecimal bloggerReleasedAmount,
            BigDecimal platformShareAmount,
            String settlementType,
            String paymentMethod,
            String senderAccount,
            String transferReference,
            String receiptUrl,
            String status,
            String adminNote,
            Long submittedByUserId,
            Long reviewedByAdminId,
            String reviewedByName,
            Instant reviewedAt,
            Instant createdAt
    ) {}

    private final ClinicSettlementRepository settlementRepository;
    private final ClinicRepository clinicRepository;
    private final BookingRepository bookingRepository;
    private final BookingReferralCommissionRepository referralCommissionRepository;
    private final WalletRepository walletRepository;
    private final LedgerTransactionRepository ledgerRepository;
    private final UserRepository userRepository;
    private final PlatformSettingService settingService;
    private final MessageResolver messages;
    private final TelegramBotService telegramBotService;

    public SettlementService(ClinicSettlementRepository settlementRepository,
                             ClinicRepository clinicRepository,
                             BookingRepository bookingRepository,
                             BookingReferralCommissionRepository referralCommissionRepository,
                             WalletRepository walletRepository,
                             LedgerTransactionRepository ledgerRepository,
                             UserRepository userRepository,
                             PlatformSettingService settingService,
                             MessageResolver messages,
                             TelegramBotService telegramBotService) {
        this.settlementRepository = settlementRepository;
        this.clinicRepository = clinicRepository;
        this.bookingRepository = bookingRepository;
        this.referralCommissionRepository = referralCommissionRepository;
        this.walletRepository = walletRepository;
        this.ledgerRepository = ledgerRepository;
        this.userRepository = userRepository;
        this.settingService = settingService;
        this.messages = messages;
        this.telegramBotService = telegramBotService;
    }

    @Transactional(readOnly = true)
    public PaymentInstructions getPaymentInstructions(AuthenticatedUser doctor) {
        Clinic clinic = clinicRepository.findById(doctor.requireClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));
        return new PaymentInstructions(
                settingService.getString(PlatformSettingService.INSTAPAY_ACCOUNT, "refira@instapay"),
                settingService.getString(PlatformSettingService.EWALLET_NUMBER, "01557888572"),
                clinic.getCurrentDebt(),
                clinic.getPrepaidBalance(),
                clinic.getCreditLimit(),
                settingService.getDecimal(PlatformSettingService.MIN_SETTLEMENT_AMOUNT, new BigDecimal("100.00")),
                settingService.getDecimal(PlatformSettingService.MAX_SETTLEMENT_AMOUNT, new BigDecimal("50000.00"))
        );
    }

    @Transactional
    public ClinicSettlement submit(AuthenticatedUser doctor, SubmitSettlementRequest req) {
        String method = req.paymentMethod().trim().toUpperCase();
        String type = req.settlementType().trim().toUpperCase();
        if (!PAYMENT_METHODS.contains(method)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "paymentMethod must be INSTAPAY or E_WALLET");
        }
        if (!SETTLEMENT_TYPES.contains(type)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "settlementType must be DEBT_PAYMENT or PREPAID_TOPUP");
        }

        BigDecimal minAmt = settingService.getDecimal(PlatformSettingService.MIN_SETTLEMENT_AMOUNT, new BigDecimal("100.00"));
        BigDecimal maxAmt = settingService.getDecimal(PlatformSettingService.MAX_SETTLEMENT_AMOUNT, new BigDecimal("50000.00"));
        if (req.amount().compareTo(minAmt) < 0) {
            throw new BusinessException(HttpStatus.BAD_REQUEST,
                    messages.get("settlement.below.min", minAmt.stripTrailingZeros().toPlainString()));
        }
        if (req.amount().compareTo(maxAmt) > 0) {
            throw new BusinessException(HttpStatus.BAD_REQUEST,
                    messages.get("settlement.above.max", maxAmt.stripTrailingZeros().toPlainString()));
        }

        ClinicSettlement s = new ClinicSettlement();
        s.setClinicId(doctor.requireClinicId());
        s.setAmount(req.amount());
        s.setSettlementType(type);
        s.setPaymentMethod(method);
        s.setSenderAccount(req.senderAccount() != null && !req.senderAccount().isBlank() ? req.senderAccount().trim() : null);
        s.setTransferReference(req.transferReference().trim());
        s.setReceiptUrl(req.receiptUrl());
        s.setStatus("PENDING");
        s.setSubmittedByUserId(doctor.userId());
        ClinicSettlement saved = settlementRepository.save(s);
        telegramBotService.notifySuperAdminsAsync(
                "💳 <b>طلب تسوية عيادة جديد</b>\n"
                        + "🏥 العيادة #" + saved.getClinicId() + "\n"
                        + "💵 المبلغ: <b>" + saved.getAmount().toPlainString() + " ج.م</b> (" + saved.getPaymentMethod() + ")\n"
                        + "🔖 المرجع: <code>" + TelegramBotService.escapeHtml(saved.getTransferReference()) + "</code>"
        );
        return saved;
    }

    @Transactional(readOnly = true)
    public List<ClinicSettlement> listMySettlements(AuthenticatedUser doctor) {
        return settlementRepository.findByClinicIdOrderByCreatedAtDesc(doctor.requireClinicId());
    }

    @Transactional(readOnly = true)
    public Page<SettlementDetailView> listForAdmin(String status, Pageable pageable) {
        Page<ClinicSettlement> page = (status != null && !status.isBlank())
                ? settlementRepository.findByStatusOrderByCreatedAtDesc(status.toUpperCase(), pageable)
                : settlementRepository.findAll(pageable);
        // Batch-fetch clinics & users in 2 IN queries instead of 3N queries
        List<ClinicSettlement> rows = page.getContent();
        Set<Long> clinicIds = rows.stream().map(ClinicSettlement::getClinicId).filter(Objects::nonNull).collect(Collectors.toSet());
        Set<Long> userIds = new HashSet<>();
        for (ClinicSettlement s : rows) {
            if (s.getSubmittedByUserId() != null) userIds.add(s.getSubmittedByUserId());
            if (s.getReviewedByAdminId() != null) userIds.add(s.getReviewedByAdminId());
        }
        Map<Long, Clinic> clinics = clinicIds.isEmpty() ? Map.of() : clinicRepository.findAllById(clinicIds).stream().collect(Collectors.toMap(Clinic::getId, Function.identity()));
        Map<Long, User> users = userIds.isEmpty() ? Map.of() : userRepository.findAllById(userIds).stream().collect(Collectors.toMap(User::getId, Function.identity()));
        return page.map(s -> toDetailView(s, clinics.get(s.getClinicId()),
                s.getSubmittedByUserId() != null ? users.get(s.getSubmittedByUserId()) : null,
                s.getReviewedByAdminId() != null ? users.get(s.getReviewedByAdminId()) : null));
    }

    private SettlementDetailView toDetailView(ClinicSettlement s, Clinic clinic, User doctor, User reviewer) {
        return new SettlementDetailView(
                s.getId(),
                s.getClinicId(),
                clinic != null ? clinic.getName() : "Clinic #" + s.getClinicId(),
                clinic != null ? clinic.getCity() : null,
                doctor != null ? doctor.getFullName() : null,
                doctor != null ? doctor.getWhatsappPhone() : (clinic != null ? clinic.getPhone() : null),
                clinic != null ? clinic.getCurrentDebt() : BigDecimal.ZERO,
                clinic != null ? clinic.getCreditLimit() : BigDecimal.ZERO,
                s.getAmount(),
                s.getBloggerReleasedAmount(),
                s.getPlatformShareAmount(),
                s.getSettlementType(),
                s.getPaymentMethod(),
                s.getSenderAccount(),
                s.getTransferReference(),
                s.getReceiptUrl(),
                s.getStatus(),
                s.getAdminNote(),
                s.getSubmittedByUserId(),
                s.getReviewedByAdminId(),
                reviewer != null ? reviewer.getFullName() : null,
                s.getReviewedAt(),
                s.getCreatedAt()
        );
    }

    /**
     * When Admin approves a clinic settlement (InstaPay/E-Wallet):
     * 1. Reduces clinic current_debt (any surplus goes to prepaid_balance).
     * 2. Marks oldest unsettled completed bookings as settled_with_clinic = true.
     * 3. Automatically releases those bookings' blogger commissions from pending_balance -> available_balance!
     */
    @Transactional
    public ClinicSettlement review(Long settlementId, ReviewSettlementRequest req, AuthenticatedUser admin) {
        ClinicSettlement s = settlementRepository.findByIdForUpdate(settlementId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Settlement not found"));
        if (!"PENDING".equals(s.getStatus())) {
            throw new BusinessException(HttpStatus.CONFLICT, "Settlement has already been reviewed");
        }

        s.setReviewedByAdminId(admin.userId());
        s.setReviewedAt(Instant.now());
        s.setAdminNote(req.adminNote());

        if (!req.approved()) {
            s.setStatus("REJECTED");
            return settlementRepository.save(s);
        }

        s.setStatus("APPROVED");
        Clinic clinic = clinicRepository.findByIdForUpdate(s.getClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));

        BigDecimal remaining = s.getAmount();
        BigDecimal debtPaid = BigDecimal.ZERO;
        if ("PREPAID_TOPUP".equals(s.getSettlementType()) && clinic.getCurrentDebt().compareTo(BigDecimal.ZERO) == 0) {
            clinic.setPrepaidBalance(clinic.getPrepaidBalance().add(remaining));
        } else {
            debtPaid = remaining.min(clinic.getCurrentDebt());
            clinic.setCurrentDebt(clinic.getCurrentDebt().subtract(debtPaid));
            BigDecimal surplus = remaining.subtract(debtPaid);
            if (surplus.compareTo(BigDecimal.ZERO) > 0) {
                clinic.setPrepaidBalance(clinic.getPrepaidBalance().add(surplus));
            }
        }
        // Release pending commissions proportionally (pro-rata) for all unsettled completed bookings (FIFO)
        ReleaseSummary released = releaseBloggerCommissionsForSettledBookings(
                clinic.getId(), debtPaid, clinic.getCurrentDebt(), s.getId(), admin.userId());
        s.setBloggerReleasedAmount(released.bloggerReleased());
        s.setPlatformShareAmount(released.platformShare());

        // Auto-resume bookings if clinic was paused due to credit limit and is now under limit
        if ((clinic.getStatus() == com.refira.dashboard.clinic.entity.ClinicStatus.ACTIVE
                || clinic.getStatus() == com.refira.dashboard.clinic.entity.ClinicStatus.RESTRICTED)
                && clinic.getCurrentDebt().compareTo(clinic.getCreditLimit()) < 0) {
            clinic.setAcceptingBookings(true);
        }
        clinicRepository.save(clinic);

        LedgerTransaction tx = new LedgerTransaction();
        tx.setTxType("CLINIC_SETTLEMENT_APPROVED");
        tx.setClinicId(clinic.getId());
        tx.setReferenceId(s.getId());
        tx.setAmount(s.getAmount());
        tx.setDirection("CREDIT");
        tx.setDescription("Clinic settlement approved (" + s.getPaymentMethod() + " ref: " + s.getTransferReference()
                + ") — Blogger released: " + released.bloggerReleased().toPlainString()
                + ", Platform share: " + released.platformShare().toPlainString()
                + ", Remaining debt: " + clinic.getCurrentDebt().toPlainString());
        tx.setCreatedByUserId(admin.userId());
        ledgerRepository.save(tx);

        ClinicSettlement saved = settlementRepository.save(s);
        telegramBotService.notifyClinicOwnerAsync(
                clinic.getId(),
                "✅ <b>تم اعتماد تسويتك المالية في ريفيرا</b>\n"
                        + "💵 المبلغ: <b>" + saved.getAmount().toPlainString() + " ج.م</b>\n"
                        + "📉 المديونية المتبقية: " + clinic.getCurrentDebt().toPlainString() + " ج.م"
        );
        return saved;
    }

    private record ReleaseSummary(BigDecimal bloggerReleased, BigDecimal platformShare) {}

    private ReleaseSummary releaseBloggerCommissionsForSettledBookings(Long clinicId, BigDecimal paidAmount, BigDecimal remainingClinicDebt, Long settlementId, Long adminId) {
        List<Booking> unsettled = bookingRepository.findUnsettledCompletedByClinicId(clinicId);
        if (unsettled.isEmpty()) {
            return new ReleaseSummary(BigDecimal.ZERO, BigDecimal.ZERO);
        }

        // Compute remaining pool to apply across unsettled bookings (handles partial payments & prior prepaid coverage)
        BigDecimal totalRemainingCharges = unsettled.stream()
                .map(b -> b.totalClinicCharge().subtract(b.getSettledAmount()).max(BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal safeDebt = remainingClinicDebt != null ? remainingClinicDebt : BigDecimal.ZERO;
        BigDecimal coveredFromRemaining = totalRemainingCharges.subtract(safeDebt).max(BigDecimal.ZERO);
        BigDecimal pool = coveredFromRemaining.max(paidAmount != null ? paidAmount : BigDecimal.ZERO);

        BigDecimal totalBloggerReleased = BigDecimal.ZERO;
        BigDecimal totalPlatformShare = BigDecimal.ZERO;

        for (Booking b : unsettled) {
            if (pool.compareTo(BigDecimal.ZERO) <= 0) {
                break;
            }
            BigDecimal charge = b.totalClinicCharge();
            if (charge.compareTo(BigDecimal.ZERO) <= 0) {
                b.setSettledWithClinic(true);
                bookingRepository.save(b);
                continue;
            }

            BigDecimal alreadySettled = b.getSettledAmount();
            BigDecimal remainingCharge = charge.subtract(alreadySettled).max(BigDecimal.ZERO);
            if (remainingCharge.compareTo(BigDecimal.ZERO) <= 0) {
                b.setSettledWithClinic(true);
                bookingRepository.save(b);
                continue;
            }

            BigDecimal apply = pool.min(remainingCharge);
            pool = pool.subtract(apply);
            BigDecimal newSettled = alreadySettled.add(apply);
            boolean nowFullySettled = newSettled.compareTo(charge) >= 0;
            if (nowFullySettled) {
                newSettled = charge;
            }
            b.setSettledAmount(newSettled);
            b.setSettledWithClinic(nowFullySettled);

            BigDecimal pctSettled = newSettled.multiply(new BigDecimal("100"))
                    .divide(charge, 0, RoundingMode.HALF_UP);

            // Pro-rata blogger commission release (exact remaining on full settlement to avoid any rounding drift)
            BigDecimal bloggerReleaseNow = BigDecimal.ZERO;
            if (b.getBloggerUserId() != null && b.getBloggerCommissionAmount().compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal targetBloggerTotal = nowFullySettled
                        ? b.getBloggerCommissionAmount()
                        : b.getBloggerCommissionAmount().multiply(newSettled)
                                .divide(charge, 2, RoundingMode.HALF_UP)
                                .min(b.getBloggerCommissionAmount());
                BigDecimal incremental = targetBloggerTotal.subtract(b.getBloggerReleasedAmount()).max(BigDecimal.ZERO);

                if (incremental.compareTo(BigDecimal.ZERO) > 0) {
                    Wallet wallet = walletRepository.findByUserIdForUpdate(b.getBloggerUserId()).orElse(null);
                    if (wallet != null) {
                        BigDecimal release = incremental.min(wallet.getPendingBalance());
                        if (release.compareTo(BigDecimal.ZERO) > 0) {
                            wallet.setPendingBalance(wallet.getPendingBalance().subtract(release));
                            wallet.setAvailableBalance(wallet.getAvailableBalance().add(release));
                            walletRepository.save(wallet);

                            b.setBloggerReleasedAmount(b.getBloggerReleasedAmount().add(release));
                            bloggerReleaseNow = release;
                            totalBloggerReleased = totalBloggerReleased.add(release);

                            BigDecimal platformSliceForLog = b.getPlatformFeeAmount().multiply(apply)
                                    .divide(charge, 2, RoundingMode.HALF_UP);

                            LedgerTransaction tx = new LedgerTransaction();
                            tx.setTxType("BLOGGER_COMMISSION_RELEASED");
                            tx.setWalletId(wallet.getId());
                            tx.setBookingId(b.getId());
                            tx.setReferenceId(settlementId);
                            tx.setAmount(release);
                            tx.setDirection("CREDIT");
                            tx.setDescription((nowFullySettled ? "Full settlement (" : "Partial settlement (")
                                    + pctSettled.toPlainString() + "%) for " + b.getBookingCode()
                                    + " — clinic paid " + apply.toPlainString() + " of " + charge.toPlainString()
                                    + " (your share: " + release.toPlainString()
                                    + ", platform share: " + platformSliceForLog.toPlainString() + ")");
                            tx.setCreatedByUserId(adminId);
                            ledgerRepository.save(tx);
                        }
                    }
                }
            }

            // Platform share from this payment slice
            BigDecimal partnerRefAmt = b.getPartnerReferralAmount() != null ? b.getPartnerReferralAmount() : BigDecimal.ZERO;
            BigDecimal platformShareNow = partnerRefAmt.compareTo(BigDecimal.ZERO) > 0
                    ? b.getPlatformFeeAmount().multiply(apply).divide(charge, 2, RoundingMode.HALF_UP)
                    : apply.subtract(bloggerReleaseNow).max(BigDecimal.ZERO);
            totalPlatformShare = totalPlatformShare.add(platformShareNow);

            bookingRepository.save(b);

            if (nowFullySettled) {
                List<BookingReferralCommission> unsettledRefs = referralCommissionRepository.findByBookingIdAndSettledFalse(b.getId());
                if (!unsettledRefs.isEmpty()) {
                    for (BookingReferralCommission ref : unsettledRefs) {
                        ref.setSettled(true);
                        referralCommissionRepository.save(ref);
                        Wallet refWallet = walletRepository.findByUserIdForUpdate(ref.getRecipientUserId()).orElse(null);
                        if (refWallet != null && ref.getAmount().compareTo(BigDecimal.ZERO) > 0) {
                            BigDecimal release = ref.getAmount().min(refWallet.getPendingBalance());
                            if (release.compareTo(BigDecimal.ZERO) > 0) {
                                refWallet.setPendingBalance(refWallet.getPendingBalance().subtract(release));
                                refWallet.setAvailableBalance(refWallet.getAvailableBalance().add(release));
                                walletRepository.save(refWallet);

                                LedgerTransaction tx = new LedgerTransaction();
                                tx.setTxType("PARTNER_REFERRAL_RELEASED");
                                tx.setWalletId(refWallet.getId());
                                tx.setBookingId(b.getId());
                                tx.setReferenceId(settlementId);
                                tx.setAmount(release);
                                tx.setDirection("CREDIT");
                                tx.setDescription(ref.getReferralType() + " released after clinic settlement for " + b.getBookingCode());
                                tx.setCreatedByUserId(adminId);
                                ledgerRepository.save(tx);
                            }
                        }
                    }
                } else if (b.getPartnerReferrerUserId() != null && partnerRefAmt.compareTo(BigDecimal.ZERO) > 0) {
                    Wallet refWallet = walletRepository.findByUserIdForUpdate(b.getPartnerReferrerUserId()).orElse(null);
                    if (refWallet != null) {
                        BigDecimal release = partnerRefAmt.min(refWallet.getPendingBalance());
                        if (release.compareTo(BigDecimal.ZERO) > 0) {
                            refWallet.setPendingBalance(refWallet.getPendingBalance().subtract(release));
                            refWallet.setAvailableBalance(refWallet.getAvailableBalance().add(release));
                            walletRepository.save(refWallet);

                            LedgerTransaction tx = new LedgerTransaction();
                            tx.setTxType("PARTNER_REFERRAL_RELEASED");
                            tx.setWalletId(refWallet.getId());
                            tx.setBookingId(b.getId());
                            tx.setReferenceId(settlementId);
                            tx.setAmount(release);
                            tx.setDirection("CREDIT");
                            tx.setDescription("Partner referral escrow released after clinic settlement for " + b.getBookingCode());
                            tx.setCreatedByUserId(adminId);
                            ledgerRepository.save(tx);
                        }
                    }
                }
            }
        }

        return new ReleaseSummary(totalBloggerReleased, totalPlatformShare);
    }
}
