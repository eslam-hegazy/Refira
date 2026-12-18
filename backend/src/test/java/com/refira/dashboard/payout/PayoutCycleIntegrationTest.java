package com.refira.dashboard.payout;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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
class PayoutCycleIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired JdbcTemplate jdbc;

    @Test
    void fullBloggerAdminPayoutCycleWithLimitsSavedAndManualWallet() throws Exception {
        String adminToken = login("admin@refira.com", "Admin@123456");

        // 1. Configure explicit payout limits in Admin Settings (min 200, max 1000)
        putSetting(adminToken, "min_payout_amount", "200.00");
        putSetting(adminToken, "max_payout_amount", "1000.00");

        try {
            // 2. Create a blogger via lead conversion
            jdbc.update("""
                    INSERT INTO landing_leads (lead_type, full_name, specialty_or_niche, whatsapp_phone, terms_accepted)
                    VALUES ('BLOGGER', 'مريم حسام', 'LIFESTYLE', '01299887766', true)
                    """);
            Long leadId = jdbc.queryForObject("SELECT MAX(id) FROM landing_leads", Long.class);
            JsonNode converted = postJson("/api/v1/admin/leads/" + leadId + "/convert", adminToken,
                    """
                    {"email":"payout.blogger@refira.test"}
                    """, 201);
            Long bloggerUserId = converted.at("/data/userId").asLong();
            String bloggerToken = login("payout.blogger@refira.test", converted.at("/data/temporaryPassword").asText());

            // 3. Delete wallet row to verify auto-provisioning works without 404
            jdbc.update("DELETE FROM wallets WHERE user_id = ?", bloggerUserId);

            mvc.perform(get("/api/v1/blogger/wallet")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.availableBalance").value(0))
                    .andExpect(jsonPath("$.data.minPayoutAmount").value(200))
                    .andExpect(jsonPath("$.data.maxPayoutAmount").value(1000));

            // 4. Credit 1500 EGP available balance to test limits & full cycle
            jdbc.update("UPDATE wallets SET available_balance = 1500.00, total_earned = 1500.00 WHERE user_id = ?", bloggerUserId);

            // 5. Save default payout wallet account
            mvc.perform(put("/api/v1/blogger/wallet/payout-account")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"paymentMethod":"INSTAPAY","destinationAccount":"mariam@instapay"}
                                    """))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.defaultPaymentMethod").value("INSTAPAY"))
                    .andExpect(jsonPath("$.data.defaultDestinationAccount").value("mariam@instapay"));

            // 6. Enforce min_payout_amount (100 < 200 -> 400)
            mvc.perform(post("/api/v1/blogger/payouts")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"amount":100,"paymentMethod":"INSTAPAY","destinationAccount":"mariam@instapay"}
                                    """))
                    .andExpect(status().isBadRequest());

            // 7. Enforce max_payout_amount (1200 > 1000 -> 400)
            mvc.perform(post("/api/v1/blogger/payouts")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"amount":1200,"paymentMethod":"INSTAPAY","destinationAccount":"mariam@instapay"}
                                    """))
                    .andExpect(status().isBadRequest());

            // 8. Request payout #1 (300 EGP) using SAVED wallet (omitting paymentMethod & destinationAccount)
            JsonNode p1 = postJson("/api/v1/blogger/payouts", bloggerToken,
                    """
                    {"amount":300}
                    """, 201);
            Long payout1Id = p1.at("/data/id").asLong();
            assertThat(p1.at("/data/paymentMethod").asText()).isEqualTo("INSTAPAY");
            assertThat(p1.at("/data/destinationAccount").asText()).isEqualTo("mariam@instapay");
            assertThat(p1.at("/data/status").asText()).isEqualTo("PENDING");

            // 9. Request payout #2 (400 EGP) using MANUAL override (E_WALLET)
            JsonNode p2 = postJson("/api/v1/blogger/payouts", bloggerToken,
                    """
                    {"amount":400,"paymentMethod":"E_WALLET","destinationAccount":"01055443322"}
                    """, 201);
            Long payout2Id = p2.at("/data/id").asLong();
            assertThat(p2.at("/data/paymentMethod").asText()).isEqualTo("E_WALLET");
            assertThat(p2.at("/data/destinationAccount").asText()).isEqualTo("01055443322");

            // Available should now be 1500 - 300 - 400 = 800; Locked = 700
            mvc.perform(get("/api/v1/blogger/wallet")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.availableBalance").value(800))
                    .andExpect(jsonPath("$.data.lockedBalance").value(700));

            // 10. Admin REJECTS payout #1 with clear reason -> funds unlocked back to available
            postJson("/api/v1/admin/payouts/" + payout1Id + "/review", adminToken,
                    """
                    {"approved":false,"adminNote":"بيانات حساب إنستاباي غير مطابقة للاسم"}
                    """, 200);

            // 11. Admin APPROVES payout #2 with transfer reference -> locked deducted & totalWithdrawn += 400
            postJson("/api/v1/admin/payouts/" + payout2Id + "/review", adminToken,
                    """
                    {"approved":true,"transferReference":"VFC-998877","adminNote":"تم التحويل بنجاح"}
                    """, 200);

            // Final wallet check: available = 800 + 300 = 1100, locked = 0, totalWithdrawn = 400
            mvc.perform(get("/api/v1/blogger/wallet")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.availableBalance").value(1100))
                    .andExpect(jsonPath("$.data.lockedBalance").value(0))
                    .andExpect(jsonPath("$.data.totalWithdrawn").value(400));

            // 12. Admin summary accurately reflects approved & rejected payouts
            mvc.perform(get("/api/v1/admin/payouts/summary")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.approvedCount").isNumber())
                    .andExpect(jsonPath("$.data.rejectedCount").isNumber());

            // 13. Blogger ledger includes REQUESTED, REJECTED, and APPROVED entries
            MvcResult ledgerRes = mvc.perform(get("/api/v1/blogger/wallet/ledger")
                            .header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken))
                    .andExpect(status().isOk())
                    .andReturn();
            String ledgerJson = ledgerRes.getResponse().getContentAsString();
            assertThat(ledgerJson).contains("BLOGGER_PAYOUT_REQUESTED");
            assertThat(ledgerJson).contains("BLOGGER_PAYOUT_REJECTED");
            assertThat(ledgerJson).contains("BLOGGER_PAYOUT_APPROVED");
        } finally {
            // Restore defaults so other tests remain unaffected
            putSetting(adminToken, "min_payout_amount", "0.00");
            putSetting(adminToken, "max_payout_amount", "10000.00");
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
        MvcResult res = mvc.perform(post(url)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().is(expectedStatus))
                .andReturn();
        return mapper.readTree(res.getResponse().getContentAsString());
    }
}
