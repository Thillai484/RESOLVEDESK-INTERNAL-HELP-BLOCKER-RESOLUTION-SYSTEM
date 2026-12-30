package com.resolvedesk.backend.repository;

import com.resolvedesk.backend.model.entity.Escalation;
import com.resolvedesk.backend.model.entity.Request;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface EscalationRepository extends JpaRepository<Escalation, UUID> {
    List<Escalation> findByRequestOrderByCreatedAtDesc(Request request);
    List<Escalation> findByIsResolved(boolean isResolved);
}
