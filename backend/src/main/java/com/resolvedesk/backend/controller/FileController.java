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
        UUID companyId = CurrentUser.get().getCompany().getId();
        String scopedFolder = (folder != null && folder.startsWith("companies/" + companyId + "/"))
                ? folder
                : "companies/" + companyId + "/" + (folder != null && !folder.isBlank() ? folder : "files");
        String storagePath = fileStorage.store(file, scopedFolder);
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
        String fileName = filePath.getFileName().toString();
        String contentType = Files.probeContentType(filePath);
        if (contentType == null || contentType.isBlank()) {
            contentType = fallbackContentType(fileName);
        }
        MediaType mediaType = MediaType.parseMediaType(contentType);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(mediaType);
        headers.add(HttpHeaders.CONTENT_DISPOSITION,
                "inline; filename=\"" + fileName.replace("\"", "") + "\"");
        headers.add(HttpHeaders.ACCEPT_RANGES, "bytes");

        // Basic single-range support (needed for <audio> seeking)
        if (range != null && range.startsWith("bytes=")) {
            try {
                String[] parts = range.substring(6).split("-", -1);
                long start = parts[0].isEmpty() ? 0 : Long.parseLong(parts[0].trim());
                long end = (parts.length > 1 && !parts[1].isEmpty()) ? Long.parseLong(parts[1].trim()) : size - 1;
                if (start < 0 || start >= size || end < start) {
                    headers.set(HttpHeaders.CONTENT_RANGE, "bytes */" + size);
                    return ResponseEntity.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE).headers(headers).build();
                }
                end = Math.min(end, size - 1);
                long length = end - start + 1;
                headers.set(HttpHeaders.CONTENT_RANGE, "bytes " + start + "-" + end + "/" + size);
                headers.setContentLength(length);
                InputStream in = Files.newInputStream(filePath);
                in.skipNBytes(start);
                return new ResponseEntity<>(new InputStreamResource(new BoundedInputStream(in, length)) {
                    @Override public long contentLength() { return length; }
                }, headers, HttpStatus.PARTIAL_CONTENT);
            } catch (NumberFormatException ex) {
                headers.set(HttpHeaders.CONTENT_RANGE, "bytes */" + size);
                return ResponseEntity.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE).headers(headers).build();
            }
        }

        headers.setContentLength(size);
        return new ResponseEntity<>(resource, headers, HttpStatus.OK);
    }

    private String fallbackContentType(String fileName) {
        String lower = fileName.toLowerCase(java.util.Locale.ROOT);
        if (lower.endsWith(".webm")) return "audio/webm";
        if (lower.endsWith(".ogg"))  return "audio/ogg";
        if (lower.endsWith(".mp3"))  return "audio/mpeg";
        if (lower.endsWith(".wav"))  return "audio/wav";
        if (lower.endsWith(".m4a"))  return "audio/mp4";
        if (lower.endsWith(".png"))  return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".gif"))  return "image/gif";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".pdf"))  return "application/pdf";
        if (lower.endsWith(".txt"))  return "text/plain";
        if (lower.endsWith(".csv"))  return "text/csv";
        return MediaType.APPLICATION_OCTET_STREAM_VALUE;
    }

    /** Delete a stored file (authenticated + company/role authorized). */
    @DeleteMapping("/object")
    public ResponseEntity<Void> deleteObject(@RequestBody Map<String, String> body) {
        String storagePath = body.get("storagePath");
        if (storagePath == null || storagePath.isBlank()) {
            throw new BadRequestException("storagePath is required");
        }
        if (!fileService.canDeleteObject(storagePath, CurrentUser.get())) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "You do not have permission to delete this file");
        }
        fileStorage.delete(storagePath);
        return ResponseEntity.noContent().build();
    }

    /**
     * After the frontend uploads a file to storage,
     * it calls this endpoint to save the metadata in the database.
     */
    @PostMapping("/attachments")
    public ResponseEntity<Attachment> saveAttachment(@RequestBody Map<String, Object> body) {
        Object rawReqId     = body.get("requestId");
        Object rawBlockerId = body.get("blockerId");
        boolean hasReq      = rawReqId != null && !rawReqId.toString().isBlank();
        boolean hasBlocker  = rawBlockerId != null && !rawBlockerId.toString().isBlank();
        if (!hasReq && !hasBlocker) {
            throw new BadRequestException("requestId or blockerId is required");
        }
        String fileName    = (String) body.get("fileName");
        String fileType    = (String) body.get("fileType");
        Long   fileSize    = body.get("fileSize") != null
                             ? Long.valueOf(body.get("fileSize").toString()) : null;
        String storagePath = (String) body.get("storagePath");
        String downloadUrl = (String) body.get("downloadUrl");
        String purpose     = (String) body.get("purpose");

        Attachment saved = hasReq
                ? fileService.saveAttachment(
                        CurrentUser.get(), parseUuid(rawReqId.toString(), "requestId"),
                        fileName, fileType, fileSize, storagePath, downloadUrl, purpose)
                : fileService.saveBlockerAttachment(
                        CurrentUser.get(), parseUuid(rawBlockerId.toString(), "blockerId"),
                        fileName, fileType, fileSize, storagePath, downloadUrl, purpose);

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/attachments/request/{requestId}")
    public ResponseEntity<List<Attachment>> getAttachments(@PathVariable UUID requestId) {
        return ResponseEntity.ok(fileService.getAttachmentsForRequest(requestId, CurrentUser.get()));
    }

    @GetMapping("/attachments/blocker/{blockerId}")
    public ResponseEntity<List<Attachment>> getBlockerAttachments(@PathVariable UUID blockerId) {
        return ResponseEntity.ok(fileService.getAttachmentsForBlocker(blockerId, CurrentUser.get()));
    }

    @DeleteMapping("/attachments/{id}")
    public ResponseEntity<Void> deleteAttachment(@PathVariable UUID id) {
        fileService.deleteAttachment(id, CurrentUser.get());
        return ResponseEntity.noContent().build();
    }

    /**
     * After the frontend uploads audio to storage,
     * it calls this endpoint to register the recording and trigger transcription.
     */
    @PostMapping("/voice")
    public ResponseEntity<VoiceRecording> saveVoiceRecording(@RequestBody Map<String, Object> body) {
        UUID    requestId       = body.get("requestId") != null && !body.get("requestId").toString().isBlank()
                                  ? parseUuid(body.get("requestId").toString(), "requestId") : null;
        UUID    blockerId       = body.get("blockerId") != null && !body.get("blockerId").toString().isBlank()
                                  ? parseUuid(body.get("blockerId").toString(), "blockerId") : null;
        String  storagePath     = (String) body.get("storagePath");
        String  downloadUrl     = (String) body.get("downloadUrl");
        Integer durationSeconds = body.get("durationSeconds") != null
                                  ? Integer.valueOf(body.get("durationSeconds").toString()) : null;

        VoiceRecording saved = fileService.saveVoiceRecording(
                CurrentUser.get(), requestId, blockerId, storagePath, downloadUrl, durationSeconds);

        // Kick off async transcription
        transcriptionService.transcribe(saved.getId(), downloadUrl);

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    private UUID parseUuid(String raw, String field) {
        try {
            return UUID.fromString(raw);
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid UUID for " + field);
        }
    }

    @GetMapping("/voice/request/{requestId}")
    public ResponseEntity<List<VoiceRecording>> getVoiceRecordings(@PathVariable UUID requestId) {
        return ResponseEntity.ok(fileService.getVoiceRecordingsForRequest(requestId, CurrentUser.get()));
    }

    @GetMapping("/voice/blocker/{blockerId}")
    public ResponseEntity<List<VoiceRecording>> getBlockerVoiceRecordings(@PathVariable UUID blockerId) {
        return ResponseEntity.ok(fileService.getVoiceRecordingsForBlocker(blockerId, CurrentUser.get()));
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
