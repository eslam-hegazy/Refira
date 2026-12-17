package com.refira.dashboard.payout.service;

import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.util.MessageResolver;
import com.refira.dashboard.config.settings.PlatformSettingService;
import com.refira.dashboard.ledger.entity.LedgerTransaction;
import com.refira.dashboard.ledger.repository.LedgerTransactionRepository;
import com.refira.dashboard.payout.entity.PayoutRequest;
import com.refira.dashboard.payout.repository.PayoutRequestRepository;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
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
import java.time.Instant;
<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/payout/service/PayoutService.java
import java.util.*;
import java.util.function.Function;
=======
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Pattern;
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/payout/service/PayoutService.java
import java.util.stream.Collectors;

@Service
public class PayoutService {

    private static final Set<String> PAYMENT_METHODS = Set.of("INSTAPAY", "E_WALLET");
    private static final Pattern EGYPT_MOBILE = Pattern.compile("^01[0125][0-9]{8}$");

    public record SavePayoutAccountCommand(
            @NotBlank String paymentMethod, // INSTAPAY or E_WALLET
            @NotBlank @Size(min = 4, max = 150) String destinationAccount
    ) {}

    public record RequestPayoutCommand(
            @NotNull @DecimalMin("1.00") BigDecimal amount,
            String paymentMethod,       // optional if using saved wallet account
            @Size(max = 150) String destinationAccount, // optional if using saved wallet account
            Boolean saveAsDefault       // optional: save manual account as blogger's default
    ) {}

    public record ReviewPayoutCommand(
            boolean approved,
            @Size(max = 120) String transferReference,
            @Size(max = 400) String receiptUrl,
            @Size(max = 300) String adminNote
    ) {}

<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/payout/service/PayoutService.java
    public record PayoutDetailView(
=======
    public record WalletView(
            Long id,
            Long userId,
            BigDecimal pendingBalance,
            BigDecimal availableBalance,
            BigDecimal lockedBalance,
            BigDecimal totalEarned,
            BigDecimal totalWithdrawn,
            String defaultPaymentMethod,
            String defaultDestinationAccount,
            BigDecimal minPayoutAmount,
            BigDecimal maxPayoutAmount,
            Instant updatedAt
    ) {}

    public record PayoutView(
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/payout/service/PayoutService.java
            Long id,
            Long walletId,
            Long bloggerUserId,
            String bloggerName,
            String bloggerEmail,
            String bloggerPhone,
            BigDecimal amount,
            String paymentMethod,
            String destinationAccount,
            String status,
            String transferReference,
<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/payout/service/PayoutService.java
            String receiptUrl,
            String adminNote,
            Long reviewedByAdminId,
            String reviewedByName,
=======
            String adminNote,
            Long reviewedByAdminId,
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/payout/service/PayoutService.java
            Instant reviewedAt,
            Instant createdAt
    ) {}

<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/payout/service/PayoutService.java
=======
    public record PayoutSummary(
            long pendingCount,
            BigDecimal pendingAmount,
            long approvedCount,
            BigDecimal approvedAmount,
            long rejectedCount,
            BigDecimal rejectedAmount
    ) {}

>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/payout/service/PayoutService.java
    private final WalletRepository walletRepository;
    private final PayoutRequestRepository payoutRepository;
    private final LedgerTransactionRepository ledgerRepository;
    private final UserRepository userRepository;
    private final PlatformSettingService settingService;
    private final MessageResolver messages;

    public PayoutService(WalletRepository walletRepository,
                         PayoutRequestRepository payoutRepository,
                         LedgerTransactionRepository ledgerRepository,
                         UserRepository userRepository,
                         PlatformSettingService settingService,
                         MessageResolver messages) {
        this.walletRepository = walletRepository;
        this.payoutRepository = payoutRepository;
        this.ledgerRepository = ledgerRepository;
        this.userRepository = userRepository;
        this.settingService = settingService;
        this.messages = messages;
    }

    @Transactional
    public WalletView getMyWallet(AuthenticatedUser blogger) {
        Wallet wallet = walletRepository.findByUserId(blogger.userId())
                .orElseGet(() -> {
                    Wallet w = new Wallet();
                    w.setUserId(blogger.userId());
                    return walletRepository.save(w);
                });
        return toWalletView(wallet);
    }

    @Transactional
    public WalletView savePayoutAccount(AuthenticatedUser blogger, SavePayoutAccountCommand req) {
        String method = validateMethod(req.paymentMethod());
        String account = validateAndNormalizeAccount(method, req.destinationAccount());

<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/payout/service/PayoutService.java
        BigDecimal minPayout = settingService.getDecimal(PlatformSettingService.MIN_PAYOUT_AMOUNT, BigDecimal.ZERO);
        if (req.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Withdrawal amount must be greater than zero");
        }
        if (minPayout.compareTo(BigDecimal.ZERO) > 0 && req.amount().compareTo(minPayout) < 0) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, messages.get("wallet.below.min.payout", minPayout.stripTrailingZeros().toPlainString()));
=======
        Wallet wallet = walletRepository.findByUserIdForUpdate(blogger.userId())
                .orElseGet(() -> {
                    Wallet w = new Wallet();
                    w.setUserId(blogger.userId());
                    return walletRepository.save(w);
                });

        wallet.setDefaultPaymentMethod(method);
        wallet.setDefaultDestinationAccount(account);
        wallet = walletRepository.save(wallet);
        return toWalletView(wallet);
    }

    @Transactional
    public Page<LedgerTransaction> getMyLedger(AuthenticatedUser blogger, Pageable pageable) {
        WalletView w = getMyWallet(blogger);
        return ledgerRepository.findByWalletIdOrderByCreatedAtDesc(w.id(), pageable);
    }

    @Transactional
    public PayoutView requestPayout(AuthenticatedUser blogger, RequestPayoutCommand req) {
        BigDecimal minPayout = settingService.getDecimal(PlatformSettingService.MIN_PAYOUT_AMOUNT, new BigDecimal("100.00"));
        BigDecimal maxPayout = settingService.getDecimal(PlatformSettingService.MAX_PAYOUT_AMOUNT, new BigDecimal("10000.00"));
        if (req.amount().compareTo(minPayout) < 0) {
            throw new BusinessException(HttpStatus.BAD_REQUEST,
                    messages.get("wallet.below.min.payout", minPayout.stripTrailingZeros().toPlainString()));
        }
        if (req.amount().compareTo(maxPayout) > 0) {
            throw new BusinessException(HttpStatus.BAD_REQUEST,
                    messages.get("wallet.above.max.payout", maxPayout.stripTrailingZeros().toPlainString()));
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/payout/service/PayoutService.java
        }

        // Enforce Admin-configurable withdrawal cooldown period (0 = withdraw anytime)
        int cooldownDays = settingService.getInt(PlatformSettingService.PAYOUT_COOLDOWN_DAYS, 0);
        if (cooldownDays > 0) {
            List<PayoutRequest> recent = payoutRepository.findByBloggerUserIdOrderByCreatedAtDesc(blogger.userId());
            for (PayoutRequest prev : recent) {
                if (!"REJECTED".equalsIgnoreCase(prev.getStatus()) && prev.getCreatedAt() != null) {
                    Instant nextAllowed = prev.getCreatedAt().plus(java.time.Duration.ofDays(cooldownDays));
                    if (Instant.now().isBefore(nextAllowed)) {
                        long hoursLeft = Math.max(1, java.time.Duration.between(Instant.now(), nextAllowed).toHours());
                        long daysLeft = (hoursLeft + 23) / 24;
                        throw new BusinessException(HttpStatus.BAD_REQUEST,
                                "You can request a withdrawal once every " + cooldownDays + " day(s). Next withdrawal available in ~" + daysLeft + " day(s).");
                    }
                    break;
                }
            }
        }

        // Pessimistic lock prevents double withdrawal race conditions
        Wallet wallet = walletRepository.findByUserIdForUpdate(blogger.userId())
                .orElseGet(() -> {
                    Wallet w = new Wallet();
                    w.setUserId(blogger.userId());
                    return walletRepository.save(w);
                });

        // Resolve payout method & destination: use manual input if provided, otherwise fall back to saved account
        String rawMethod = (req.paymentMethod() != null && !req.paymentMethod().isBlank())
                ? req.paymentMethod()
                : wallet.getDefaultPaymentMethod();
        String rawAccount = (req.destinationAccount() != null && !req.destinationAccount().isBlank())
                ? req.destinationAccount()
                : wallet.getDefaultDestinationAccount();

        if (rawMethod == null || rawMethod.isBlank() || rawAccount == null || rawAccount.isBlank()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, messages.get("wallet.payout.account.required"));
        }

        String method = validateMethod(rawMethod);
        String account = validateAndNormalizeAccount(method, rawAccount);

        if (wallet.getAvailableBalance().compareTo(req.amount()) < 0) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, messages.get("wallet.insufficient.balance"));
        }

        wallet.setAvailableBalance(wallet.getAvailableBalance().subtract(req.amount()));
        wallet.setLockedBalance(wallet.getLockedBalance().add(req.amount()));

        if (Boolean.TRUE.equals(req.saveAsDefault())
                || (wallet.getDefaultDestinationAccount() == null && req.saveAsDefault() == null)) {
            wallet.setDefaultPaymentMethod(method);
            wallet.setDefaultDestinationAccount(account);
        }
        walletRepository.save(wallet);

        PayoutRequest pr = new PayoutRequest();
        pr.setWalletId(wallet.getId());
        pr.setBloggerUserId(blogger.userId());
        pr.setAmount(req.amount());
        pr.setPaymentMethod(method);
        pr.setDestinationAccount(account);
        pr.setStatus("PENDING");
        pr = payoutRepository.save(pr);

        LedgerTransaction tx = new LedgerTransaction();
        tx.setTxType("BLOGGER_PAYOUT_REQUESTED");
        tx.setWalletId(wallet.getId());
        tx.setReferenceId(pr.getId());
        tx.setAmount(pr.getAmount());
        tx.setDirection("DEBIT");
        tx.setDescription("Withdrawal requested via " + method + " (" + account + ") — pending admin transfer");
        tx.setCreatedByUserId(blogger.userId());
        ledgerRepository.save(tx);

        User user = userRepository.findById(blogger.userId()).orElse(null);
        return toPayoutView(pr, user);
    }

    @Transactional(readOnly = true)
    public List<PayoutView> myPayouts(AuthenticatedUser blogger) {
        User user = userRepository.findById(blogger.userId()).orElse(null);
        return payoutRepository.findByBloggerUserIdOrderByCreatedAtDesc(blogger.userId())
                .stream()
                .map(pr -> toPayoutView(pr, user))
                .toList();
    }

    @Transactional(readOnly = true)
<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/payout/service/PayoutService.java
    public Page<PayoutDetailView> adminList(String status, Pageable pageable) {
        Page<PayoutRequest> page = (status != null && !status.isBlank())
                ? payoutRepository.findByStatusOrderByCreatedAtDesc(status.toUpperCase(), pageable)
                : payoutRepository.findAll(pageable);
        // Batch-fetch bloggers & reviewers in 1 IN query instead of 2N queries
        Set<Long> userIds = new HashSet<>();
        for (PayoutRequest p : page.getContent()) {
            if (p.getBloggerUserId() != null) userIds.add(p.getBloggerUserId());
            if (p.getReviewedByAdminId() != null) userIds.add(p.getReviewedByAdminId());
        }
        Map<Long, User> users = userIds.isEmpty() ? Map.of() : userRepository.findAllById(userIds).stream().collect(Collectors.toMap(User::getId, Function.identity()));
        return page.map(p -> toDetailView(p,
                p.getBloggerUserId() != null ? users.get(p.getBloggerUserId()) : null,
                p.getReviewedByAdminId() != null ? users.get(p.getReviewedByAdminId()) : null));
    }

    private PayoutDetailView toDetailView(PayoutRequest p, User blogger, User reviewer) {
        return new PayoutDetailView(
                p.getId(),
                p.getWalletId(),
                p.getBloggerUserId(),
                blogger != null ? blogger.getFullName() : "Blogger #" + p.getBloggerUserId(),
                blogger != null ? blogger.getEmail() : null,
                blogger != null ? blogger.getWhatsappPhone() : null,
                p.getAmount(),
                p.getPaymentMethod(),
                p.getDestinationAccount(),
                p.getStatus(),
                p.getTransferReference(),
                p.getReceiptUrl(),
                p.getAdminNote(),
                p.getReviewedByAdminId(),
                reviewer != null ? reviewer.getFullName() : null,
                p.getReviewedAt(),
                p.getCreatedAt()
=======
    public Page<PayoutView> adminList(String status, Pageable pageable) {
        Page<PayoutRequest> page = (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status))
                ? payoutRepository.findByStatusOrderByCreatedAtDesc(status.trim().toUpperCase(), pageable)
                : payoutRepository.findAllByOrderByCreatedAtDesc(pageable);

        Set<Long> userIds = page.getContent().stream()
                .map(PayoutRequest::getBloggerUserId)
                .collect(Collectors.toSet());
        Map<Long, User> usersById = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));

        return page.map(pr -> toPayoutView(pr, usersById.get(pr.getBloggerUserId())));
    }

    @Transactional(readOnly = true)
    public PayoutSummary adminSummary() {
        return new PayoutSummary(
                payoutRepository.countByStatus("PENDING"),
                payoutRepository.sumAmountByStatus("PENDING"),
                payoutRepository.countByStatus("APPROVED"),
                payoutRepository.sumAmountByStatus("APPROVED"),
                payoutRepository.countByStatus("REJECTED"),
                payoutRepository.sumAmountByStatus("REJECTED")
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/payout/service/PayoutService.java
        );
    }

    @Transactional
<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/payout/service/PayoutService.java
    public PayoutRequest review(Long payoutId, ReviewPayoutCommand req, AuthenticatedUser admin) {
        PayoutRequest pr = payoutRepository.findByIdForUpdate(payoutId)
=======
    public PayoutView review(Long payoutId, ReviewPayoutCommand req, AuthenticatedUser admin) {
        PayoutRequest pr = payoutRepository.findById(payoutId)
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/payout/service/PayoutService.java
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Payout request not found"));
        if (!"PENDING".equals(pr.getStatus())) {
            throw new BusinessException(HttpStatus.CONFLICT, messages.get("wallet.payout.already.reviewed"));
        }

        Wallet wallet = walletRepository.findByIdForUpdate(pr.getWalletId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Wallet not found"));

        pr.setReviewedByAdminId(admin.userId());
        pr.setReviewedAt(Instant.now());
        pr.setAdminNote(req.adminNote() != null && !req.adminNote().isBlank() ? req.adminNote().trim() : null);

        if (req.approved()) {
            if (req.transferReference() == null || req.transferReference().isBlank()) {
                throw new BusinessException(HttpStatus.BAD_REQUEST, messages.get("wallet.payout.ref.required"));
            }
            pr.setStatus("APPROVED");
            pr.setTransferReference(req.transferReference().trim());
            if (req.receiptUrl() != null && !req.receiptUrl().isBlank()) {
                pr.setReceiptUrl(req.receiptUrl().trim());
            }
            wallet.setLockedBalance(wallet.getLockedBalance().subtract(pr.getAmount()));
            wallet.setTotalWithdrawn(wallet.getTotalWithdrawn().add(pr.getAmount()));
            walletRepository.save(wallet);

            LedgerTransaction tx = new LedgerTransaction();
            tx.setTxType("BLOGGER_PAYOUT_APPROVED");
            tx.setWalletId(wallet.getId());
            tx.setReferenceId(pr.getId());
            tx.setAmount(pr.getAmount());
            tx.setDirection("DEBIT");
            tx.setDescription("Payout sent via " + pr.getPaymentMethod() + " to " + pr.getDestinationAccount()
                    + " (ref: " + pr.getTransferReference() + ")");
            tx.setCreatedByUserId(admin.userId());
            ledgerRepository.save(tx);
        } else {
            pr.setStatus("REJECTED");
            wallet.setLockedBalance(wallet.getLockedBalance().subtract(pr.getAmount()));
            wallet.setAvailableBalance(wallet.getAvailableBalance().add(pr.getAmount()));
            walletRepository.save(wallet);

            LedgerTransaction tx = new LedgerTransaction();
            tx.setTxType("BLOGGER_PAYOUT_REJECTED");
            tx.setWalletId(wallet.getId());
            tx.setReferenceId(pr.getId());
            tx.setAmount(pr.getAmount());
            tx.setDirection("CREDIT");
            tx.setDescription("Withdrawal rejected and refunded to available balance"
                    + (pr.getAdminNote() != null ? " — " + pr.getAdminNote() : ""));
            tx.setCreatedByUserId(admin.userId());
            ledgerRepository.save(tx);
        }

        pr = payoutRepository.save(pr);
        User user = userRepository.findById(pr.getBloggerUserId()).orElse(null);
        return toPayoutView(pr, user);
    }

    // ---------------------------------------------------------------------

    private WalletView toWalletView(Wallet w) {
        BigDecimal minPayout = settingService.getDecimal(PlatformSettingService.MIN_PAYOUT_AMOUNT, new BigDecimal("100.00"));
        BigDecimal maxPayout = settingService.getDecimal(PlatformSettingService.MAX_PAYOUT_AMOUNT, new BigDecimal("10000.00"));
        return new WalletView(
                w.getId(),
                w.getUserId(),
                w.getPendingBalance(),
                w.getAvailableBalance(),
                w.getLockedBalance(),
                w.getTotalEarned(),
                w.getTotalWithdrawn(),
                w.getDefaultPaymentMethod(),
                w.getDefaultDestinationAccount(),
                minPayout,
                maxPayout,
                w.getUpdatedAt()
        );
    }

    private PayoutView toPayoutView(PayoutRequest pr, User user) {
        return new PayoutView(
                pr.getId(),
                pr.getWalletId(),
                pr.getBloggerUserId(),
                user != null ? user.getFullName() : ("Blogger #" + pr.getBloggerUserId()),
                user != null ? user.getEmail() : null,
                user != null ? user.getWhatsappPhone() : null,
                pr.getAmount(),
                pr.getPaymentMethod(),
                pr.getDestinationAccount(),
                pr.getStatus(),
                pr.getTransferReference(),
                pr.getAdminNote(),
                pr.getReviewedByAdminId(),
                pr.getReviewedAt(),
                pr.getCreatedAt()
        );
    }

    private String validateMethod(String rawMethod) {
        String method = rawMethod.trim().toUpperCase();
        if (!PAYMENT_METHODS.contains(method)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "paymentMethod must be INSTAPAY or E_WALLET");
        }
        return method;
    }

    private String validateAndNormalizeAccount(String method, String rawAccount) {
        String trimmed = rawAccount.trim();
        if ("E_WALLET".equals(method)) {
            String normalized = normalizeEgyptPhone(trimmed);
            if (!EGYPT_MOBILE.matcher(normalized).matches()) {
                throw new BusinessException(HttpStatus.BAD_REQUEST, messages.get("wallet.ewallet.invalid"));
            }
            return normalized;
        }
        if (trimmed.length() < 4 || trimmed.length() > 150) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, messages.get("wallet.instapay.invalid"));
        }
        return trimmed;
    }

    private static String normalizeEgyptPhone(String raw) {
        StringBuilder sb = new StringBuilder();
        for (char c : raw.toCharArray()) {
            if (c >= '\u0660' && c <= '\u0669') sb.append((char) ('0' + (c - '\u0660')));
            else if (c >= '\u06F0' && c <= '\u06F9') sb.append((char) ('0' + (c - '\u06F0')));
            else if (Character.isDigit(c) || c == '+') sb.append(c);
        }
        String p = sb.toString();
        if (p.startsWith("+20")) p = "0" + p.substring(3);
        else if (p.startsWith("0020")) p = "0" + p.substring(4);
        else if (p.startsWith("20") && p.length() == 12) p = "0" + p.substring(2);
        return p;
    }
}
