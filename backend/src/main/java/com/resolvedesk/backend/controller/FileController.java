package com.resolvedesk.backend.controller;

import com.resolvedesk.backend.exception.BadRequestException;
import com.resolvedesk.backend.model.entity.Attachment;
import com.resolvedesk.backend.model.entity.VoiceRecording;
import com.resolvedesk.backend.security.CurrentUser;
import com.resolvedesk.backend.service.FileService;
import com.resolvedesk.backend.service.FileStorageService;
import com.resolvedesk.backend.service.TranscriptionService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/files")
public class FileController {

    private final FileService          fileService;
    private final FileStorageService   fileStorage;
    private final TranscriptionService transcriptionService;

    public FileController(FileService fileService, FileStorageService fileStorage,
                          TranscriptionService transcriptionService) {
        this.fileService          = fileService;
        this.fileStorage          = fileStorage;
        this.transcriptionService = transcriptionService;
    }

    /**
     * Upload a file to server-side storage. Returns storagePath + a signed
     * downloadUrl that works in <a>/<audio>/<img> without auth headers.
     */
    @PostMapping("/upload")
    public ResponseEntity<Map<String, String>> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "folder", required = false) String folder,
            HttpServletRequest request) {
        String storagePath = fileStorage.store(file, folder);
        String base = request.getScheme() + "://" + request.getServerName()
                + (request.getServerPort() == 80 || request.getServerPort() == 443
                    ? "" : ":" + request.getServerPort())
                + request.getContextPath();
        String downloadUrl = base + "/files/download?path="
                + URLEncoder.encode(storagePath, StandardCharsets.UTF_8)
                + "&sig=" + fileStorage.signature(storagePath);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("storagePath", storagePath, "downloadUrl", downloadUrl));
    }

    /**
     * Public signed download — signature verified inside; permitAll in
     * SecurityConfig so <audio>/<img>/<a> tags work without Bearer tokens.
     */
    @GetMapping("/download")
    public ResponseEntity<Resource> download(@RequestParam String path,
                                              @RequestParam String sig,
                                              @RequestHeader(value = "Range", required = false) String range) throws IOException {
        if (!fileStorage.verify(path, sig)) {
            throw new BadRequestException("Invalid or tampered file link");
        }
        Resource resource = fileStorage.load(path);
        Path filePath = resource.getFile().toPath();
        long size = Files.size(filePath);
        String contentType = Files.probeContentType(filePath);
        MediaType mediaType = contentType != null ? MediaType.parseMediaType(contentType) : MediaType.APPLICATION_OCTET_STREAM;
        String fileName = filePath.getFileName().toString();

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(mediaType);
        headers.add(HttpHeaders.CONTENT_DISPOSITION,
                "inline; filename=\"" + fileName.replace("\"", "") + "\"");
        headers.add(HttpHeaders.ACCEPT_RANGES, "bytes");

        // Basic single-range support (needed for <audio> seeking)
        if (range != null && range.startsWith("bytes=")) {
            String[] parts = range.substring(6).split("-");
            long start = Long.parseLong(parts[0]);
            long end = parts.length > 1 && !parts[1].isEmpty() ? Long.parseLong(parts[1]) : size - 1;
            end = Math.min(end, size - 1);
            long length = end - start + 1;
            headers.set(HttpHeaders.CONTENT_RANGE, "bytes " + start + "-" + end + "/" + size);
            headers.setContentLength(length);
            InputStream in = Files.newInputStream(filePath);
            in.skipNBytes(start);
            return new ResponseEntity<>(new InputStreamResource(new BoundedInputStream(in, length)) {
                @Override public long contentLength() { return length; }
            }, headers, HttpStatus.PARTIAL_CONTENT);
        }

        headers.setContentLength(size);
        return new ResponseEntity<>(resource, headers, HttpStatus.OK);
    }

    /** Delete a stored file (authenticated; used when removing attachments). */
    @DeleteMapping("/object")
    public ResponseEntity<Void> deleteObject(@RequestBody Map<String, String> body) {
        String storagePath = body.get("storagePath");
        if (storagePath == null || storagePath.isBlank()) {
            throw new BadRequestException("storagePath is required");
        }
        fileStorage.delete(storagePath);
        return ResponseEntity.noContent().build();
    }

    /**
     * After the frontend uploads a file to Firebase Storage,
     * it calls this endpoint to save the metadata in the database.
     */
    @PostMapping("/attachments")
    public ResponseEntity<Attachment> saveAttachment(@RequestBody Map<String, Object> body) {
        UUID   requestId   = UUID.fromString((String) body.get("requestId"));
        String fileName    = (String) body.get("fileName");
        String fileType    = (String) body.get("fileType");
        Long   fileSize    = body.get("fileSize") != null
                             ? Long.valueOf(body.get("fileSize").toString()) : null;
        String storagePath = (String) body.get("storagePath");
        String downloadUrl = (String) body.get("downloadUrl");

        Attachment saved = fileService.saveAttachment(
                CurrentUser.get(), requestId, fileName,
                fileType, fileSize, storagePath, downloadUrl);

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/attachments/request/{requestId}")
    public ResponseEntity<List<Attachment>> getAttachments(@PathVariable UUID requestId) {
        return ResponseEntity.ok(fileService.getAttachmentsForRequest(requestId, CurrentUser.get()));
    }

    @DeleteMapping("/attachments/{id}")
    public ResponseEntity<Void> deleteAttachment(@PathVariable UUID id) {
        fileService.deleteAttachment(id, CurrentUser.get());
        return ResponseEntity.noContent().build();
    }

    /**
     * After the frontend uploads audio to Firebase Storage,
     * it calls this endpoint to register the recording and trigger transcription.
     */
    @PostMapping("/voice")
    public ResponseEntity<VoiceRecording> saveVoiceRecording(@RequestBody Map<String, Object> body) {
        UUID    requestId       = body.get("requestId") != null
                                  ? UUID.fromString((String) body.get("requestId")) : null;
        String  storagePath     = (String) body.get("storagePath");
        String  downloadUrl     = (String) body.get("downloadUrl");
        Integer durationSeconds = body.get("durationSeconds") != null
                                  ? Integer.valueOf(body.get("durationSeconds").toString()) : null;

        VoiceRecording saved = fileService.saveVoiceRecording(
                CurrentUser.get(), requestId, storagePath, downloadUrl, durationSeconds);

        // Kick off async transcription
        transcriptionService.transcribe(saved.getId(), downloadUrl);

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/voice/request/{requestId}")
    public ResponseEntity<List<VoiceRecording>> getVoiceRecordings(@PathVariable UUID requestId) {
        return ResponseEntity.ok(fileService.getVoiceRecordingsForRequest(requestId, CurrentUser.get()));
    }

    /** InputStream capped at a byte limit (for HTTP Range responses). */
    private static class BoundedInputStream extends java.io.FilterInputStream {
        private long remaining;
        BoundedInputStream(InputStream in, long length) { super(in); this.remaining = length; }
        @Override public int read() throws IOException {
            if (remaining <= 0) return -1;
            int b = super.read();
            if (b != -1) remaining--;
            return b;
        }
        @Override public int read(byte[] b, int off, int len) throws IOException {
            if (remaining <= 0) return -1;
            int n = super.read(b, off, (int) Math.min(len, remaining));
            if (n > 0) remaining -= n;
            return n;
        }
    }
}
