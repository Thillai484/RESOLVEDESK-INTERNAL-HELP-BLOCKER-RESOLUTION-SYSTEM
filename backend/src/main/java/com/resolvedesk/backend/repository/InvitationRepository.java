package com.resolvedesk.backend.repository;

import com.resolvedesk.backend.model.entity.Company;
import com.resolvedesk.backend.model.entity.Invitation;
import com.resolvedesk.backend.model.enums.InvitationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface InvitationRepository extends JpaRepository<Invitation, UUID> {
    Optional<Invitation> findByToken(String token);
    Optional<Invitation> findByEmailAndCompanyAndStatus(String email, Company company, InvitationStatus status);
    Optional<Invitation> findFirstByEmailAndCompanyOrderByCreatedAtDesc(String email, Company company);
    Optional<Invitation> findFirstByEmailIgnoreCaseAndCompanyOrderByCreatedAtDesc(String email, Company company);
    boolean existsByEmailAndCompanyAndStatus(String email, Company company, InvitationStatus status);
    Page<Invitation> findByCompany(Company company, Pageable pageable);
    long countByCompany(Company company);
    long countByCompanyAndStatus(Company company, InvitationStatus status);
}
