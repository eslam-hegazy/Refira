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
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class PayoutService {

    private static final Set<String> PAYMENT_METHODS = Set.of("INSTAPAY", "E_WALLET");

    public record RequestPayoutCommand(
            @NotNull @DecimalMin("1.00") BigDecimal amount,
            @NotBlank String paymentMethod, // INSTAPAY or E_WALLET
            @NotBlank @Size(min = 4, max = 150) String destinationAccount
    ) {}

    public record ReviewPayoutCommand(
            boolean approved,
            @Size(max = 120) String transferReference,
            @Size(max = 400) String receiptUrl,
            @Size(max = 300) String adminNote
    ) {}

    public record PayoutDetailView(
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
            String receiptUrl,
            String adminNote,
            Long reviewedByAdminId,
            String reviewedByName,
            Instant reviewedAt,
            Instant createdAt
    ) {}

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

    @Transactional(readOnly = true)
    public Wallet getMyWallet(AuthenticatedUser blogger) {
        return walletRepository.findByUserId(blogger.userId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Wallet not found"));
    }

    @Transactional(readOnly = true)
    public Page<LedgerTransaction> getMyLedger(AuthenticatedUser blogger, Pageable pageable) {
        Wallet w = getMyWallet(blogger);
        return ledgerRepository.findByWalletIdOrderByCreatedAtDesc(w.getId(), pageable);
    }

    @Transactional
    public PayoutRequest requestPayout(AuthenticatedUser blogger, RequestPayoutCommand req) {
        String method = req.paymentMethod().trim().toUpperCase();
        if (!PAYMENT_METHODS.contains(method)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "paymentMethod must be INSTAPAY or E_WALLET");
        }

        BigDecimal minPayout = settingService.getDecimal(PlatformSettingService.MIN_PAYOUT_AMOUNT, BigDecimal.ZERO);
        if (req.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Withdrawal amount must be greater than zero");
        }
        if (minPayout.compareTo(BigDecimal.ZERO) > 0 && req.amount().compareTo(minPayout) < 0) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, messages.get("wallet.below.min.payout", minPayout.stripTrailingZeros().toPlainString()));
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
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Wallet not found"));

        if (wallet.getAvailableBalance().compareTo(req.amount()) < 0) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, messages.get("wallet.insufficient.balance"));
        }

        wallet.setAvailableBalance(wallet.getAvailableBalance().subtract(req.amount()));
        wallet.setLockedBalance(wallet.getLockedBalance().add(req.amount()));
        walletRepository.save(wallet);

        PayoutRequest pr = new PayoutRequest();
        pr.setWalletId(wallet.getId());
        pr.setBloggerUserId(blogger.userId());
        pr.setAmount(req.amount());
        pr.setPaymentMethod(method);
        pr.setDestinationAccount(req.destinationAccount().trim());
        pr.setStatus("PENDING");
        return payoutRepository.save(pr);
    }

    @Transactional(readOnly = true)
    public List<PayoutRequest> myPayouts(AuthenticatedUser blogger) {
        return payoutRepository.findByBloggerUserIdOrderByCreatedAtDesc(blogger.userId());
    }

    @Transactional(readOnly = true)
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
        );
    }

    @Transactional
    public PayoutRequest review(Long payoutId, ReviewPayoutCommand req, AuthenticatedUser admin) {
        PayoutRequest pr = payoutRepository.findByIdForUpdate(payoutId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Payout request not found"));
        if (!"PENDING".equals(pr.getStatus())) {
            throw new BusinessException(HttpStatus.CONFLICT, "Payout request has already been reviewed");
        }

        Wallet wallet = walletRepository.findByIdForUpdate(pr.getWalletId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Wallet not found"));

        pr.setReviewedByAdminId(admin.userId());
        pr.setReviewedAt(Instant.now());
        pr.setAdminNote(req.adminNote());

        if (req.approved()) {
            if (req.transferReference() == null || req.transferReference().isBlank()) {
                throw new BusinessException(HttpStatus.BAD_REQUEST, "transferReference is required when approving a payout");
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
            tx.setDescription("Payout sent via " + pr.getPaymentMethod() + " (ref: " + pr.getTransferReference() + ")");
            tx.setCreatedByUserId(admin.userId());
            ledgerRepository.save(tx);
        } else {
            pr.setStatus("REJECTED");
            wallet.setLockedBalance(wallet.getLockedBalance().subtract(pr.getAmount()));
            wallet.setAvailableBalance(wallet.getAvailableBalance().add(pr.getAmount()));
            walletRepository.save(wallet);
        }

        return payoutRepository.save(pr);
    }
}
