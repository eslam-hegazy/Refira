package com.refira.dashboard.common.upload;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

/**
 * Stores uploaded images and PDFs persistently inside the `uploaded_files` database table
 * so files are never wiped on ephemeral container redeploys (Railway).
 */
@Service
public class UploadedFileStorageService {

    public record StoredFile(String contentType, byte[] data) {}

    private final JdbcTemplate jdbc;

    public UploadedFileStorageService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional
    public void save(String category, String filename, String contentType, byte[] data) {
        jdbc.update(
                "INSERT INTO uploaded_files (category, filename, content_type, size_bytes, data) VALUES (?, ?, ?, ?, ?)",
                category, filename, contentType, (long) data.length, data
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
}
