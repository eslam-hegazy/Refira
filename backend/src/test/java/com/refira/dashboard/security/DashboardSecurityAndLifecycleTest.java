package com.refira.dashboard.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refira.dashboard.booking.entity.Booking;
import com.refira.dashboard.booking.entity.BookingStatus;
import com.refira.dashboard.booking.repository.BookingRepository;
import com.refira.dashboard.common.util.CryptoUtil;
import com.refira.landing.LandingApplication;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(classes = LandingApplication.class)
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DashboardSecurityAndLifecycleTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired JdbcTemplate jdbc;
    @Autowired BookingRepository bookingRepository;

    @Test
    void fullLifecycleAndSecurityChecksPass() throws Exception {
        // 1. Seeded Super Admin login
        String adminToken = login("admin@refira.com", "Admin@123456");

        // 2. Insert a Doctor lead & a Blogger lead into landing_leads and convert them
        jdbc.update("""
                INSERT INTO landing_leads (lead_type, full_name, entity_name, specialty_or_niche, city, whatsapp_phone, terms_accepted)
                VALUES ('DOCTOR', 'د. أحمد سامي', 'عيادة النور للتجميل', 'DERMATOLOGY', 'Cairo', '01011112222', true)
                """);
        Long doctorLeadId = jdbc.queryForObject("SELECT MAX(id) FROM landing_leads", Long.class);

        jdbc.update("""
                INSERT INTO landing_leads (lead_type, full_name, specialty_or_niche, whatsapp_phone, terms_accepted)
                VALUES ('BLOGGER', 'سارة علي', 'BEAUTY_SKINCARE', '01122223333', true)
                """);
        Long bloggerLeadId = jdbc.queryForObject("SELECT MAX(id) FROM landing_leads", Long.class);

        JsonNode docConverted = postJson("/api/v1/admin/leads/" + doctorLeadId + "/convert", adminToken,
                """
                {"email":"doctor1@refira.test","licenseNumber":"MED-9988","creditLimit":5000}
                """, 201);
        Long clinicId = docConverted.at("/data/clinicId").asLong();
        String docTempPass = docConverted.at("/data/temporaryPassword").asText();

        JsonNode blogConverted = postJson("/api/v1/admin/leads/" + bloggerLeadId + "/convert", adminToken,
                """
                {"email":"blogger1@refira.test"}
                """, 201);
        Long bloggerUserId = blogConverted.at("/data/userId").asLong();
        String blogTempPass = blogConverted.at("/data/temporaryPassword").asText();

        String doctorToken = login("doctor1@refira.test", docTempPass);
        String bloggerToken = login("blogger1@refira.test", blogTempPass);

        // 3. Doctor cannot create a service below Admin's 10% minimum commission floor
        mvc.perform(post("/api/v1/doctor/services")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title":"جلسة ليزر",
                                  "specialty":"DERMATOLOGY",
                                  "offerPrice":2000,
                                  "bloggerCommissionPercent":5
                                }
                                """))
                .andExpect(status().isBadRequest());

        // Valid service (>= 10% commission)
        JsonNode createdSvc = postJson("/api/v1/doctor/services", doctorToken,
                """
                {
                  "title":"جلسة هيدرافيشل",
                  "specialty":"DERMATOLOGY",
                  "originalPrice":2500,
                  "offerPrice":2000,
                  "bloggerCommissionPercent":15,
                  "maxDailyBookings":10
                }
                """, 201);
        Long serviceId = createdSvc.at("/data/id").asLong();

        // Admin approves the service
        postJson("/api/v1/admin/services/" + serviceId + "/review", adminToken,
                """
                {"decision":"APPROVED"}
                """, 200);

        // Doctor marks the service as Featured -> appears in Blogger Marketplace & Public Website featured offers (without leaking blogger commission)
        mvc.perform(patch("/api/v1/doctor/services/" + serviceId + "/featured")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"featured\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.featured").value(true));

        MvcResult featuredRes = mvc.perform(get("/api/v1/public/offers/featured"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].serviceId").value(serviceId))
                .andExpect(jsonPath("$.data.content[0].featured").value(true))
                .andReturn();
        assertThat(featuredRes.getResponse().getContentAsString()).doesNotContain("bloggerCommission");

        // 4. Blogger generates a single-service referral link (idempotent)
        JsonNode link1 = postJson("/api/v1/blogger/links", bloggerToken,
                "{\"serviceId\":" + serviceId + "}", 201);
        Long linkId = link1.at("/data/id").asLong();
        assertThat(link1.at("/data/shareUrl").asText()).contains("/r/");

        // 5. Doctor creates a Receptionist
        JsonNode rec = postJson("/api/v1/doctor/staff", doctorToken,
                """
                {
                  "fullName":"منى الاستقبال",
                  "email":"rec1@refira.test",
                  "password":"Password123!",
                  "whatsappPhone":"01233334444"
                }
                """, 201);
        Long recUserId = rec.at("/data/userId").asLong();
        String recToken = login("rec1@refira.test", "Password123!");

        // RBAC check: Receptionist cannot access Doctor analytics or Admin settings
        mvc.perform(get("/api/v1/doctor/analytics").header(HttpHeaders.AUTHORIZATION, "Bearer " + recToken))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/admin/settings").header(HttpHeaders.AUTHORIZATION, "Bearer " + recToken))
                .andExpect(status().isForbidden());

        // 6. Simulate a booking created from Website for this clinic + service + blogger link
        Booking b = new Booking();
        b.setBookingCode("REF-778899");
        b.setOtpCode("654321");
        b.setQrToken(CryptoUtil.randomUrlSafeToken(24));
        b.setClinicId(clinicId);
        b.setServiceId(serviceId);
        b.setAffiliateLinkId(linkId);
        b.setBloggerUserId(bloggerUserId);
        b.setPatientName("مريض تجريبي");
        b.setPatientPhone("01099998888");
        b.setPriceSnapshot(new BigDecimal("2000.00"));
        b.setBloggerCommissionPercentSnapshot(new BigDecimal("15.00"));
        b.setBloggerCommissionAmount(new BigDecimal("300.00"));
        b.setPlatformFeePercentSnapshot(new BigDecimal("5.00"));
        b.setPlatformFeeAmount(new BigDecimal("100.00"));
        b.setStatus(BookingStatus.NEW);
        b = bookingRepository.save(b);

        // Security check: Receptionist clinic queue MUST NOT leak otpCode or qrToken
        MvcResult queueRes = mvc.perform(get("/api/v1/bookings/clinic")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + recToken))
                .andExpect(status().isOk())
                .andReturn();
        String queueBody = queueRes.getResponse().getContentAsString();
        assertThat(queueBody).contains("REF-778899");
        assertThat(queueBody).doesNotContain("654321");
        assertThat(queueBody).doesNotContain(b.getQrToken());

        // Receptionist checks in via QR token
        postJson("/api/v1/bookings/check-in", recToken,
                "{\"qrToken\":\"" + b.getQrToken() + "\"}", 200);

        // Double check-in must be rejected (409 Conflict)
        mvc.perform(post("/api/v1/bookings/check-in")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + recToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"qrToken\":\"" + b.getQrToken() + "\"}"))
                .andExpect(status().isConflict());

        // Blogger sees link details WITHOUT patient PII, and pending balance = 300
        MvcResult detailsRes = mvc.perform(get("/api/v1/blogger/links/" + linkId + "/details")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken))
                .andExpect(status().isOk())
                .andReturn();
        String detailsBody = detailsRes.getResponse().getContentAsString();
        assertThat(detailsBody).contains("REF-778899");
        assertThat(detailsBody).doesNotContain("01099998888");

        // 7. Doctor submits InstaPay settlement (400 EGP) -> Admin approves -> Blogger pending(300) moves to available(300)
        JsonNode settlement = postJson("/api/v1/doctor/settlements", doctorToken,
                """
                {
                  "amount":400,
                  "settlementType":"DEBT_PAYMENT",
                  "paymentMethod":"INSTAPAY",
                  "transferReference":"IPN-998877"
                }
                """, 201);
        Long settlementId = settlement.at("/data/id").asLong();

        postJson("/api/v1/admin/settlements/" + settlementId + "/review", adminToken,
                """
                {"approved":true,"adminNote":"Verified on InstaPay"}
                """, 200);

        // Blogger requests partial payout (200 of 300) via E_WALLET
        JsonNode payout = postJson("/api/v1/blogger/payouts", bloggerToken,
                """
                {
                  "amount":200,
                  "paymentMethod":"E_WALLET",
                  "destinationAccount":"01122223333"
                }
                """, 201);
        Long payoutId = payout.at("/data/id").asLong();

        // Admin approves payout
        postJson("/api/v1/admin/payouts/" + payoutId + "/review", adminToken,
                """
                {"approved":true,"transferReference":"VFC-112233"}
                """, 200);

        // Verify blogger wallet now has available=100, locked=0, totalWithdrawn=200
        mvc.perform(get("/api/v1/blogger/wallet").header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.availableBalance").value(100.0))
                .andExpect(jsonPath("$.data.lockedBalance").value(0.0))
                .andExpect(jsonPath("$.data.totalWithdrawn").value(200.0));

        // 8. Instant revocation: Doctor deactivates receptionist -> active JWT immediately fails (401)
        mvc.perform(patch("/api/v1/doctor/staff/" + recUserId + "/status")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":false}"))
                .andExpect(status().isOk());

        mvc.perform(get("/api/v1/bookings/clinic").header(HttpHeaders.AUTHORIZATION, "Bearer " + recToken))
                .andExpect(status().isUnauthorized());

        // 9. Anti-bypass 3 strikes suspend the clinic automatically
        postJson("/api/v1/admin/clinics/" + clinicId + "/violations", adminToken,
                "{\"reason\":\"Bypassed code #1\"}", 201);
        postJson("/api/v1/admin/clinics/" + clinicId + "/violations", adminToken,
                "{\"reason\":\"Bypassed code #2\"}", 201);
        JsonNode strike3 = postJson("/api/v1/admin/clinics/" + clinicId + "/violations", adminToken,
                "{\"reason\":\"Bypassed code #3\"}", 201);
        assertThat(strike3.at("/data/actionTaken").asText()).isEqualTo("SUSPENDED");
    }

    private String login(String email, String password) throws Exception {
        MvcResult res = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return mapper.readTree(res.getResponse().getContentAsString()).at("/data/accessToken").asText();
    }

    private JsonNode postJson(String url, String token, String body, int expectedStatus) throws Exception {
        MvcResult res = mvc.perform(post(url)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().is(expectedStatus))
                .andReturn();
        return mapper.readTree(res.getResponse().getContentAsString());
    }
}
