package com.refira.dashboard.settlement;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refira.dashboard.booking.entity.Booking;
import com.refira.dashboard.booking.repository.BookingRepository;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(classes = LandingApplication.class)
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PartialSettlementAndPayoutCycleTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired JdbcTemplate jdbc;
    @Autowired BookingRepository bookingRepository;

    @Test
    void partialClinicSettlementReleasesProRataBloggerAndPlatformShares() throws Exception {
        String adminToken = login("admin@refira.com", "Admin@123456");

        // Configure predictable platform fee (4%), min settlement (50), min payout (10)
        putSetting(adminToken, "platform_fee_percent", "4.00");
        putSetting(adminToken, "min_settlement_amount", "50.00");
        putSetting(adminToken, "min_payout_amount", "10.00");

        try {
            // 1. Onboard Doctor + Clinic and Blogger
            jdbc.update("""
                    INSERT INTO landing_leads (lead_type, full_name, entity_name, specialty_or_niche, city, whatsapp_phone, terms_accepted)
                    VALUES ('DOCTOR', 'د. طارق منصور', 'عيادة الشفاء للتجميل', 'DERMATOLOGY', 'Cairo', '01077665544', true)
                    """);
            Long docLeadId = jdbc.queryForObject("SELECT MAX(id) FROM landing_leads", Long.class);
            JsonNode docConv = postJson("/api/v1/admin/leads/" + docLeadId + "/convert", adminToken,
                    """
                    {"email":"partial.doc@refira.test","licenseNumber":"MED-5544","creditLimit":5000}
                    """, 201);
            String doctorToken = login("partial.doc@refira.test", docConv.at("/data/temporaryPassword").asText());

            jdbc.update("""
                    INSERT INTO landing_leads (lead_type, full_name, specialty_or_niche, whatsapp_phone, terms_accepted)
                    VALUES ('BLOGGER', 'ندى خالد', 'BEAUTY', '01188776655', true)
                    """);
            Long blogLeadId = jdbc.queryForObject("SELECT MAX(id) FROM landing_leads", Long.class);
            JsonNode blogConv = postJson("/api/v1/admin/leads/" + blogLeadId + "/convert", adminToken,
                    """
                    {"email":"partial.blogger@refira.test"}
                    """, 201);
            String bloggerToken = login("partial.blogger@refira.test", blogConv.at("/data/temporaryPassword").asText());

            // 2. Doctor creates service: 1000 EGP, 16% blogger (160 EGP) + 4% platform (40 EGP) = 200 EGP total clinic debt
            JsonNode svc = postJson("/api/v1/doctor/services", doctorToken,
                    """
                    {
                      "title":"جلسة نضارة للبشرة",
                      "specialty":"DERMATOLOGY",
                      "offerPrice":1000,
                      "bloggerCommissionPercent":16
                    }
                    """, 201);
            Long serviceId = svc.at("/data/id").asLong();

            // 3. Blogger creates referral link
            JsonNode link = postJson("/api/v1/blogger/links", bloggerToken,
                    "{\"serviceId\":" + serviceId + "}", 201);
            String refCode = link.at("/data/refCode").asText();

            // 4. Patient books via referral link (using clinic/offer public booking endpoint)
            JsonNode publicOffers = mapper.readTree(
                    mvc.perform(get("/api/v1/public/offers"))
                            .andExpect(status().isOk())
                            .andReturn().getResponse().getContentAsString()
            );
            String offerToken = null;
            for (JsonNode o : publicOffers.at("/data")) {
                if ("جلسة نضارة للبشرة".equals(o.at("/title").asText())) {
                    offerToken = o.at("/offerToken").asText();
                    break;
                }
            }
            assertThat(offerToken).isNotNull();

            JsonNode bookingRes = postJson("/api/v1/public/bookings", null,
                    """
                    {
                      "offerToken":"%s",
                      "patientName":"أحمد محمود",
                      "patientPhone":"01033445566",
                      "preferredDate":"2026-12-25",
                      "refCode":"%s"
                    }
                    """.formatted(offerToken, refCode), 201);
            String bookingCode = bookingRes.at("/data/bookingCode").asText();
            String otpCode = bookingRes.at("/data/otpCode").asText();

            // 5. Doctor checks in patient -> COMPLETED (Clinic debt = 200, Blogger pending = 160, available = 0)
            postJson("/api/v1/bookings/check-in", doctorToken,
                    """
                    {"bookingCode":"%s","otpCode":"%s"}
                    """.formatted(bookingCode, otpCode), 200);

            mvc.perform(get("/api/v1/doctor/settlements/instructions")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.currentDebt").value(200));

            mvc.perform(get("/api/v1/blogger/wallet")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.pendingBalance").value(160))
                    .andExpect(jsonPath("$.data.availableBalance").value(0));

            // 6. Doctor submits 50% PARTIAL settlement (100 EGP out of 200 EGP) -> Admin approves!
            JsonNode s1 = postJson("/api/v1/doctor/settlements", doctorToken,
                    """
                    {
                      "amount":100,
                      "settlementType":"DEBT_PAYMENT",
                      "paymentMethod":"INSTAPAY",
                      "senderAccount":"tarek@instapay",
                      "transferReference":"IP-PARTIAL-01"
                    }
                    """, 201);
            Long s1Id = s1.at("/data/id").asLong();

            JsonNode s1Approved = postJson("/api/v1/admin/settlements/" + s1Id + "/review", adminToken,
                    """
                    {"approved":true,"adminNote":"تم استلام 50% من المديونية"}
                    """, 200);
            assertThat(s1Approved.at("/data/bloggerReleasedAmount").decimalValue()).isEqualByComparingTo("80.00");
            assertThat(s1Approved.at("/data/platformShareAmount").decimalValue()).isEqualByComparingTo("20.00");

            // Clinic debt is now 100; Blogger available is IMMEDIATELY 80 (and pending is 80)!
            mvc.perform(get("/api/v1/doctor/settlements/instructions")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.currentDebt").value(100));

            mvc.perform(get("/api/v1/blogger/wallet")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.availableBalance").value(80))
                    .andExpect(jsonPath("$.data.pendingBalance").value(80));

            // 7. Blogger immediately withdraws 50 EGP from the 80 EGP available -> Admin approves payout!
            JsonNode payout = postJson("/api/v1/blogger/payouts", bloggerToken,
                    """
                    {"amount":50,"paymentMethod":"INSTAPAY","destinationAccount":"nada@instapay"}
                    """, 201);
            Long payoutId = payout.at("/data/id").asLong();

            postJson("/api/v1/admin/payouts/" + payoutId + "/review", adminToken,
                    """
                    {"approved":true,"transferReference":"PAY-PARTIAL-01"}
                    """, 200);

            mvc.perform(get("/api/v1/blogger/wallet")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.availableBalance").value(30))
                    .andExpect(jsonPath("$.data.pendingBalance").value(80))
                    .andExpect(jsonPath("$.data.totalWithdrawn").value(50));

            // 8. Doctor submits remaining 50% settlement (100 EGP) -> Admin approves!
            JsonNode s2 = postJson("/api/v1/doctor/settlements", doctorToken,
                    """
                    {
                      "amount":100,
                      "settlementType":"DEBT_PAYMENT",
                      "paymentMethod":"INSTAPAY",
                      "senderAccount":"tarek@instapay",
                      "transferReference":"IP-PARTIAL-02"
                    }
                    """, 201);
            Long s2Id = s2.at("/data/id").asLong();

            JsonNode s2Approved = postJson("/api/v1/admin/settlements/" + s2Id + "/review", adminToken,
                    """
                    {"approved":true,"adminNote":"تم استلام باقي المديونية"}
                    """, 200);
            assertThat(s2Approved.at("/data/bloggerReleasedAmount").decimalValue()).isEqualByComparingTo("80.00");
            assertThat(s2Approved.at("/data/platformShareAmount").decimalValue()).isEqualByComparingTo("20.00");

            // Clinic debt = 0; Blogger pending = 0, available = 30 + 80 = 110!
            mvc.perform(get("/api/v1/doctor/settlements/instructions")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + doctorToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.currentDebt").value(0));

            mvc.perform(get("/api/v1/blogger/wallet")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.availableBalance").value(110))
                    .andExpect(jsonPath("$.data.pendingBalance").value(0))
                    .andExpect(jsonPath("$.data.totalWithdrawn").value(50));

            // 9. Verify booking is fully settled & ledger contains both partial (50%) and full (100%) release entries
            Long bookingId = jdbc.queryForObject("SELECT id FROM bookings WHERE booking_code = ?", Long.class, bookingCode);
            Booking booking = bookingRepository.findById(bookingId).orElseThrow();
            assertThat(booking.isSettledWithClinic()).isTrue();
            assertThat(booking.getSettledAmount()).isEqualByComparingTo("200.00");
            assertThat(booking.getBloggerReleasedAmount()).isEqualByComparingTo("160.00");

            String ledgerJson = mvc.perform(get("/api/v1/blogger/wallet/ledger")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken))
                    .andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString();
            assertThat(ledgerJson).contains("Partial settlement (50%)");
            assertThat(ledgerJson).contains("Full settlement (100%)");
            assertThat(ledgerJson).contains("your share: 80.00, platform share: 20.00");
        } finally {
            putSetting(adminToken, "min_settlement_amount", "100.00");
            putSetting(adminToken, "min_payout_amount", "0.00");
        }
    }

    private void putSetting(String adminToken, String key, String value) throws Exception {
        mvc.perform(put("/api/v1/admin/settings/" + key)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"value\":\"" + value + "\"}"))
                .andExpect(status().isOk());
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
        var req = post(url).contentType(MediaType.APPLICATION_JSON).content(body);
        if (token != null) {
            req.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
        }
        MvcResult res = mvc.perform(req).andExpect(status().is(expectedStatus)).andReturn();
        return mapper.readTree(res.getResponse().getContentAsString());
    }
}
