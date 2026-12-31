package com.resolvedesk.backend.repository;

import com.resolvedesk.backend.model.entity.Attachment;
import com.resolvedesk.backend.model.entity.BlockerImpact;
import com.resolvedesk.backend.model.entity.Request;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AttachmentRepository extends JpaRepository<Attachment, UUID> {
    List<Attachment> findByRequest(Request request);
    List<Attachment> findByBlocker(BlockerImpact blocker);
    boolean existsByRequestAndPurpose(Request request, String purpose);
    boolean existsByBlockerAndPurpose(BlockerImpact blocker, String purpose);
}
