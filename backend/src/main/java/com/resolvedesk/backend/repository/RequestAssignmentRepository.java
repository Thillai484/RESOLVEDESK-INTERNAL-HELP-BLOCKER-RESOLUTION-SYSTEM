package com.resolvedesk.backend.repository;

import com.resolvedesk.backend.model.entity.Request;
import com.resolvedesk.backend.model.entity.RequestAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface RequestAssignmentRepository extends JpaRepository<RequestAssignment, UUID> {
    List<RequestAssignment> findByRequestAndIsCurrent(Request request, boolean isCurrent);
    List<RequestAssignment> findByRequestOrderByCreatedAtDesc(Request request);
}
