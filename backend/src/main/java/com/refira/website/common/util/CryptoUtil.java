package com.refira.website.common.util;

import java.security.SecureRandom;
import java.util.Base64;

public final class CryptoUtil {
    private static final SecureRandom RNG = new SecureRandom();

    private CryptoUtil() {}

    public static String randomBookingCode() {
        int n = 100000 + RNG.nextInt(900000);
        return "REF-" + n;
    }

    public static String randomOtp6() {
        int n = 100000 + RNG.nextInt(900000);
        return String.valueOf(n);
    }

    public static String randomQrToken() {
        byte[] bytes = new byte[32];
        RNG.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
