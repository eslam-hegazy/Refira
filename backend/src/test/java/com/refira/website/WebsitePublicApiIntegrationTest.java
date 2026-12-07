package com.refira.website;

import com.refira.landing.LandingApplication;
import com.refira.website.common.util.PublicIdCipher;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(classes = LandingApplication.class)
@AutoConfigureMockMvc
@ActiveProfiles("test")
class WebsitePublicApiIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired PublicIdCipher idCipher;

    @Test
    void encryptedTokensAndSecurityGuardrailsPass() throws Exception {
        // 1. PublicIdCipher deterministic roundtrip & domain separation
        String offerToken = idCipher.encodeOfferId(42L);
        String clinicToken = idCipher.encodeClinicId(42L);
        assertThat(offerToken).startsWith("ofr_");
        assertThat(clinicToken).startsWith("cln_");
        assertThat(offerToken).isEqualTo(idCipher.encodeOfferId(42L));
        assertThat(idCipher.decodeOfferId(offerToken)).isEqualTo(42L);
        assertThat(idCipher.decodeClinicId(clinicToken)).isEqualTo(42L);

        // 2. Public offers list is accessible without JWT and includes security headers
        mvc.perform(get("/api/v1/public/offers"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(jsonPath("$.success").value(true));

        // 3. Raw numeric IDs are REJECTED (prevents sequential ID enumeration)
        mvc.perform(get("/api/v1/public/offers/1"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false));

        mvc.perform(get("/api/v1/public/clinics/1"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false));

        // 4. Cross-domain token replay & tampered tokens are REJECTED
        mvc.perform(get("/api/v1/public/offers/" + clinicToken))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/public/clinics/" + offerToken))
                .andExpect(status().isNotFound());
        String tampered = offerToken.substring(0, offerToken.length() - 1) + (offerToken.endsWith("A") ? "B" : "A");
        mvc.perform(get("/api/v1/public/offers/" + tampered))
                .andExpect(status().isNotFound());

        // 5. Unknown referral code returns 404
        mvc.perform(get("/api/v1/public/r/NONEXISTENT"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false));

        // 6. Invalid booking request returns 400 validation error
        mvc.perform(post("/api/v1/public/bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));

        // 7. Swagger UI & OpenAPI docs are NOT exposed
        MvcResult swaggerRes = mvc.perform(get("/swagger-ui/index.html")).andReturn();
        assertThat(swaggerRes.getResponse().getStatus()).isIn(401, 403, 404);

        MvcResult apiDocsRes = mvc.perform(get("/v3/api-docs")).andReturn();
        assertThat(apiDocsRes.getResponse().getStatus()).isIn(401, 403, 404);
    }
}
