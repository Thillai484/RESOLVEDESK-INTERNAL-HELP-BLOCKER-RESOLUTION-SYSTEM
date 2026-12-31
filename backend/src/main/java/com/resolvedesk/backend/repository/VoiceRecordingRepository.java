package com.resolvedesk.backend.repository;

import com.resolvedesk.backend.model.entity.BlockerImpact;
import com.resolvedesk.backend.model.entity.Request;
import com.resolvedesk.backend.model.entity.VoiceRecording;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface VoiceRecordingRepository extends JpaRepository<VoiceRecording, UUID> {
    List<VoiceRecording> findByRequest(Request request);
    List<VoiceRecording> findByBlocker(BlockerImpact blocker);
    List<VoiceRecording> findByTranscriptionStatus(String status);
}
