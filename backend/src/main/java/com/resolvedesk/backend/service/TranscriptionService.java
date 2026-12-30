package com.resolvedesk.backend.service;

import com.resolvedesk.backend.repository.VoiceRecordingRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Map;
import java.util.UUID;

/**
 * Handles speech-to-text transcription via Smallest.ai Pulse.
 * The API key is kept on the backend only — never exposed to the frontend.
 */
@Service
public class TranscriptionService {

    private static final Logger log = LoggerFactory.getLogger(TranscriptionService.class);

    @Value("${smallestai.api-key:}")
    private String apiKey;

    @Value("${smallestai.api-url:https://api.smallest.ai/waves/v1/stt/}")
    private String apiUrl;

    private final VoiceRecordingRepository voiceRecordingRepository;
    private final FileService              fileService;
    private final RestTemplate             restTemplate = new RestTemplate();

    public TranscriptionService(VoiceRecordingRepository voiceRecordingRepository,
                                 FileService fileService) {
        this.voiceRecordingRepository = voiceRecordingRepository;
        this.fileService              = fileService;
    }

    /**
     * Submits a voice recording URL to Smallest.ai for transcription.
     * Runs asynchronously so it doesn't block the HTTP response.
     */
    @Async
    public void transcribe(UUID voiceRecordingId, String audioUrl) {
        if (apiKey == null || apiKey.isBlank()) {
            log.warn("Smallest.ai API key not configured — skipping transcription for {}", voiceRecordingId);
            return;
        }

        log.info("Transcribing voice recording {}", voiceRecordingId);

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(apiKey);

            Map<String, Object> body = Map.of(
                "url", audioUrl
            );

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);

            @SuppressWarnings("unchecked")
            Map<String, Object> response = restTemplate.exchange(
                    apiUrl + "?model=pulse&language=en",
                    HttpMethod.POST,
                    entity,
                    Map.class
            ).getBody();

            if (response != null) {
                Object text = response.containsKey("transcription")
                        ? response.get("transcription")
                        : response.get("text");
                if (text != null) {
                    fileService.saveTranscription(voiceRecordingId, text.toString());
                    log.info("Transcription saved for {}", voiceRecordingId);
                }
            }
        } catch (Exception e) {
            log.error("Transcription failed for {}: {}", voiceRecordingId, e.getMessage());
            voiceRecordingRepository.findById(voiceRecordingId).ifPresent(v -> {
                v.setTranscriptionStatus("FAILED");
                voiceRecordingRepository.save(v);
            });
        }
    }
}
