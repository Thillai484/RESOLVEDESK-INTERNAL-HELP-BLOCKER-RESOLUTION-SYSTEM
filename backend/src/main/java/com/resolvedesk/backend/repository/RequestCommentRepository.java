package com.resolvedesk.backend.repository;

import com.resolvedesk.backend.model.entity.Request;
import com.resolvedesk.backend.model.entity.RequestComment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface RequestCommentRepository extends JpaRepository<RequestComment, UUID> {
    List<RequestComment> findByRequestAndIsInternalOrderByCreatedAtAsc(Request request, boolean isInternal);
    List<RequestComment> findByRequestOrderByCreatedAtAsc(Request request);
    List<RequestComment> findByRequestAndParentCommentIsNullOrderByCreatedAtAsc(Request request);
}
