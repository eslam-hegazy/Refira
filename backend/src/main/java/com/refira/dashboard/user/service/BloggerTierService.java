package com.refira.dashboard.user.service;

import com.refira.dashboard.config.settings.PlatformSettingService;
import com.refira.dashboard.security.Role;
import com.refira.dashboard.user.entity.User;
import com.refira.dashboard.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

/**
 * Manages the 3-level silent Blogger commission tier system:
 * - Tier 1 (Founding / Direct, capped by `blogger_tier1_max_seats` default 20): full advertised commission (e.g. 12%)
 * - Tier 2 (Invited by Tier 1, or direct once Tier 1 seats are full): -1 step (e.g. 10.5%)
 * - Tier 3 (Invited by Tier 2 or Tier 3): -2 steps (e.g. 9.0%)
 */
@Service
public class BloggerTierService {

    public static final int MAX_TIER = 3;

    private final UserRepository userRepository;
    private final PlatformSettingService settingService;

    public BloggerTierService(UserRepository userRepository, PlatformSettingService settingService) {
        this.userRepository = userRepository;
        this.settingService = settingService;
    }

    @Transactional(readOnly = true)
    public int assignTierForNewBlogger(Long referredByUserId) {
        if (referredByUserId != null) {
            User inviter = userRepository.findById(referredByUserId).orElse(null);
            if (inviter != null && inviter.getRole() == Role.BLOGGER) {
                int inviterTier = clampTier(inviter.getCommissionTier());
                return Math.min(MAX_TIER, inviterTier + 1);
            }
        }
        int maxTier1Seats = settingService.getInt(PlatformSettingService.BLOGGER_TIER1_MAX_SEATS, 20);
        long currentTier1Count = userRepository.countByRoleAndCommissionTier(Role.BLOGGER, 1);
        return currentTier1Count < maxTier1Seats ? 1 : 2;
    }

    @Transactional(readOnly = true)
    public int getUserTier(Long userId) {
        if (userId == null) return 1;
        return userRepository.findById(userId)
                .map(u -> clampTier(u.getCommissionTier()))
                .orElse(1);
    }

    @Transactional(readOnly = true)
    public BigDecimal getTierStepPercent() {
        return settingService.getDecimal(PlatformSettingService.BLOGGER_TIER_STEP_PERCENT, new BigDecimal("1.50"));
    }

    @Transactional(readOnly = true)
    public BigDecimal effectiveCommissionPercent(BigDecimal grossServicePercent, int commissionTier) {
        if (grossServicePercent == null) return BigDecimal.ZERO;
        int tier = clampTier(commissionTier);
        if (tier <= 1) return grossServicePercent;
        BigDecimal step = getTierStepPercent();
        BigDecimal deduction = step.multiply(BigDecimal.valueOf(tier - 1));
        BigDecimal effective = grossServicePercent.subtract(deduction);
        return effective.compareTo(BigDecimal.ZERO) > 0 ? effective : BigDecimal.ZERO;
    }

    public static int clampTier(int tier) {
        if (tier < 1) return 1;
        return Math.min(tier, MAX_TIER);
    }
}
