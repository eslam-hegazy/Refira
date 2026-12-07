package com.refira.website.common.util;

import com.refira.dashboard.config.AppProperties;
import com.refira.website.common.exception.BusinessException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.spec.IvParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.Base64;

/**
 * Deterministic SIV-style authenticated encryption (AES-256-CTR + HMAC-SHA256)
 * for opaque, tamper-proof public URL tokens (offers: "ofr_...", clinics: "cln_...").
 *
 * Security properties:
 * - Hides sequential numeric database IDs from public URLs (prevents ID enumeration).
 * - Domain-separated ("offer" vs "clinic") so an offer token cannot be replayed as a clinic token.
 * - Authenticated with constant-time MAC verification (rejects tampered or raw numeric IDs with 404).
 * - Deterministic per server secret so shared links & bookmarks remain stable across restarts.
 */
@Component
public class PublicIdCipher {

    public static final String OFFER_PREFIX = "ofr_";
    public static final String CLINIC_PREFIX = "cln_";
    private static final String OFFER_DOMAIN = "offer";
    private static final String CLINIC_DOMAIN = "clinic";
    private static final int TAG_LEN = 8;
    private static final int PAYLOAD_LEN = 8; // 64-bit Long ID
    private static final int TOTAL_LEN = TAG_LEN + PAYLOAD_LEN;

    private final SecretKeySpec encKey;
    private final SecretKeySpec macKey;

    public PublicIdCipher(AppProperties props) {
        String secret = props.jwt().secret();
        this.encKey = new SecretKeySpec(sha256("refira-public-id-enc:v1:" + secret), "AES");
        this.macKey = new SecretKeySpec(sha256("refira-public-id-mac:v1:" + secret), "HmacSHA256");
    }

    public String encodeOfferId(long id) {
        return OFFER_PREFIX + encrypt(OFFER_DOMAIN, id);
    }

    public long decodeOfferId(String token) {
        return decrypt(OFFER_PREFIX, OFFER_DOMAIN, token, "Offer not found");
    }

    public String encodeClinicId(long id) {
        return CLINIC_PREFIX + encrypt(CLINIC_DOMAIN, id);
    }

    public long decodeClinicId(String token) {
        return decrypt(CLINIC_PREFIX, CLINIC_DOMAIN, token, "Clinic not found");
    }

    private String encrypt(String domain, long id) {
        try {
            byte[] tag = computeTag(domain, id);
            byte[] iv = deriveIv(domain, tag);
            byte[] plaintext = ByteBuffer.allocate(PAYLOAD_LEN).putLong(id).array();

            Cipher cipher = Cipher.getInstance("AES/CTR/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, encKey, new IvParameterSpec(iv));
            byte[] ciphertext = cipher.doFinal(plaintext);

            byte[] combined = new byte[TOTAL_LEN];
            System.arraycopy(tag, 0, combined, 0, TAG_LEN);
            System.arraycopy(ciphertext, 0, combined, TAG_LEN, PAYLOAD_LEN);
            return Base64.getUrlEncoder().withoutPadding().encodeToString(combined);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to encode public identifier", e);
        }
    }

    private long decrypt(String expectedPrefix, String domain, String token, String notFoundMessage) {
        if (token == null || !token.startsWith(expectedPrefix)) {
            throw new BusinessException(HttpStatus.NOT_FOUND, notFoundMessage);
        }
        String encoded = token.substring(expectedPrefix.length());
        if (encoded.isEmpty() || encoded.length() > 32) {
            throw new BusinessException(HttpStatus.NOT_FOUND, notFoundMessage);
        }
        try {
            byte[] combined = Base64.getUrlDecoder().decode(encoded);
            if (combined.length != TOTAL_LEN) {
                throw new BusinessException(HttpStatus.NOT_FOUND, notFoundMessage);
            }
            byte[] tag = Arrays.copyOfRange(combined, 0, TAG_LEN);
            byte[] ciphertext = Arrays.copyOfRange(combined, TAG_LEN, TOTAL_LEN);
            byte[] iv = deriveIv(domain, tag);

            Cipher cipher = Cipher.getInstance("AES/CTR/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, encKey, new IvParameterSpec(iv));
            byte[] plaintext = cipher.doFinal(ciphertext);
            long id = ByteBuffer.wrap(plaintext).getLong();
            if (id <= 0) {
                throw new BusinessException(HttpStatus.NOT_FOUND, notFoundMessage);
            }

            byte[] expectedTag = computeTag(domain, id);
            if (!MessageDigest.isEqual(tag, expectedTag)) {
                throw new BusinessException(HttpStatus.NOT_FOUND, notFoundMessage);
            }
            return id;
        } catch (BusinessException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BusinessException(HttpStatus.NOT_FOUND, notFoundMessage);
        }
    }

    private byte[] computeTag(String domain, long id) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(macKey);
        byte[] full = mac.doFinal((domain + ":" + id).getBytes(StandardCharsets.UTF_8));
        return Arrays.copyOf(full, TAG_LEN);
    }

    private byte[] deriveIv(String domain, byte[] tag) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(encKey);
        mac.update(("iv:" + domain + ":").getBytes(StandardCharsets.UTF_8));
        byte[] full = mac.doFinal(tag);
        return Arrays.copyOf(full, 16);
    }

    private static byte[] sha256(String input) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(input.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
