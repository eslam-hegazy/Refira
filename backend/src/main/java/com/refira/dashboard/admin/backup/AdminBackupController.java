package com.refira.dashboard.admin.backup;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.response.ApiResponse;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.sql.ResultSetMetaData;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;

/**
 * Super-Admin streaming Database Backup/Export & Import endpoints for zero-lock-in data portability.
 *
 * - GET  /api/v1/admin/backup/export: Streams a compressed .zip archive using StreamingResponseBody +
 *   JdbcTemplate RowCallbackHandler (constant O(1) RAM regardless of table size).
 *   Includes per-table NDJSON files, a manifest.json, and a ready-to-run MySQL restore-mysql.sql script.
 * - POST /api/v1/admin/backup/import: Securely imports a previously exported .zip archive in FK-safe order
 *   (skips already-existing rows idempotently).
 */
@RestController
@RequestMapping("/api/v1/admin/backup")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminBackupController {

    /** Strict allowlist in FK-safe parent-before-child restore order (excludes ephemeral refresh_tokens). */
    private static final List<String> EXPORT_TABLES = List.of(
            "platform_settings",
            "landing_leads",
            "landing_lead_social_accounts",
            "users",
            "clinics",
            "clinic_staff",
            "services",
            "affiliate_links",
            "bookings",
            "booking_audit_logs",
            "clinic_violations",
            "wallets",
            "ledger_transactions",
            "clinic_settlements",
            "payout_requests"
    );

    private static final Set<String> ALLOWED_TABLES = Set.copyOf(EXPORT_TABLES);
    private static final DateTimeFormatter FILE_TS = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss").withZone(ZoneOffset.UTC);

    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper;

    public AdminBackupController(JdbcTemplate jdbc, ObjectMapper objectMapper) {
        this.jdbc = jdbc;
        this.objectMapper = objectMapper;
    }

    @GetMapping(value = "/export", produces = "application/zip")
    public ResponseEntity<StreamingResponseBody> exportBackup() {
        String filename = "refira-backup-" + FILE_TS.format(Instant.now()) + ".zip";

        StreamingResponseBody body = outputStream -> {
            Map<String, Long> rowCounts = new LinkedHashMap<>();
            try (ZipOutputStream zip = new ZipOutputStream(new BufferedOutputStream(outputStream))) {
                // 1. Stream each table row-by-row into data/<table>.ndjson
                for (String table : EXPORT_TABLES) {
                    zip.putNextEntry(new ZipEntry("data/" + table + ".ndjson"));
                    BufferedWriter writer = new BufferedWriter(new OutputStreamWriter(zip, StandardCharsets.UTF_8));
                    final long[] count = {0L};
                    jdbc.query("SELECT * FROM " + table, rs -> {
                        ResultSetMetaData meta = rs.getMetaData();
                        int colCount = meta.getColumnCount();
                        Map<String, Object> row = new LinkedHashMap<>(colCount);
                        for (int i = 1; i <= colCount; i++) {
                            String col = meta.getColumnLabel(i).toLowerCase(Locale.ROOT);
                            Object val = rs.getObject(i);
                            if (val instanceof Timestamp ts) {
                                row.put(col, ts.toInstant().toString());
                            } else {
                                row.put(col, val);
                            }
                        }
                        try {
                            writer.write(objectMapper.writeValueAsString(row));
                            writer.newLine();
                            count[0]++;
                        } catch (IOException e) {
                            throw new UncheckedIOException(e);
                        }
                    });
                    writer.flush();
                    zip.closeEntry();
                    rowCounts.put(table, count[0]);
                }

                // 2. Stream a PostgreSQL-ready restore-postgres.sql file (ON CONFLICT DO NOTHING)
                zip.putNextEntry(new ZipEntry("restore-postgres.sql"));
                BufferedWriter sqlWriter = new BufferedWriter(new OutputStreamWriter(zip, StandardCharsets.UTF_8));
                sqlWriter.write("-- Refira Portable PostgreSQL Backup Dump\n");
                sqlWriter.write("-- Generated UTC: " + Instant.now() + "\n");
                sqlWriter.write("SET session_replication_role = 'replica';\n\n");
                for (String table : EXPORT_TABLES) {
                    sqlWriter.write("-- Table: " + table + "\n");
                    jdbc.query("SELECT * FROM " + table, rs -> {
                        ResultSetMetaData meta = rs.getMetaData();
                        int colCount = meta.getColumnCount();
                        StringBuilder cols = new StringBuilder();
                        StringBuilder vals = new StringBuilder();
                        for (int i = 1; i <= colCount; i++) {
                            if (i > 1) {
                                cols.append(", ");
                                vals.append(", ");
                            }
                            cols.append('"').append(meta.getColumnLabel(i).toLowerCase(Locale.ROOT)).append('"');
                            vals.append(toSqlLiteral(rs.getObject(i)));
                        }
                        try {
                            sqlWriter.write("INSERT INTO \"" + table + "\" (" + cols + ") VALUES (" + vals + ") ON CONFLICT DO NOTHING;\n");
                        } catch (IOException e) {
                            throw new UncheckedIOException(e);
                        }
                    });
                    sqlWriter.write("\n");
                }
                sqlWriter.write("SET session_replication_role = 'origin';\n");
                sqlWriter.flush();
                zip.closeEntry();

                // 3. Write manifest.json
                zip.putNextEntry(new ZipEntry("manifest.json"));
                Map<String, Object> manifest = new LinkedHashMap<>();
                manifest.put("format", "refira-backup-v1");
                manifest.put("exportedAtUtc", Instant.now().toString());
                manifest.put("tables", rowCounts);
                zip.write(objectMapper.writerWithDefaultPrettyPrinter().writeValueAsBytes(manifest));
                zip.closeEntry();
                zip.finish();
            }
        };

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .header(HttpHeaders.CACHE_CONTROL, "private, no-store, max-age=0")
                .contentType(MediaType.parseMediaType("application/zip"))
                .body(body);
    }

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public ApiResponse<Map<String, Object>> importBackup(@RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Backup .zip file is required");
        }
        Map<String, List<Map<String, Object>>> parsedTables = new LinkedHashMap<>();
        try (ZipInputStream zis = new ZipInputStream(new BufferedInputStream(file.getInputStream()), StandardCharsets.UTF_8)) {
            ZipEntry entry;
            while ((entry = zis.getNextEntry()) != null) {
                String name = entry.getName();
                if (!entry.isDirectory() && name.startsWith("data/") && name.endsWith(".ndjson")) {
                    String table = name.substring("data/".length(), name.length() - ".ndjson".length());
                    if (!ALLOWED_TABLES.contains(table)) {
                        continue; // Strictly ignore unknown tables
                    }
                    List<Map<String, Object>> rows = new ArrayList<>();
                    BufferedReader reader = new BufferedReader(new InputStreamReader(zis, StandardCharsets.UTF_8));
                    String line;
                    while ((line = reader.readLine()) != null) {
                        if (!line.isBlank()) {
                            rows.add(objectMapper.readValue(line, new TypeReference<>() {}));
                        }
                    }
                    parsedTables.put(table, rows);
                }
            }
        } catch (IOException e) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Invalid backup ZIP archive");
        }

        if (parsedTables.isEmpty()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "No valid backup data/*.ndjson files found in archive");
        }

        Map<String, Map<String, Integer>> report = new LinkedHashMap<>();
        for (String table : EXPORT_TABLES) {
            List<Map<String, Object>> rows = parsedTables.get(table);
            if (rows == null || rows.isEmpty()) continue;

            int inserted = 0;
            int skipped = 0;
            for (Map<String, Object> row : rows) {
                if (row.isEmpty()) continue;
                List<String> safeCols = new ArrayList<>();
                List<Object> params = new ArrayList<>();
                for (var e : row.entrySet()) {
                    if (e.getKey().matches("^[a-z0-9_]+$")) {
                        safeCols.add(e.getKey());
                        params.add(e.getValue());
                    }
                }
                if (safeCols.isEmpty()) continue;

                String placeholders = String.join(", ", Collections.nCopies(safeCols.size(), "?"));
                String sql = "INSERT INTO " + table + " (" + String.join(", ", safeCols) + ") VALUES (" + placeholders + ")";
                try {
                    jdbc.update(sql, params.toArray());
                    inserted++;
                } catch (DataIntegrityViolationException dup) {
                    skipped++; // Already exists — idempotent skip
                }
            }
            report.put(table, Map.of("inserted", inserted, "skipped", skipped));
        }

        return ApiResponse.ok("Backup import completed", Map.of("tables", report));
    }

    private String toSqlLiteral(Object val) {
        if (val == null) return "NULL";
        if (val instanceof Number) return val.toString();
        if (val instanceof Boolean b) return b ? "TRUE" : "FALSE";
        String str = val.toString()
                .replace("'", "''")
                .replace("\r", " ")
                .replace("\n", " ");
        return "'" + str + "'";
    }
}
