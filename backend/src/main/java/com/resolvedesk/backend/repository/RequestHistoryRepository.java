package com.resolvedesk.backend.repository;

import com.resolvedesk.backend.model.entity.Request;
import com.resolvedesk.backend.model.entity.RequestHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface RequestHistoryRepository extends JpaRepository<RequestHistory, UUID> {
    List<RequestHistory> findByRequestOrderByCreatedAtAsc(Request request);
}
