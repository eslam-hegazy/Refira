package com.refira.dashboard.user.repository;

import com.refira.dashboard.security.Role;
import com.refira.dashboard.user.entity.User;
import com.refira.dashboard.user.entity.UserStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByInviteCodeIgnoreCase(String inviteCode);
    Optional<User> findByTelegramLinkToken(String telegramLinkToken);
    List<User> findByRoleAndTelegramChatIdIsNotNullAndDeletedAtIsNull(Role role);
    List<User> findByReferredByUserIdOrderByCreatedAtDesc(Long referredByUserId);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsBySourceLeadId(Long sourceLeadId);
    Page<User> findByRole(Role role, Pageable pageable);
    Page<User> findByStatus(UserStatus status, Pageable pageable);
    Page<User> findByDeletedAtIsNull(Pageable pageable);
    Page<User> findByStatusAndDeletedAtIsNull(UserStatus status, Pageable pageable);
    long countByRole(Role role);
    long countByRoleAndStatus(Role role, UserStatus status);
    long countByRoleAndCommissionTier(Role role, int commissionTier);
}
