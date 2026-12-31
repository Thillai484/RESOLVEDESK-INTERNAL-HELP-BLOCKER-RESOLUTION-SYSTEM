package com.resolvedesk.backend.service;

import com.resolvedesk.backend.exception.BadRequestException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.security.InvalidKeyException;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/**
 * Local disk storage for uploaded files (avatars, logos, attachments, voice).
 * Files live under {@code app.upload-dir} and are served through
 * signed URLs so they work in <a>, <audio> and <img> tags without auth headers.
 */
@Service
public class FileStorageService {

    private static final long MAX_BYTES = 50L * 1024 * 1024; // 50 MB
    private static final Set<String> ALLOWED_EXT = Set.of(
        "png","jpg","jpeg","gif","webp",
        "pdf","txt","csv","doc","docx","xls","xlsx","ppt","pptx",
        "mp3","wav","ogg","webm","m4a"
    );
    private static final Set<String> BLOCKED_CONTENT_TYPES = Set.of(
        "text/html","application/xhtml+xml","image/svg+xml",
        "application/javascript","text/javascript","application/x-sh",
        "application/x-msdownload","application/x-httpd-php"
    );

    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(FileStorageService.class);

    private final Path rootDir;
    private final byte[] secret;

    public FileStorageService(
            @Value("${app.upload-dir:uploads}") String uploadDir,
            @Value("${app.file-secret:dev-file-secret-change-me}") String fileSecret) {
        if ("dev-file-secret-change-me".equals(fileSecret)) {
            log.warn("app.file-secret is using the default dev value — set APP_FILE_SECRET in production!");
        }
        this.rootDir = Paths.get(uploadDir).toAbsolutePath().normalize();
        this.secret = fileSecret.getBytes(StandardCharsets.UTF_8);
        try {
            Files.createDirectories(rootDir);
        } catch (IOException e) {
            throw new IllegalStateException("Cannot create upload directory: " + rootDir, e);
        }
    }

    /** Store an uploaded file; returns its storagePath (relative, e.g. "avatars/uuid_name.png"). */
    public String store(MultipartFile file, String folder) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("File is empty");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new BadRequestException("File size exceeds the 50 MB limit");
        }
        String original = file.getOriginalFilename() != null ? file.getOriginalFilename() : "file";
        String ext = extensionOf(original);
        if (!ALLOWED_EXT.contains(ext)) {
            throw new BadRequestException("File type not allowed: " + (ext.isEmpty() ? "unknown" : ext));
        }
        String ct = file.getContentType();
        if (ct != null && BLOCKED_CONTENT_TYPES.contains(ct.split(";")[0].trim().toLowerCase(Locale.ROOT))) {
            throw new BadRequestException("File content type not allowed: " + ct);
        }
        String safeFolder = sanitizeFolder(folder);
        String safeName = UUID.randomUUID().toString().substring(0, 8) + "_"
                + original.replaceAll("[^a-zA-Z0-9._-]", "_");
        String storagePath = safeFolder + "/" + safeName;

        Path target = resolve(storagePath);
        try {
            Files.createDirectories(target.getParent());
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException e) {
            throw new BadRequestException("Could not store file: " + e.getMessage());
        }
        return storagePath;
    }

    public Resource load(String storagePath) {
        Path p = resolve(storagePath);
        if (!Files.exists(p) || !Files.isRegularFile(p)) {
            throw new com.resolvedesk.backend.exception.ResourceNotFoundException("File", storagePath);
        }
        return new FileSystemResource(p);
    }

    public void delete(String storagePath) {
        try {
            Files.deleteIfExists(resolve(storagePath));
        } catch (IOException ignored) { }
    }

    /** Resolve a storagePath safely inside the upload root. */
    public Path resolve(String storagePath) {
        if (storagePath == null || storagePath.isBlank() || storagePath.contains("..")) {
            throw new BadRequestException("Invalid file path");
        }
        Path p = rootDir.resolve(storagePath).normalize();
        if (!p.startsWith(rootDir)) {
            throw new BadRequestException("Invalid file path");
        }
        return p;
    }

    /* ── Signed URLs ─────────────────────────────────────────── */

    public String signature(String storagePath) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return HexFormat.of().formatHex(
                mac.doFinal(storagePath.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException | InvalidKeyException e) {
            throw new IllegalStateException(e);
        }
    }

    public boolean verify(String storagePath, String sig) {
        if (storagePath == null || sig == null) return false;
        String expected = signature(storagePath);
        return java.security.MessageDigest.isEqual(
            expected.getBytes(StandardCharsets.UTF_8),
            sig.getBytes(StandardCharsets.UTF_8));
    }

    private String extensionOf(String name) {
        int dot = name.lastIndexOf('.');
        return dot >= 0 ? name.substring(dot + 1).toLowerCase(Locale.ROOT) : "";
    }

    private String sanitizeFolder(String folder) {
        if (folder == null || folder.isBlank()) return "files";
        String clean = folder.replaceAll("[^a-zA-Z0-9/_-]", "");
        clean = clean.replaceAll("/+$", "");
        if (clean.isBlank() || clean.contains("..")) return "files";
        return clean;
    }
}
