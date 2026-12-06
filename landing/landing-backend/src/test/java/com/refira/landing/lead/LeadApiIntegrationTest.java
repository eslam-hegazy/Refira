package com.refira.landing.lead;

import com.refira.landing.lead.entity.Lead;
import com.refira.landing.lead.repository.LeadRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class LeadApiIntegrationTest {

    private static final String URL = "/api/v1/public/leads";

    @Autowired MockMvc mvc;
    @Autowired LeadRepository repository;

    @BeforeEach
    void clean() {
        repository.deleteAll();
    }

    private static String doctor(String phone) {
        return """
            {"leadType":"DOCTOR","fullName":"د. أحمد علي","entityName":"عيادة سمايل","specialtyOrNiche":"DENTISTRY",
             "city":"القاهرة - التجمع","whatsappPhone":"%s","socialUrl":"https://instagram.com/smile","termsAccepted":true}
            """.formatted(phone);
    }

    @Test
    void createsDoctorLeadInArabicByDefault() throws Exception {
        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(doctor("01012345678")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message", containsString("تم تسجيلك بنجاح")))
                .andExpect(jsonPath("$.data.id").isNumber());
        assertThat(repository.count()).isEqualTo(1);
    }

    @Test
    void returnsEnglishMessagesWhenAcceptLanguageIsEn() throws Exception {
        mvc.perform(post(URL)
                        .header("Accept-Language", "en")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(doctor("01012345670")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.message", containsString("Registration successful")));

        // Duplicate in English
        mvc.perform(post(URL)
                        .header("Accept-Language", "en")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(doctor("01012345670")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message", containsString("already registered")));
    }

    @Test
    void normalizesInternationalAndArabicDigits() throws Exception {
        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(doctor("+20 ١٠١ ٢٣٤ ٥٦٧٨")))
                .andExpect(status().isCreated());
        assertThat(repository.existsByWhatsappPhone("01012345678")).isTrue();
    }

    @Test
    void rejectsWhenTermsNotAccepted() throws Exception {
        String body = doctor("01099998888").replace("\"termsAccepted\":true", "\"termsAccepted\":false");
        mvc.perform(post(URL).header("Accept-Language", "en").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.termsAccepted", containsString("Terms")));
    }

    @Test
    void createsMultiPlatformBloggerLead() throws Exception {
        String body = """
            {
              "leadType":"BLOGGER",
              "fullName":"سارة محمد",
              "specialtyOrNiche":"BEAUTY_SKINCARE",
              "whatsappPhone":"01512345678",
              "termsAccepted":true,
              "socialAccounts":[
                {"platform":"INSTAGRAM","profileUrl":"https://instagram.com/sara","followersCount":45000},
                {"platform":"TIKTOK","profileUrl":"https://tiktok.com/@sara","followersCount":80000}
              ]
            }
            """;
        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated());

        Lead saved = repository.findAll().get(0);
        assertThat(saved.getSocialAccounts()).hasSize(2);
        assertThat(saved.getFollowersCount()).isEqualTo(125_000);
        assertThat(saved.getPlatform()).isEqualTo("INSTAGRAM");
    }

    @Test
    void rejectsDuplicatePlatformsForBlogger() throws Exception {
        String body = """
            {
              "leadType":"BLOGGER",
              "fullName":"سارة محمد",
              "specialtyOrNiche":"BEAUTY_SKINCARE",
              "whatsappPhone":"01512345679",
              "termsAccepted":true,
              "socialAccounts":[
                {"platform":"INSTAGRAM","profileUrl":"https://instagram.com/sara1","followersCount":10000},
                {"platform":"INSTAGRAM","profileUrl":"https://instagram.com/sara2","followersCount":20000}
              ]
            }
            """;
        mvc.perform(post(URL).header("Accept-Language", "en").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors['socialAccounts[1].platform']", containsString("once")));
    }

    @Test
    void honeypotPretendsSuccessButStoresNothing() throws Exception {
        String body = doctor("01012345679").replace("}", ",\"website\":\"http://spam.com\"}");
        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated());
        assertThat(repository.count()).isZero();
    }

    @Test
    void adminEndpointRequiresKey() throws Exception {
        mvc.perform(get("/api/v1/admin/leads")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/admin/leads/stats").header("X-Admin-Key", "test-key"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.total").value(0));
    }
}
