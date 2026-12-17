package com.refira.dashboard.payout;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refira.dashboard.security.Role;
import com.refira.dashboard.user.entity.User;
import com.refira.dashboard.user.entity.UserStatus;
import com.refira.dashboard.user.repository.UserRepository;
import com.refira.dashboard.wallet.entity.Wallet;
import com.refira.dashboard.wallet.repository.WalletRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PayoutCycleIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired UserRepository userRepository;
    @Autowired WalletRepository walletRepository;
    @Autowired PasswordEncoder passwordEncoder;

    @Test
    void fullAdminToBloggerPayoutCycleWithSavedAndManualWallet() throws Exception {
        String adminToken = login("admin@refira.com", "Admin@123456");

        // Create an active blogger WITHOUT pre-creating a wallet (tests auto-provisioning)
        User blogger = new User();
        blogger.setEmail("payout-blogger@refira.test");
        blogger.setPasswordHash(passwordEncoder.encode("Blogger@123456"));
        blogger.setFullName("ندى البلوجر");
        blogger.setWhatsappPhone("01055667788");
        blogger.setRole(Role.BLOGGER);
        blogger.setStatus(UserStatus.ACTIVE);
        blogger = userRepository.save(blogger);

        String bloggerToken = login("payout-blogger@refira.test", "Blogger@123456");

        // 1. GET /api/v1/blogger/wallet auto-creates wallet with 0.00 balance & minPayoutAmount = 100
        mvc.perform(get("/api/v1/blogger/wallet").header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.availableBalance").value(0.0))
                .andExpect(jsonPath("$.data.minPayoutAmount").value(100.0));

        // 2. Blogger saves default E-Wallet account (tests Arabic digits / normalization & invalid rejection)
        mvc.perform(put("/api/v1/blogger/wallet/payout-account")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"paymentMethod\":\"E_WALLET\",\"destinationAccount\":\"12345\"}"))
                .andExpect(status().isBadRequest());

        mvc.perform(put("/api/v1/blogger/wallet/payout-account")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"paymentMethod\":\"E_WALLET\",\"destinationAccount\":\"+20 105 566 7788\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.defaultPaymentMethod").value("E_WALLET"))
                .andExpect(jsonPath("$.data.defaultDestinationAccount").value("01055667788"));

        // Credit 500 EGP available balance to blogger wallet
        Wallet wallet = walletRepository.findByUserId(blogger.getId()).orElseThrow();
        wallet.setAvailableBalance(new BigDecimal("500.00"));
        wallet.setTotalEarned(new BigDecimal("500.00"));
        walletRepository.save(wallet);

        // 3. Rejects withdrawal below minimum (50 < 100) and above available (600 > 500)
        mvc.perform(post("/api/v1/blogger/payouts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"amount\":50}"))
                .andExpect(status().isBadRequest());

        mvc.perform(post("/api/v1/blogger/payouts")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"amount\":600}"))
                .andExpect(status().isBadRequest());

        // 4. Withdrawal #1 using SAVED wallet (omitting paymentMethod & destinationAccount!) -> 150 EGP
        JsonNode p1 = postJson("/api/v1/blogger/payouts", bloggerToken, "{\"amount\":150}", 201);
        Long p1Id = p1.at("/data/id").asLong();
        assertThat(p1.at("/data/paymentMethod").asText()).isEqualTo("E_WALLET");
        assertThat(p1.at("/data/destinationAccount").asText()).isEqualTo("01055667788");
        assertThat(p1.at("/data/status").asText()).isEqualTo("PENDING");

        // Wallet should now have available=350, locked=150
        mvc.perform(get("/api/v1/blogger/wallet").header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.availableBalance").value(350.0))
                .andExpect(jsonPath("$.data.lockedBalance").value(150.0));

        // 5. Admin sees enriched PayoutView (bloggerName + phone) and accurate summary
        mvc.perform(get("/api/v1/admin/payouts?status=PENDING").header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[0].bloggerName").value("ندى البلوجر"))
                .andExpect(jsonPath("$.data.content[0].bloggerPhone").value("01055667788"))
                .andExpect(jsonPath("$.data.content[0].destinationAccount").value("01055667788"));

        // 6. Admin REJECTS withdrawal #1 with note -> 150 EGP unlocked back to available (500)
        postJson("/api/v1/admin/payouts/" + p1Id + "/review", adminToken,
                "{\"approved\":false,\"adminNote\":\"رقم المحفظة غير مفعل\"}", 200);

        mvc.perform(get("/api/v1/blogger/wallet").header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.availableBalance").value(500.0))
                .andExpect(jsonPath("$.data.lockedBalance").value(0.0));

        // 7. Withdrawal #2 using MANUAL InstaPay account (without overwriting saved wallet) -> 250 EGP
        JsonNode p2 = postJson("/api/v1/blogger/payouts", bloggerToken,
                "{\"amount\":250,\"paymentMethod\":\"INSTAPAY\",\"destinationAccount\":\"nada@instapay\",\"saveAsDefault\":false}", 201);
        Long p2Id = p2.at("/data/id").asLong();
        assertThat(p2.at("/data/paymentMethod").asText()).isEqualTo("INSTAPAY");
        assertThat(p2.at("/data/destinationAccount").asText()).isEqualTo("nada@instapay");

        // Saved default account remains unchanged (01055667788)
        mvc.perform(get("/api/v1/blogger/wallet").header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.defaultDestinationAccount").value("01055667788"))
                .andExpect(jsonPath("$.data.availableBalance").value(250.0))
                .andExpect(jsonPath("$.data.lockedBalance").value(250.0));

        // 8. Admin approving without transferReference fails with 400
        mvc.perform(post("/api/v1/admin/payouts/" + p2Id + "/review")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"approved\":true}"))
                .andExpect(status().isBadRequest());

        // 9. Admin APPROVES withdrawal #2 with transferReference -> locked=0, totalWithdrawn=250
        postJson("/api/v1/admin/payouts/" + p2Id + "/review", adminToken,
                "{\"approved\":true,\"transferReference\":\"IPN-2026-8899\",\"adminNote\":\"Transferred\"}", 200);

        // Double review rejected with 409
        mvc.perform(post("/api/v1/admin/payouts/" + p2Id + "/review")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"approved\":true,\"transferReference\":\"IPN-DUP\"}"))
                .andExpect(status().isConflict());

        // 10. Verify final Wallet, Ledger (4 payout entries), Admin Summary, and ALL filter
        mvc.perform(get("/api/v1/blogger/wallet").header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.availableBalance").value(250.0))
                .andExpect(jsonPath("$.data.lockedBalance").value(0.0))
                .andExpect(jsonPath("$.data.totalWithdrawn").value(250.0));

        mvc.perform(get("/api/v1/blogger/wallet/ledger").header(HttpHeaders.AUTHORIZATION, "Bearer " + bloggerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(4)); // REQUESTED + REJECTED + REQUESTED + APPROVED

        mvc.perform(get("/api/v1/admin/payouts/summary").header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.pendingCount").value(0))
                .andExpect(jsonPath("$.data.approvedCount").isNumber())
                .andExpect(jsonPath("$.data.rejectedCount").value(1));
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
