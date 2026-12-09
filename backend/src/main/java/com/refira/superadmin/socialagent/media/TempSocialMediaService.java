package com.refira.superadmin.socialagent.media;

import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.upload.UploadedFileStorageService;
import com.refira.dashboard.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.MemoryCacheImageOutputStream;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Iterator;
import java.util.Optional;
import java.util.UUID;

/**
 * Zero-bloat temporary media storage for the AI Social Agent:
 * - Resizes images to <= 1024px JPEG before sending to Gemini (token optimization).
 * - Stores generated images or user-uploaded videos temporarily in `uploaded_files` (category='social-temp')
 *   so the Super Admin can review them and Meta/TikTok can fetch them over HTTPS at publish time.
 * - Immediately PURGES the file as soon as the post is published (or cancelled/expired after 10 days).
 */
@Service
public class TempSocialMediaService {

    public static final String CATEGORY = "social-temp";
    private static final int MAX_GEMINI_DIM = 1024;
    private static final long MAX_VIDEO_BYTES = 14L * 1024 * 1024;
    private static final Logger log = LoggerFactory.getLogger(TempSocialMediaService.class);

    public record StoredTempMedia(String filename, String publicUrl, String mimeType, String mediaType) {}

    private final UploadedFileStorageService storage;
    private final JdbcTemplate jdbc;
    private final AppProperties appProps;

    public TempSocialMediaService(UploadedFileStorageService storage, JdbcTemplate jdbc, AppProperties appProps) {
        this.storage = storage;
        this.jdbc = jdbc;
        this.appProps = appProps;
    }

    /** Resizes any image to max 1024px JPEG for minimal Gemini multimodal token consumption. */
    public byte[] resizeForGemini(byte[] rawBytes) {
        try {
            BufferedImage src = ImageIO.read(new ByteArrayInputStream(rawBytes));
            if (src == null) return rawBytes;
            int w = src.getWidth();
            int h = src.getHeight();
            double scale = Math.min(1.0, (double) MAX_GEMINI_DIM / Math.max(w, h));
            int nw = Math.max(1, (int) Math.round(w * scale));
            int nh = Math.max(1, (int) Math.round(h * scale));

            BufferedImage dst = new BufferedImage(nw, nh, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = dst.createGraphics();
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g.setColor(Color.WHITE);
            g.fillRect(0, 0, nw, nh);
            g.drawImage(src, 0, 0, nw, nh, null);
            g.dispose();

            ByteArrayOutputStream out = new ByteArrayOutputStream();
            Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpeg");
            if (writers.hasNext()) {
                ImageWriter writer = writers.next();
                ImageWriteParam param = writer.getDefaultWriteParam();
                param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
                param.setCompressionQuality(0.82f);
                try (MemoryCacheImageOutputStream ios = new MemoryCacheImageOutputStream(out)) {
                    writer.setOutput(ios);
                    writer.write(null, new IIOImage(dst, null, null), param);
                }
                writer.dispose();
            } else {
                ImageIO.write(dst, "jpg", out);
            }
            return out.toByteArray();
        } catch (Exception e) {
            log.warn("Image resize fallback to raw bytes: {}", e.getMessage());
            return rawBytes;
        }
    }

    public StoredTempMedia storeTempImage(byte[] bytes, String mimeType) {
        String ext = "image/png".equalsIgnoreCase(mimeType) ? "png"
                : "image/webp".equalsIgnoreCase(mimeType) ? "webp" : "jpg";
        String safeMime = "png".equals(ext) ? "image/png" : "webp".equals(ext) ? "image/webp" : "image/jpeg";
        String filename = UUID.randomUUID() + "." + ext;
        storage.save(CATEGORY, filename, safeMime, bytes);
        return new StoredTempMedia(filename, buildPublicUrl(filename), safeMime, "IMAGE");
    }

    public StoredTempMedia storeTempVideo(byte[] bytes, String originalFilename) {
        if (bytes == null || bytes.length == 0) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Video file is empty");
        }
        if (bytes.length > MAX_VIDEO_BYTES) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Video exceeds 14MB limit");
        }
        String lower = originalFilename != null ? originalFilename.toLowerCase() : "";
        String ext = lower.endsWith(".mov") ? "mov" : lower.endsWith(".webm") ? "webm" : "mp4";
        String mime = "mov".equals(ext) ? "video/quicktime" : "webm".equals(ext) ? "video/webm" : "video/mp4";
        String filename = UUID.randomUUID() + "." + ext;
        storage.save(CATEGORY, filename, mime, bytes);
        return new StoredTempMedia(filename, buildPublicUrl(filename), mime, "VIDEO");
    }

    public Optional<UploadedFileStorageService.StoredFile> load(String filename) {
        return storage.find(CATEGORY, filename);
    }

    /** Immediately purges the temporary image/video after publish or cancellation (zero storage bloat). */
    @Transactional
    public void purge(String filename) {
        if (filename == null || filename.isBlank()) return;
        int deleted = jdbc.update("DELETE FROM uploaded_files WHERE category = ? AND filename = ?", CATEGORY, filename);
        if (deleted > 0) {
            log.info("Auto-purged temporary social media file: {}", filename);
        }
    }

    /** Daily safety net: purge any unreferenced temporary social media older than 10 days. */
    @Scheduled(cron = "0 30 3 * * *")
    @Transactional
    public void purgeExpiredTempMedia() {
        Instant cutoff = Instant.now().minus(10, ChronoUnit.DAYS);
        int deleted = jdbc.update("DELETE FROM uploaded_files WHERE category = ? AND created_at < ?",
                CATEGORY, Timestamp.from(cutoff));
        if (deleted > 0) {
            log.info("Daily cleanup purged {} expired temporary social media files", deleted);
        }
    }

    private String buildPublicUrl(String filename) {
        String base = appProps.dashboardMediaBaseUrl();
        if (base == null || base.isBlank()) {
            return "/api/v1/uploads/social-temp/" + filename;
        }
        return base.replaceAll("/+$", "") + "/api/v1/uploads/social-temp/" + filename;
    }
}
