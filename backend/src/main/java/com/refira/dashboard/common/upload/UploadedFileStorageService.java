package com.refira.dashboard.common.upload;

import org.springframework.jdbc.core.JdbcTemplate;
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
import java.util.Iterator;
import java.util.List;
import java.util.Optional;

/**
 * Stores uploaded images and PDFs persistently inside the `uploaded_files` database table
 * with automatic server-side image compression fallback so PostgreSQL storage stays minimal.
 */
@Service
public class UploadedFileStorageService {

    private static final int MAX_DIM = 960;
    private static final int COMPRESS_THRESHOLD_BYTES = 80 * 1024;
    private static final float JPEG_QUALITY = 0.62f;

    public record StoredFile(String contentType, byte[] data) {}

    private final JdbcTemplate jdbc;

    public UploadedFileStorageService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional
    public void save(String category, String filename, String contentType, byte[] data) {
        StoredFile optimized = optimizeIfLargeImage(contentType, data);
        jdbc.update(
                "INSERT INTO uploaded_files (category, filename, content_type, size_bytes, data) VALUES (?, ?, ?, ?, ?)",
                category, filename, optimized.contentType(), (long) optimized.data().length, optimized.data()
        );
    }

    @Transactional(readOnly = true)
    public Optional<StoredFile> find(String category, String filename) {
        List<StoredFile> rows = jdbc.query(
                "SELECT content_type, data FROM uploaded_files WHERE category = ? AND filename = ?",
                (rs, rowNum) -> new StoredFile(rs.getString("content_type"), rs.getBytes("data")),
                category, filename
        );
        return rows.isEmpty() ? Optional.empty() : Optional.of(rows.getFirst());
    }

    /**
     * Server-side safety net: if an uncompressed JPEG/PNG > 80KB arrives (bypassing browser WebP compression),
     * resize to <= 960px and re-encode as compact JPEG (quality 0.62). Keeps original if already smaller.
     */
    private StoredFile optimizeIfLargeImage(String contentType, byte[] data) {
        if (data == null || data.length <= COMPRESS_THRESHOLD_BYTES) {
            return new StoredFile(contentType, data);
        }
        String ct = contentType != null ? contentType.toLowerCase() : "";
        if (!ct.contains("jpeg") && !ct.contains("jpg") && !ct.contains("png")) {
            return new StoredFile(contentType, data);
        }
        try {
            BufferedImage src = ImageIO.read(new ByteArrayInputStream(data));
            if (src == null) return new StoredFile(contentType, data);

            int w = src.getWidth();
            int h = src.getHeight();
            if (w > MAX_DIM || h > MAX_DIM) {
                double scale = Math.min((double) MAX_DIM / w, (double) MAX_DIM / h);
                w = Math.max(1, (int) Math.round(w * scale));
                h = Math.max(1, (int) Math.round(h * scale));
            }

            BufferedImage rgb = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = rgb.createGraphics();
            g.setColor(Color.WHITE);
            g.fillRect(0, 0, w, h);
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g.drawImage(src, 0, 0, w, h, null);
            g.dispose();

            Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpeg");
            if (!writers.hasNext()) return new StoredFile(contentType, data);
            ImageWriter writer = writers.next();
            try (ByteArrayOutputStream baos = new ByteArrayOutputStream();
                 MemoryCacheImageOutputStream ios = new MemoryCacheImageOutputStream(baos)) {
                writer.setOutput(ios);
                ImageWriteParam param = writer.getDefaultWriteParam();
                param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
                param.setCompressionQuality(JPEG_QUALITY);
                writer.write(null, new IIOImage(rgb, null, null), param);
                ios.flush();
                byte[] compressed = baos.toByteArray();
                if (compressed.length > 0 && compressed.length < data.length) {
                    return new StoredFile("image/jpeg", compressed);
                }
            } finally {
                writer.dispose();
            }
        } catch (Exception ignored) {
            // Fall back safely to original bytes if ImageIO cannot decode
        }
        return new StoredFile(contentType, data);
    }
}
