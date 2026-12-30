package com.resolvedesk.backend.controller;

import com.resolvedesk.backend.model.entity.Attachment;
import com.resolvedesk.backend.model.entity.VoiceRecording;
import com.resolvedesk.backend.security.CurrentUser;
import com.resolvedesk.backend.service.FileService;
import com.resolvedesk.backend.service.TranscriptionService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/files")
public class FileController {

    private final FileService          fileService;
    private final TranscriptionService transcriptionService;

    public FileController(FileService fileService, TranscriptionService transcriptionService) {
        this.fileService          = fileService;
        this.transcriptionService = transcriptionService;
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
}
