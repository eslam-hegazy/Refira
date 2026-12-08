package com.refira.dashboard.common.upload;

import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.response.ApiResponse;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Clinic verification document upload (license, syndicate ID, commercial register).
 * Public POST during Doctor registration (validated strictly by magic bytes: JPG, PNG, WebP, or PDF; max 10MB).
 * Private JWT-protected GET for Admin reviewers only.
 */
@RestController
@RequestMapping("/api/v1/uploads/verification-docs")
public class VerificationDocUploadController {

    private static final String CATEGORY = "verification-docs";
    private static final long MAX_BYTES = 10L * 1024 * 1024;
    private static final Pattern SAFE_FILENAME = Pattern.compile("^[a-f0-9-]{36}\\.(jpg|png|webp|pdf)$");
    private static final Path STORAGE_DIR = Path.of("uploads", "verification-docs").toAbsolutePath().normalize();

    private final UploadedFileStorageService storage;

    public VerificationDocUploadController(UploadedFileStorageService storage) {
        this.storage = storage;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<Map<String, String>>> upload(@RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Verification document is required");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Document exceeds 10MB limit");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Unable to read uploaded document");
        }

        String ext = detectExtensionByMagicBytes(bytes);
        if (ext == null) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Only JPG, PNG, WebP images or PDF files are allowed");
        }

        String filename = UUID.randomUUID() + "." + ext;
        MediaType mediaType = resolveMediaType(filename);
        storage.save(CATEGORY, filename, mediaType.toString(), bytes);
        String url = "/api/v1/uploads/verification-docs/" + filename;
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Verification document uploaded", Map.of("url", url)));
    }

    @GetMapping("/{filename}")
    @PreAuthorize("hasAnyAuthority('ADMIN_APPROVALS', 'ADMIN_CLINICS', 'ADMIN_USERS', 'ADMIN_ANALYTICS', 'CLINIC_MANAGE')")
    public ResponseEntity<Resource> getDocument(@PathVariable String filename) {
        if (!SAFE_FILENAME.matcher(filename).matches()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Invalid filename");
        }
        var stored = storage.find(CATEGORY, filename);
        if (stored.isPresent()) {
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(stored.get().contentType()))
                    .header(HttpHeaders.CACHE_CONTROL, "private, max-age=3600")
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                    .body(new ByteArrayResource(stored.get().data()));
        }
        try {
            Path target = STORAGE_DIR.resolve(filename).normalize();
            if (!target.startsWith(STORAGE_DIR) || !Files.exists(target)) {
                throw new BusinessException(HttpStatus.NOT_FOUND, "Document not found");
            }
            Resource resource = new UrlResource(target.toUri());
            return ResponseEntity.ok()
                    .contentType(resolveMediaType(filename))
                    .header(HttpHeaders.CACHE_CONTROL, "private, max-age=3600")
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                    .body(resource);
        } catch (IOException e) {
            throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to load document");
        }
    }

    private MediaType resolveMediaType(String filename) {
        return filename.endsWith(".pdf") ? MediaType.APPLICATION_PDF
                : filename.endsWith(".png") ? MediaType.IMAGE_PNG
                : filename.endsWith(".webp") ? MediaType.parseMediaType("image/webp")
                : MediaType.IMAGE_JPEG;
    }

    private String detectExtensionByMagicBytes(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "jpg";
        }
        if (b.length >= 8
                && (b[0] & 0xFF) == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47
                && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) {
            return "png";
        }
        if (b.length >= 12
                && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "webp";
        }
        if (b.length >= 4 && b[0] == '%' && b[1] == 'P' && b[2] == 'D' && b[3] == 'F') {
            return "pdf";
        }
        return null;
    }
}
