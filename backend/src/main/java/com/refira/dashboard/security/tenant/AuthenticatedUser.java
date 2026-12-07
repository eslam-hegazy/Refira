package com.refira.dashboard.security.tenant;

import com.refira.dashboard.security.Role;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

/**
 * Authenticated principal stored in SecurityContext.
 * clinicId is resolved strictly from JWT/DB (never from request parameters) to prevent IDOR.
 */
public record AuthenticatedUser(
        Long userId,
        String email,
        Role role,
        Long clinicId
) {
    public Collection<? extends GrantedAuthority> authorities() {
        List<GrantedAuthority> list = new ArrayList<>();
        list.add(new SimpleGrantedAuthority("ROLE_" + role.name()));
        for (String perm : role.permissions()) {
            list.add(new SimpleGrantedAuthority(perm));
        }
        return list;
    }

    public Long requireClinicId() {
        if (clinicId == null) {
            throw new IllegalStateException("No clinic bound to authenticated user");
        }
        return clinicId;
    }
}
