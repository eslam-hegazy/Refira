package com.refira.superadmin.socialagent.media;

import com.refira.dashboard.common.exception.BusinessException;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.regex.Pattern;

/**
 * Serves temporary AI-generated images or user-uploaded videos over HTTPS
 * for Super Admin preview and Meta/TikTok publishing, until auto-purged after publish.
 */
@RestController
@RequestMapping("/api/v1/uploads/social-temp")
public class SocialTempMediaController {

    private static final Pattern SAFE_FILENAME = Pattern.compile("^[a-f0-9-]{36}\\.(jpg|png|webp|mp4|mov|webm)$");

    private final TempSocialMediaService mediaService;

    public SocialTempMediaController(TempSocialMediaService mediaService) {
        this.mediaService = mediaService;
    }

    @GetMapping("/{filename}")
    public ResponseEntity<Resource> getTempMedia(@PathVariable String filename) {
        if (!SAFE_FILENAME.matcher(filename).matches()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Invalid media filename");
        }
        var stored = mediaService.load(filename)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Temporary media already purged or not found"));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(stored.contentType()))
                .header(HttpHeaders.CACHE_CONTROL, "public, max-age=3600")
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                .body(new ByteArrayResource(stored.data()));
    }
}
