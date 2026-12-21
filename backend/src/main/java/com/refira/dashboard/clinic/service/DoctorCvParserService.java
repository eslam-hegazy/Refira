package com.refira.dashboard.clinic.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.upload.UploadedFileStorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Stores a doctor's CV (PDF / Image) and extracts a structured public profile
 * (name, title, specialty, bio, experienceYears, qualifications, experienceHighlights).
 * Uses Gemini 2.5 Flash multimodal API when GEMINI_API_KEY is configured, and falls back
 * gracefully to lightweight text/heuristic extraction so the clinic owner always gets
 * editable pre-filled fields.
 */
@Service
public class DoctorCvParserService {

    private static final Logger log = LoggerFactory.getLogger(DoctorCvParserService.class);
    public static final String CATEGORY = "doctor-cvs";
    private static final long MAX_BYTES = 10L * 1024 * 1024;
    private static final Set<String> VALID_SPECIALTIES = Set.of(
            "DERMATOLOGY", "COSMETICS", "LASER", "DENTAL", "PLASTIC_SURGERY",
            "HAIR_TRANSPLANT", "NUTRITION", "OPHTHALMOLOGY", "OBGYN",
            "ORTHOPEDICS", "ENT", "MULTI_SPECIALTY"
    );

    public record ExtractedDoctorProfile(
            String name,
            String title,
            String specialty,
            String bio,
            Integer experienceYears,
            List<String> qualifications,
            List<String> experienceHighlights
    ) {}

    public record CvParseResponse(
            String cvUrl,
            ExtractedDoctorProfile extracted,
            String extractionSource
    ) {}

    private final UploadedFileStorageService storage;
    private final ObjectMapper objectMapper;
    private final String geminiApiKey;
    private final HttpClient httpClient;

    public DoctorCvParserService(UploadedFileStorageService storage,
                                 ObjectMapper objectMapper,
                                 @Value("${app.social-agent.gemini-api-key:${GEMINI_API_KEY:}}") String geminiApiKey) {
        this.storage = storage;
        this.objectMapper = objectMapper;
        this.geminiApiKey = geminiApiKey != null ? geminiApiKey.trim() : "";
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build();
    }

    public CvParseResponse uploadAndParse(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "CV file is required");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "CV file exceeds 10MB limit");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Unable to read uploaded CV file");
        }

        String ext = detectExtensionByMagicBytes(bytes);
        if (ext == null) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Only PDF, JPG, PNG, or WebP CV files are allowed");
        }

        String filename = UUID.randomUUID() + "." + ext;
        MediaType mediaType = resolveMediaType(ext);
        storage.save(CATEGORY, filename, mediaType.toString(), bytes);
        String cvUrl = "/api/v1/uploads/doctor-cvs/" + filename;

        if (!geminiApiKey.isBlank()) {
            try {
                ExtractedDoctorProfile aiProfile = parseWithGemini(bytes, mediaType.toString());
                if (aiProfile != null) {
                    return new CvParseResponse(cvUrl, aiProfile, "AI_GEMINI");
                }
            } catch (Exception ex) {
                log.warn("Gemini CV parsing fallback triggered: {}", ex.getMessage());
            }
        }

        ExtractedDoctorProfile fallback = parseHeuristic(bytes, ext);
        return new CvParseResponse(cvUrl, fallback, "BASIC_EXTRACTOR");
    }

    private ExtractedDoctorProfile parseWithGemini(byte[] bytes, String mimeType) throws Exception {
        String base64 = Base64.getEncoder().encodeToString(bytes);
        String prompt = """
                You are a medical HR assistant for an Egyptian medical clinic platform (Refira).
                Extract the doctor's public profile from this CV document and return ONLY valid JSON with these exact keys:
                {
                  "name": "Doctor full name in Arabic if present, else English",
                  "title": "Short medical title (e.g. استشاري الجلدية والتجميل)",
                  "specialty": "ONE of: DERMATOLOGY, COSMETICS, LASER, DENTAL, PLASTIC_SURGERY, HAIR_TRANSPLANT, NUTRITION, OPHTHALMOLOGY, OBGYN, ORTHOPEDICS, ENT, MULTI_SPECIALTY",
                  "bio": "2-3 sentence patient-friendly professional Arabic bio summarizing the doctor's expertise",
                  "experienceYears": 8,
                  "qualifications": ["Degree / Fellowship / Certificate 1", "Degree 2"],
                  "experienceHighlights": ["Hospital/Clinic role or key clinical expertise 1", "Highlight 2"]
                }
                Keep arrays concise (max 6 items each). If a field is unknown, use empty string, null for experienceYears, or empty array.
                """;

        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of(
                        "parts", List.of(
                                Map.of("text", prompt),
                                Map.of("inline_data", Map.of("mime_type", mimeType, "data", base64))
                        )
                )),
                "generationConfig", Map.of(
                        "temperature", 0.2,
                        "responseMimeType", "application/json",
                        "thinkingConfig", Map.of("thinkingBudget", 0)
                )
        );

        String url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + geminiApiKey;
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(30))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                .build();

        HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
            throw new IllegalStateException("Gemini API HTTP " + resp.statusCode());
        }

        JsonNode root = objectMapper.readTree(resp.body());
        String jsonText = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
        if (jsonText.isBlank()) return null;

        JsonNode data = objectMapper.readTree(jsonText);
        String specialty = data.path("specialty").asText("").trim().toUpperCase();
        if (!VALID_SPECIALTIES.contains(specialty)) specialty = "";

        Integer years = data.hasNonNull("experienceYears") && data.path("experienceYears").isNumber()
                ? Math.max(0, Math.min(60, data.path("experienceYears").asInt()))
                : null;

        return new ExtractedDoctorProfile(
                data.path("name").asText("").trim(),
                data.path("title").asText("").trim(),
                specialty,
                data.path("bio").asText("").trim(),
                years,
                readStringList(data.path("qualifications")),
                readStringList(data.path("experienceHighlights"))
        );
    }

    private ExtractedDoctorProfile parseHeuristic(byte[] bytes, String ext) {
        if (!"pdf".equals(ext)) {
            return new ExtractedDoctorProfile("", "", "", "", null, List.of(), List.of());
        }
        String raw = new String(bytes, StandardCharsets.ISO_8859_1);
        // Extract printable ASCII phrases from uncompressed PDF text chunks
        StringBuilder sb = new StringBuilder();
        Matcher m = Pattern.compile("\\(([A-Za-z0-9 .,;:+'\\-/&@]{4,120})\\)").matcher(raw);
        while (m.find() && sb.length() < 4000) {
            sb.append(m.group(1)).append('\n');
        }
        String text = sb.toString();
        Integer years = null;
        Matcher ym = Pattern.compile("(\\d{1,2})\\+?\\s*(years?|yrs?)", Pattern.CASE_INSENSITIVE).matcher(text);
        if (ym.find()) {
            try { years = Math.min(50, Integer.parseInt(ym.group(1))); } catch (NumberFormatException ignored) {}
        }

        List<String> quals = new ArrayList<>();
        Matcher qm = Pattern.compile("(?i)(M\\.?D\\.?|Ph\\.?D\\.?|M\\.?Sc\\.?|B\\.?D\\.?S\\.?|MBBCh|Fellowship[^\\n]{0,60}|Master[^\\n]{0,60}|Diploma[^\\n]{0,60})").matcher(text);
        while (qm.find() && quals.size() < 5) {
            String q = qm.group(1).trim();
            if (!quals.contains(q)) quals.add(q);
        }

        String detectedSpec = "";
        String lower = text.toLowerCase();
        if (lower.contains("dental") || lower.contains("orthodont") || lower.contains("dentist")) detectedSpec = "DENTAL";
        else if (lower.contains("dermatolog")) detectedSpec = "DERMATOLOGY";
        else if (lower.contains("aesthetic") || lower.contains("cosmetic") || lower.contains("filler") || lower.contains("botox")) detectedSpec = "COSMETICS";
        else if (lower.contains("plastic")) detectedSpec = "PLASTIC_SURGERY";
        else if (lower.contains("laser")) detectedSpec = "LASER";
        else if (lower.contains("nutrition")) detectedSpec = "NUTRITION";
        else if (lower.contains("ophthalm")) detectedSpec = "OPHTHALMOLOGY";

        return new ExtractedDoctorProfile("", "", detectedSpec, "", years, quals, List.of());
    }

    private List<String> readStringList(JsonNode node) {
        if (node == null || !node.isArray()) return List.of();
        List<String> out = new ArrayList<>();
        for (JsonNode item : node) {
            String s = item.asText("").trim();
            if (!s.isEmpty() && out.size() < 8) out.add(s);
        }
        return out;
    }

    private String detectExtensionByMagicBytes(byte[] bytes) {
        if (bytes.length < 4) return null;
        if (bytes[0] == 0x25 && bytes[1] == 0x50 && bytes[2] == 0x44 && bytes[3] == 0x46) return "pdf";
        if ((bytes[0] & 0xFF) == 0xFF && (bytes[1] & 0xFF) == 0xD8 && (bytes[2] & 0xFF) == 0xFF) return "jpg";
        if ((bytes[0] & 0xFF) == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47) return "png";
        if (bytes.length >= 12 && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') return "webp";
        return null;
    }

    private MediaType resolveMediaType(String ext) {
        return switch (ext) {
            case "pdf" -> MediaType.APPLICATION_PDF;
            case "png" -> MediaType.IMAGE_PNG;
            case "webp" -> MediaType.parseMediaType("image/webp");
            default -> MediaType.IMAGE_JPEG;
        };
    }
}
