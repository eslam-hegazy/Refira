package com.refira.dashboard.security;

import java.util.Set;

/**
 * Extensible RBAC roles mapped to granular permissions.
 * Adding future roles (e.g. FINANCE_ADMIN, SUPPORT_AGENT) only requires adding an enum constant.
 */
public enum Role {
    SUPER_ADMIN(Set.of(
            "ADMIN_LEADS", "ADMIN_SETTINGS", "ADMIN_CLINICS", "ADMIN_SERVICES",
            "ADMIN_BOOKINGS", "ADMIN_VIOLATIONS", "ADMIN_SETTLEMENTS", "ADMIN_PAYOUTS",
            "ADMIN_ANALYTICS", "ADMIN_USERS"
    )),
    FINANCE_ADMIN(Set.of(
            "ADMIN_SETTLEMENTS", "ADMIN_PAYOUTS", "ADMIN_ANALYTICS"
    )),
    SUPPORT_AGENT(Set.of(
            "ADMIN_LEADS", "ADMIN_BOOKINGS", "ADMIN_VIOLATIONS"
    )),
    DOCTOR(Set.of(
            "CLINIC_MANAGE", "SERVICE_MANAGE", "STAFF_MANAGE",
            "BOOKING_VIEW", "BOOKING_FOLLOWUP", "BOOKING_CHECKIN",
            "CLINIC_ANALYTICS", "SETTLEMENT_SUBMIT"
    )),
    RECEPTIONIST(Set.of(
            "BOOKING_VIEW", "BOOKING_FOLLOWUP", "BOOKING_CHECKIN"
    )),
    BLOGGER(Set.of(
            "MARKETPLACE_VIEW", "AFFILIATE_MANAGE", "BLOGGER_ANALYTICS",
            "WALLET_VIEW", "PAYOUT_REQUEST"
    ));

    private final Set<String> permissions;

    Role(Set<String> permissions) {
        this.permissions = permissions;
    }

    public Set<String> permissions() {
        return permissions;
    }
}
