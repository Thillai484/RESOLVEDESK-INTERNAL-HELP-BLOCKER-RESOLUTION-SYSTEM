package com.resolvedesk.backend.service;

import com.resolvedesk.backend.exception.BadRequestException;
import com.resolvedesk.backend.exception.ResourceNotFoundException;
import com.resolvedesk.backend.model.entity.Attachment;
import com.resolvedesk.backend.model.entity.Profile;
import com.resolvedesk.backend.model.entity.Request;
import com.resolvedesk.backend.model.entity.VoiceRecording;
import com.resolvedesk.backend.repository.AttachmentRepository;
import com.resolvedesk.backend.repository.RequestRepository;
import com.resolvedesk.backend.repository.VoiceRecordingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class FileService {

    private static final long MAX_FILE_BYTES  = 50L * 1024 * 1024; // 50 MB
    private static final List<String> ALLOWED_TYPES = List.of(
        "image/jpeg","image/png","image/gif","image/webp",
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "text/plain","text/csv",
        "audio/webm","audio/ogg","audio/mpeg","audio/wav","audio/mp4"
    );

    private final AttachmentRepository     attachmentRepository;
    private final VoiceRecordingRepository voiceRecordingRepository;
    private final RequestRepository        requestRepository;
    private final RequestService           requestService;

    public FileService(AttachmentRepository attachmentRepository,
                       VoiceRecordingRepository voiceRecordingRepository,
                       RequestRepository requestRepository,
                       RequestService requestService) {
        this.attachmentRepository     = attachmentRepository;
        this.voiceRecordingRepository = voiceRecordingRepository;
        this.requestRepository        = requestRepository;
        this.requestService           = requestService;
    }

    /**
     * Records that a file has been uploaded to Firebase Storage
     * and saves the metadata in the database.
     * The actual upload happens on the frontend using Firebase Storage SDK.
     */
    @Transactional
    public Attachment saveAttachment(Profile uploader, UUID requestId,
                                      String fileName, String fileType,
                                      Long fileSize, String storagePath,
                                      String downloadUrl) {
        validateFile(fileType, fileSize);

        Request request = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Request", requestId.toString()));
        requestService.assertCanView(request, uploader);

        return attachmentRepository.save(Attachment.builder()
                .request(request)
                .uploadedBy(uploader)
                .fileName(fileName)
                .fileType(fileType)
                .fileSize(fileSize)
                .storagePath(storagePath)
                .downloadUrl(downloadUrl)
                .build());
    }

    /**
     * Records a voice recording uploaded to Firebase Storage.
     */
    @Transactional
    public VoiceRecording saveVoiceRecording(Profile uploader, UUID requestId,
                                              String storagePath, String downloadUrl,
                                              Integer durationSeconds) {
        Request request = requestId != null
                ? requestRepository.findById(requestId).orElse(null)
                : null;
        if (request != null) {
            requestService.assertCanView(request, uploader);
        }

        return voiceRecordingRepository.save(VoiceRecording.builder()
                .request(request)
                .uploadedBy(uploader)
                .storagePath(storagePath)
                .downloadUrl(downloadUrl)
                .durationSeconds(durationSeconds)
                .transcriptionStatus("PENDING")
                .build());
    }

    public List<Attachment> getAttachmentsForRequest(UUID requestId, Profile viewer) {
        Request request = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Request", requestId.toString()));
        requestService.assertCanView(request, viewer);
        return attachmentRepository.findByRequest(request);
    }

    public List<VoiceRecording> getVoiceRecordingsForRequest(UUID requestId, Profile viewer) {
        Request request = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Request", requestId.toString()));
        requestService.assertCanView(request, viewer);
        return voiceRecordingRepository.findByRequest(request);
    }

    @Transactional
    public void saveTranscription(UUID voiceId, String transcription) {
        voiceRecordingRepository.findById(voiceId).ifPresent(v -> {
            v.setTranscription(transcription);
            v.setTranscriptionStatus("COMPLETED");
            voiceRecordingRepository.save(v);
        });
    }

    @Transactional
    public void deleteAttachment(UUID attachmentId, Profile actor) {
        Attachment attachment = attachmentRepository.findById(attachmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Attachment", attachmentId.toString()));
        if (attachment.getRequest() != null) {
            requestService.assertCanView(attachment.getRequest(), actor);
        }
        if (!attachment.getUploadedBy().getId().equals(actor.getId())
                && actor.getRole() == com.resolvedesk.backend.model.enums.Role.EMPLOYEE) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "You can only delete your own attachments");
        }
        attachmentRepository.delete(attachment);
    }

    private void validateFile(String fileType, Long fileSize) {
        if (fileSize != null && fileSize > MAX_FILE_BYTES) {
            throw new BadRequestException("File size exceeds the 50 MB limit");
        }
        if (fileType != null && !ALLOWED_TYPES.contains(fileType.toLowerCase())) {
            throw new BadRequestException("File type not allowed: " + fileType);
        }
    }
}
