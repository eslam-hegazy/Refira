package com.refira.dashboard.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refira.landing.LandingApplication;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(classes = LandingApplication.class)
@AutoConfigureMockMvc
@ActiveProfiles("test")
class FullSystemE2EScenarioTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;

    @Test
    void fullPartnerReferralOnboardingMobileUploadAndEncryptedBookingFlowPasses() throws Exception {
        // 1. Public config returns official support WhatsApp (+201557888572) & partner referral % (1.50)
        mvc.perform(get("/api/v1/public/config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.supportWhatsappPhone").value("+201557888572"))
                .andExpect(jsonPath("$.data.partnerReferralPercent").value(1.5));

        // 2. Mobile upload verification: valid PNG with empty/octet-stream Content-Type succeeds; fake text rejected
        byte[] validPng = new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00};
        MockMultipartFile mobilePng = new MockMultipartFile("file", "phone_cam.jpg", "application/octet-stream", validPng);
        MvcResult docRes = mvc.perform(multipart("/api/v1/uploads/verification-docs").file(mobilePng))
                .andExpect(status().isCreated())
                .andReturn();
        String docUrl = mapper.readTree(docRes.getResponse().getContentAsString()).at("/data/url").asText();
        assertThat(docUrl).startsWith("/api/v1/uploads/verification-docs/").endsWith(".png");

        MockMultipartFile fakeExe = new MockMultipartFile("file", "evil.jpg", "image/jpeg", "not-an-image".getBytes());
        mvc.perform(multipart("/api/v1/uploads/verification-docs").file(fakeExe))
                .andExpect(status().isBadRequest());

        // 3. Doctor A registers with verification doc + multi-doctor roster
        JsonNode docAReg = postPublic("/api/v1/auth/register", """
                {
                  "accountType": "DOCTOR",
                  "fullName": "د. كريم فؤاد",
                  "email": "e2e.doctorA@refira.test",
                  "password": "Password@123",
                  "whatsappPhone": "01055551111",
                  "clinicName": "مركز الشفاء المتعدد",
                  "specialty": "MULTI_SPECIALTY",
                  "city": "Cairo",
                  "address": "15 Abbas El Akkad St, Nasr City",
                  "locationUrl": "https://maps.google.com/?q=30.0561,31.3301",
                  "clinicImageUrl": "/api/v1/uploads/clinic-photos/e2e-logo-a.png",
                  "licenseNumber": "MED-5501",
                  "verificationDocUrl": "%s",
                  "isMultiDoctor": true,
                  "clinicDoctorsJson": "[{\\"name\\":\\"د. سلمى\\",\\"title\\":\\"جلدية\\"}]"
                }
                """.formatted(docUrl), 201);
        long docAId = docAReg.at("/data/id").asLong();

        // Blogger without social accounts MUST be rejected (400)
        postPublic("/api/v1/auth/register", """
                {
                  "accountType": "BLOGGER",
                  "fullName": "بلوجر بدون سوشيال",
                  "email": "e2e.nosocial@refira.test",
                  "password": "Password@123",
                  "whatsappPhone": "01155551111"
                }
                """, 400);

        // Admin approves Doctor A
        String adminToken = login("admin@refira.com", "Admin@123456");
        patchJson("/api/v1/admin/users/" + docAId + "/status", adminToken, "{\"status\":\"ACTIVE\"}", 200);
        String docAToken = login("e2e.doctorA@refira.test", "Password@123");

        // Doctor A fetches personal Partner Referral inviteCode
        JsonNode docARefSummary = getJson("/api/v1/partner-referrals/summary", docAToken, 200);
        String docAInviteCode = docARefSummary.at("/data/inviteCode").asText();
        assertThat(docAInviteCode).startsWith("RF");

        // 4. Doctor C registers using Doctor A's inviteCode -> Admin approves Doctor C
        JsonNode docCReg = postPublic("/api/v1/auth/register", """
                {
                  "accountType": "DOCTOR",
                  "fullName": "د. منى شريف",
                  "email": "e2e.doctorC@refira.test",
                  "password": "Password@123",
                  "whatsappPhone": "01066662222",
                  "inviteCode": "%s",
                  "clinicName": "عيادة الأمل للتجميل",
                  "specialty": "DERMATOLOGY",
                  "city": "Giza",
                  "address": "20 Mohandessin St, Giza",
                  "locationUrl": "https://maps.google.com/?q=30.0609,31.2001",
                  "clinicImageUrl": "/api/v1/uploads/clinic-photos/e2e-logo-c.png",
                  "licenseNumber": "MED-5502",
                  "verificationDocUrl": "%s"
                }
                """.formatted(docAInviteCode, docUrl), 201);
        long docCId = docCReg.at("/data/id").asLong();
        patchJson("/api/v1/admin/users/" + docCId + "/status", adminToken, "{\"status\":\"ACTIVE\"}", 200);
        String docCToken = login("e2e.doctorC@refira.test", "Password@123");

        // 5. Blogger B registers with social accounts + followers + expected bookings + Doctor A's inviteCode
        JsonNode blogBReg = postPublic("/api/v1/auth/register", """
                {
                  "accountType": "BLOGGER",
                  "fullName": "نور بيوتي",
                  "email": "e2e.bloggerB@refira.test",
                  "password": "Password@123",
                  "whatsappPhone": "01177773333",
                  "inviteCode": "%s",
                  "socialAccounts": "[{\\"platform\\":\\"INSTAGRAM\\",\\"url\\":\\"https://instagram.com/noor\\",\\"followers\\":85000}]",
                  "totalFollowers": 85000,
                  "expectedMonthlyBookings": "25_60",
                  "contentBio": "محتوى عناية بالبشرة"
                }
                """.formatted(docAInviteCode), 201);
        long blogBId = blogBReg.at("/data/id").asLong();
        patchJson("/api/v1/admin/users/" + blogBId + "/status", adminToken, "{\"status\":\"ACTIVE\"}", 200);
        String blogBToken = login("e2e.bloggerB@refira.test", "Password@123");

        // 6. Doctor C creates a 2000 EGP service (15% blogger commission) -> Admin approves
        JsonNode svcC = postJson("/api/v1/doctor/services", docCToken, """
                {
                  "title": "جلسة نضارة",
                  "specialty": "DERMATOLOGY",
                  "originalPrice": 2500,
                  "offerPrice": 2000,
                  "bloggerCommissionPercent": 15,
                  "maxDailyBookings": 10
                }
                """, 201);
        long svcCId = svcC.at("/data/id").asLong();
        postJson("/api/v1/admin/services/" + svcCId + "/review", adminToken, "{\"decision\":\"APPROVED\"}", 200);

        // 7. Blogger B generates affiliate link -> Patient resolves /r/{refCode} -> gets ENCRYPTED offerToken
        JsonNode linkRes = postJson("/api/v1/blogger/links", blogBToken, "{\"serviceId\":" + svcCId + "}", 201);
        String refCode = linkRes.at("/data/refCode").asText();

        JsonNode resolved = getPublic("/api/v1/public/r/" + refCode, 200);
        String offerToken = resolved.at("/data/offerToken").asText();
        assertThat(offerToken).startsWith("ofr_");

        // 8. Patient books via encrypted offerToken -> Doctor C checks in via bookingCode + OTP
        JsonNode booked = postPublic("/api/v1/public/bookings", """
                {
                  "offerToken": "%s",
                  "patientName": "مريم حسن",
                  "patientPhone": "01099998877",
                  "refCode": "%s"
                }
                """.formatted(offerToken, refCode), 201);
        String bookingCode = booked.at("/data/bookingCode").asText();
        String otpCode = booked.at("/data/otpCode").asText();

        postJson("/api/v1/bookings/check-in", docCToken, """
                {"bookingCode":"%s","otpCode":"%s"}
                """.formatted(bookingCode, otpCode), 200);

        // 9. Verify Doctor A earned 0.5% doctor referral of 2000 EGP = 10.00 EGP (funded from Refira's 4% fee, pending in Doctor A's wallet)!
        JsonNode docAAfterCheckin = getJson("/api/v1/partner-referrals/summary", docAToken, 200);
        assertThat(docAAfterCheckin.at("/data/totalReferralEarned").asDouble()).isEqualTo(10.0);
        assertThat(docAAfterCheckin.at("/data/wallet/pendingBalance").asDouble()).isEqualTo(10.0);

        // 10. Doctor C submits settlement (300 blogger + 80 platform total incl. 10 doctor referral = 380 EGP) -> Admin approves
        JsonNode settlement = postJson("/api/v1/doctor/settlements", docCToken, """
                {
                  "amount": 380,
                  "settlementType": "DEBT_PAYMENT",
                  "paymentMethod": "INSTAPAY",
                  "senderAccount": "docC@instapay",
                  "transferReference": "IP-E2E-380",
                  "receiptUrl": "%s"
                }
                """.formatted(docUrl), 201);
        long settlementId = settlement.at("/data/id").asLong();
        postJson("/api/v1/admin/settlements/" + settlementId + "/review", adminToken, "{\"approved\":true}", 200);

        // 11. Verify Doctor A's 10.00 EGP moved from pendingBalance -> availableBalance!
        JsonNode docAAfterSettlement = getJson("/api/v1/partner-referrals/summary", docAToken, 200);
        assertThat(docAAfterSettlement.at("/data/wallet/pendingBalance").asDouble()).isEqualTo(0.0);
        assertThat(docAAfterSettlement.at("/data/wallet/availableBalance").asDouble()).isEqualTo(10.0);

        // 12. Verify circular self-referral is BLOCKED when Blogger B (invited by Doctor A) books at Doctor A's OWN clinic!
        JsonNode svcA = postJson("/api/v1/doctor/services", docAToken, """
                {
                  "title": "كشف جلدية",
                  "specialty": "DERMATOLOGY",
                  "offerPrice": 1000,
                  "bloggerCommissionPercent": 12,
                  "maxDailyBookings": 10
                }
                """, 201);
        long svcAId = svcA.at("/data/id").asLong();
        postJson("/api/v1/admin/services/" + svcAId + "/review", adminToken, "{\"decision\":\"APPROVED\"}", 200);
        JsonNode linkA = postJson("/api/v1/blogger/links", blogBToken, "{\"serviceId\":" + svcAId + "}", 201);
        String refA = linkA.at("/data/refCode").asText();
        String offerTokenA = getPublic("/api/v1/public/r/" + refA, 200).at("/data/offerToken").asText();
        JsonNode bookedA = postPublic("/api/v1/public/bookings", """
                {"offerToken":"%s","patientName":"أحمد علي","patientPhone":"01288887766","refCode":"%s"}
                """.formatted(offerTokenA, refA), 201);
        postJson("/api/v1/bookings/check-in", docAToken, """
                {"bookingCode":"%s","otpCode":"%s"}
                """.formatted(bookedA.at("/data/bookingCode").asText(), bookedA.at("/data/otpCode").asText()), 200);

        // Doctor A's referral earnings MUST STILL BE 10.0 because circular self-referral was blocked!
        JsonNode docAAfterOwnBooking = getJson("/api/v1/partner-referrals/summary", docAToken, 200);
        assertThat(docAAfterOwnBooking.at("/data/totalReferralEarned").asDouble()).isEqualTo(10.0);

        // 13. Verify Streaming Backup Export (SUPER_ADMIN allowed -> valid ZIP; Doctor forbidden -> 403)
        mvc.perform(get("/api/v1/admin/backup/export").header(HttpHeaders.AUTHORIZATION, "Bearer " + docAToken))
                .andExpect(status().isForbidden());

        MvcResult asyncZip = mvc.perform(get("/api/v1/admin/backup/export").header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(request().asyncStarted())
                .andReturn();
        MvcResult zipRes = mvc.perform(asyncDispatch(asyncZip))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, "application/zip"))
                .andReturn();
        byte[] zipBytes = zipRes.getResponse().getContentAsByteArray();
        assertThat(zipBytes.length).isGreaterThan(100);
        // ZIP magic bytes: PK\x03\x04
        assertThat(zipBytes[0]).isEqualTo((byte) 'P');
        assertThat(zipBytes[1]).isEqualTo((byte) 'K');
    }

    private String login(String email, String password) throws Exception {
        JsonNode res = postPublic("/api/v1/auth/login", "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}", 200);
        return res.at("/data/accessToken").asText();
    }

    private JsonNode postPublic(String url, String body, int expectedStatus) throws Exception {
        MvcResult r = mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().is(expectedStatus)).andReturn();
        return mapper.readTree(r.getResponse().getContentAsString());
    }

    private JsonNode getPublic(String url, int expectedStatus) throws Exception {
        MvcResult r = mvc.perform(get(url)).andExpect(status().is(expectedStatus)).andReturn();
        return mapper.readTree(r.getResponse().getContentAsString());
    }

    private JsonNode postJson(String url, String token, String body, int expectedStatus) throws Exception {
        MvcResult r = mvc.perform(post(url)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().is(expectedStatus)).andReturn();
        return mapper.readTree(r.getResponse().getContentAsString());
    }

    private JsonNode patchJson(String url, String token, String body, int expectedStatus) throws Exception {
        MvcResult r = mvc.perform(patch(url)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().is(expectedStatus)).andReturn();
        return mapper.readTree(r.getResponse().getContentAsString());
    }

    private JsonNode getJson(String url, String token, int expectedStatus) throws Exception {
        MvcResult r = mvc.perform(get(url).header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().is(expectedStatus)).andReturn();
        return mapper.readTree(r.getResponse().getContentAsString());
    }
}
