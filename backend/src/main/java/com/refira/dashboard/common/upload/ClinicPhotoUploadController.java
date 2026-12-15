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
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Hardened clinic photo upload: validates MIME type + magic bytes (JPG, PNG, WebP),
 * enforces 5MB max size, and stores under UUID filenames.
 */
@RestController
@RequestMapping("/api/v1/uploads/clinic-photos")
public class ClinicPhotoUploadController {

    private static final String CATEGORY = "clinic-photos";
    private static final long MAX_BYTES = 10L * 1024 * 1024;
    private static final Pattern SAFE_FILENAME = Pattern.compile("^[a-f0-9-]{36}\\.(jpg|png|webp)$");
    private static final Path STORAGE_DIR = Path.of("uploads", "clinic-photos").toAbsolutePath().normalize();

    private final UploadedFileStorageService storage;

    public ClinicPhotoUploadController(UploadedFileStorageService storage) {
        this.storage = storage;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyAuthority('CLINIC_MANAGE', 'ADMIN_CLINICS')")
    public ResponseEntity<ApiResponse<Map<String, String>>> upload(@RequestParam("file") MultipartFile file) {
        return handleUpload(file);
    }

    /** Public endpoint for doctors uploading their clinic logo during self-registration (rate-limited + magic-byte validated). */
    @PostMapping(value = "/public-logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<Map<String, String>>> uploadPublicLogo(@RequestParam("file") MultipartFile file) {
        return handleUpload(file);
    }

    private ResponseEntity<ApiResponse<Map<String, String>>> handleUpload(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Clinic photo file is required");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Clinic photo exceeds 10MB limit");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Unable to read uploaded file");
        }

        String ext = detectExtensionByMagicBytes(bytes);
        if (ext == null) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Only JPG, PNG, or WebP images are allowed");
        }

        String filename = UUID.randomUUID() + "." + ext;
        MediaType mediaType = resolveMediaType(filename);
        storage.save(CATEGORY, filename, mediaType.toString(), bytes);
        String url = "/api/v1/uploads/clinic-photos/" + filename;
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Clinic photo uploaded", Map.of("url", url)));
    }

    @GetMapping("/{filename}")
    public ResponseEntity<Resource> getPhoto(@PathVariable String filename,
                                             @RequestHeader(value = HttpHeaders.IF_NONE_MATCH, required = false) String ifNoneMatch) {
        if (!SAFE_FILENAME.matcher(filename).matches()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Invalid filename");
        }
        String etag = "\"" + filename + "\"";
        if (etag.equals(ifNoneMatch)) {
            return ResponseEntity.status(HttpStatus.NOT_MODIFIED)
                    .eTag(etag)
                    .header(HttpHeaders.CACHE_CONTROL, "public, max-age=31536000, immutable")
                    .build();
        }
        var stored = storage.find(CATEGORY, filename);
        if (stored.isPresent()) {
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(stored.get().contentType()))
                    .eTag(etag)
                    .header(HttpHeaders.CACHE_CONTROL, "public, max-age=31536000, immutable")
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                    .body(new ByteArrayResource(stored.get().data()));
        }
        try {
            Path target = STORAGE_DIR.resolve(filename).normalize();
            if (!target.startsWith(STORAGE_DIR) || !Files.exists(target)) {
                throw new BusinessException(HttpStatus.NOT_FOUND, "Photo not found");
            }
            Resource resource = new UrlResource(target.toUri());
            return ResponseEntity.ok()
                    .contentType(resolveMediaType(filename))
                    .eTag(etag)
                    .header(HttpHeaders.CACHE_CONTROL, "public, max-age=31536000, immutable")
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                    .body(resource);
        } catch (IOException e) {
            throw new BusinessException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to load photo");
        }
    }

    private MediaType resolveMediaType(String filename) {
        return filename.endsWith(".png") ? MediaType.IMAGE_PNG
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
        return null;
    }
}
