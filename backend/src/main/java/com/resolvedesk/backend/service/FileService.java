package com.resolvedesk.backend.service;

import com.resolvedesk.backend.exception.BadRequestException;
import com.resolvedesk.backend.exception.ResourceNotFoundException;
import com.resolvedesk.backend.model.entity.Attachment;
import com.resolvedesk.backend.model.entity.BlockerImpact;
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
        "audio/webm","audio/ogg","audio/mpeg","audio/wav","audio/mp4","audio/x-m4a"
    );

    private final AttachmentRepository     attachmentRepository;
    private final VoiceRecordingRepository voiceRecordingRepository;
    private final RequestRepository        requestRepository;
    private final RequestService           requestService;
    private final BlockerService           blockerService;
    private final FileStorageService       fileStorageService;

    public FileService(AttachmentRepository attachmentRepository,
                       VoiceRecordingRepository voiceRecordingRepository,
                       RequestRepository requestRepository,
                       RequestService requestService,
                       BlockerService blockerService,
                       FileStorageService fileStorageService) {
        this.attachmentRepository     = attachmentRepository;
        this.voiceRecordingRepository = voiceRecordingRepository;
        this.requestRepository        = requestRepository;
        this.requestService           = requestService;
        this.blockerService           = blockerService;
        this.fileStorageService       = fileStorageService;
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
        return saveAttachment(uploader, requestId, fileName, fileType, fileSize, storagePath, downloadUrl, "EVIDENCE");
    }

    @Transactional
    public Attachment saveAttachment(Profile uploader, UUID requestId,
                                      String fileName, String fileType,
                                      Long fileSize, String storagePath,
                                      String downloadUrl, String purpose) {
        if (uploader.getRole() == com.resolvedesk.backend.model.enums.Role.ADMIN) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Administrators have view-only access to request attachments");
        }
        if (fileName == null || fileName.isBlank()) {
            throw new BadRequestException("fileName is required");
        }
        if (storagePath == null || storagePath.isBlank() || downloadUrl == null || downloadUrl.isBlank()) {
            throw new BadRequestException("storagePath and downloadUrl are required");
        }
        String cleanPurpose = normalizeAndValidatePurpose(purpose, uploader, fileName, fileType);
        assertStoragePathOwnedByCompany(storagePath, uploader);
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
                .purpose(cleanPurpose)
                .build());
    }

    @Transactional
    public Attachment saveBlockerAttachment(Profile uploader, UUID blockerId,
                                             String fileName, String fileType,
                                             Long fileSize, String storagePath,
                                             String downloadUrl) {
        return saveBlockerAttachment(uploader, blockerId, fileName, fileType, fileSize, storagePath, downloadUrl, "EVIDENCE");
    }

    @Transactional
    public Attachment saveBlockerAttachment(Profile uploader, UUID blockerId,
                                             String fileName, String fileType,
                                             Long fileSize, String storagePath,
                                             String downloadUrl, String purpose) {
        if (uploader.getRole() == com.resolvedesk.backend.model.enums.Role.ADMIN) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Administrators have view-only access to blocker evidence");
        }
        if (fileName == null || fileName.isBlank()) {
            throw new BadRequestException("fileName is required");
        }
        if (storagePath == null || storagePath.isBlank() || downloadUrl == null || downloadUrl.isBlank()) {
            throw new BadRequestException("storagePath and downloadUrl are required");
        }
        String cleanPurpose = normalizeAndValidatePurpose(purpose, uploader, fileName, fileType);
        assertStoragePathOwnedByCompany(storagePath, uploader);
        validateFile(fileType, fileSize);

        BlockerImpact blocker = blockerService.getByIdForCompany(blockerId, uploader.getCompany(), uploader);

        return attachmentRepository.save(Attachment.builder()
                .blocker(blocker)
                .uploadedBy(uploader)
                .fileName(fileName)
                .fileType(fileType)
                .fileSize(fileSize)
                .storagePath(storagePath)
                .downloadUrl(downloadUrl)
                .purpose(cleanPurpose)
                .build());
    }

    private String normalizeAndValidatePurpose(String purpose, Profile uploader, String fileName, String fileType) {
        String p = (purpose == null || purpose.isBlank()) ? "EVIDENCE" : purpose.trim().toUpperCase();
        if (!p.equals("EVIDENCE") && !p.equals("RESOLUTION")) {
            throw new BadRequestException("Invalid attachment purpose: " + purpose);
        }
        if (p.equals("RESOLUTION")) {
            if (uploader.getRole() != com.resolvedesk.backend.model.enums.Role.SUPPORT_AGENT
                    && uploader.getRole() != com.resolvedesk.backend.model.enums.Role.MANAGER) {
                throw new org.springframework.security.access.AccessDeniedException(
                        "Only support agents or managers can upload a resolution report PDF");
            }
            boolean isPdfName = fileName.toLowerCase(java.util.Locale.ROOT).endsWith(".pdf");
            boolean isPdfMime = fileType == null || fileType.isBlank()
                    || fileType.split(";")[0].trim().equalsIgnoreCase("application/pdf");
            if (!isPdfName || !isPdfMime) {
                throw new BadRequestException("Resolution report must be a PDF document (.pdf)");
            }
        }
        return p;
    }

    /**
     * Records a voice recording uploaded to storage.
     */
    @Transactional
    public VoiceRecording saveVoiceRecording(Profile uploader, UUID requestId,
                                              String storagePath, String downloadUrl,
                                              Integer durationSeconds) {
        return saveVoiceRecording(uploader, requestId, null, storagePath, downloadUrl, durationSeconds);
    }

    @Transactional
    public VoiceRecording saveVoiceRecording(Profile uploader, UUID requestId, UUID blockerId,
                                              String storagePath, String downloadUrl,
                                              Integer durationSeconds) {
        if (uploader.getRole() == com.resolvedesk.backend.model.enums.Role.ADMIN) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Administrators have view-only access to request and blocker voice recordings");
        }
        if (storagePath == null || storagePath.isBlank() || downloadUrl == null || downloadUrl.isBlank()) {
            throw new BadRequestException("storagePath and downloadUrl are required");
        }
        assertStoragePathOwnedByCompany(storagePath, uploader);
        Request request = requestId != null
                ? requestRepository.findById(requestId)
                    .orElseThrow(() -> new ResourceNotFoundException("Request", requestId.toString()))
                : null;
        if (request != null) {
            requestService.assertCanView(request, uploader);
        }
        BlockerImpact blocker = blockerId != null
                ? blockerService.getByIdForCompany(blockerId, uploader.getCompany(), uploader)
                : null;

        return voiceRecordingRepository.save(VoiceRecording.builder()
                .request(request)
                .blocker(blocker)
                .uploadedBy(uploader)
                .storagePath(storagePath)
                .downloadUrl(downloadUrl)
                .durationSeconds(durationSeconds)
                .transcriptionStatus("PENDING")
                .build());
    }

    private void assertStoragePathOwnedByCompany(String storagePath, Profile actor) {
        if (storagePath.contains("..")) {
            throw new BadRequestException("Invalid storagePath");
        }
        if (storagePath.startsWith("companies/")) {
            String prefix = "companies/" + actor.getCompany().getId() + "/";
            if (!storagePath.startsWith(prefix)) {
                throw new org.springframework.security.access.AccessDeniedException("Access denied");
            }
        }
    }

    public boolean canDeleteObject(String storagePath, Profile actor) {
        if (storagePath == null || storagePath.isBlank() || storagePath.contains("..")) {
            return false;
        }
        String companyPrefix = "companies/" + actor.getCompany().getId() + "/";
        if (storagePath.startsWith("companies/")) {
            if (!storagePath.startsWith(companyPrefix)) return false;
            return actor.getRole() == com.resolvedesk.backend.model.enums.Role.ADMIN
                    || actor.getRole() == com.resolvedesk.backend.model.enums.Role.MANAGER
                    || storagePath.contains("/avatars/" + actor.getId() + "/");
        }
        return actor.getRole() == com.resolvedesk.backend.model.enums.Role.ADMIN;
    }

    public List<Attachment> getAttachmentsForRequest(UUID requestId, Profile viewer) {
        Request request = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Request", requestId.toString()));
        requestService.assertCanView(request, viewer);
        return attachmentRepository.findByRequest(request);
    }

    public List<Attachment> getAttachmentsForBlocker(UUID blockerId, Profile viewer) {
        BlockerImpact blocker = blockerService.getByIdForCompany(blockerId, viewer.getCompany(), viewer);
        return attachmentRepository.findByBlocker(blocker);
    }

    public List<VoiceRecording> getVoiceRecordingsForRequest(UUID requestId, Profile viewer) {
        Request request = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Request", requestId.toString()));
        requestService.assertCanView(request, viewer);
        return voiceRecordingRepository.findByRequest(request);
    }

    public List<VoiceRecording> getVoiceRecordingsForBlocker(UUID blockerId, Profile viewer) {
        BlockerImpact blocker = blockerService.getByIdForCompany(blockerId, viewer.getCompany(), viewer);
        return voiceRecordingRepository.findByBlocker(blocker);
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
        } else if (attachment.getBlocker() != null) {
            blockerService.getByIdForCompany(attachment.getBlocker().getId(), actor.getCompany(), actor);
        }
        if (!attachment.getUploadedBy().getId().equals(actor.getId())
                && actor.getRole() == com.resolvedesk.backend.model.enums.Role.EMPLOYEE) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "You can only delete your own attachments");
        }
        String storagePath = attachment.getStoragePath();
        attachmentRepository.delete(attachment);
        if (storagePath != null && !storagePath.isBlank()) {
            fileStorageService.delete(storagePath);
        }
    }

    private void validateFile(String fileType, Long fileSize) {
        if (fileSize != null && fileSize > MAX_FILE_BYTES) {
            throw new BadRequestException("File size exceeds the 50 MB limit");
        }
        if (fileType != null && !fileType.isBlank()) {
            String baseType = fileType.split(";")[0].trim().toLowerCase();
            if (!ALLOWED_TYPES.contains(baseType)) {
                throw new BadRequestException("File type not allowed: " + fileType);
            }
        }
    }
}
