package com.resolvedesk.backend.service;

import com.resolvedesk.backend.exception.BadRequestException;
import com.resolvedesk.backend.model.dto.InviteEmployeeDto;
import com.resolvedesk.backend.model.entity.*;
import com.resolvedesk.backend.model.enums.InvitationStatus;
import com.resolvedesk.backend.model.enums.NotificationType;
import com.resolvedesk.backend.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class InvitationService {

    private final InvitationRepository invitationRepository;
    private final DepartmentRepository departmentRepository;
    private final NotificationService notificationService;

    public InvitationService(InvitationRepository invitationRepository,
                              DepartmentRepository departmentRepository,
                              NotificationService notificationService) {
        this.invitationRepository = invitationRepository;
        this.departmentRepository = departmentRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public Invitation invite(Company company, Profile invitedBy, InviteEmployeeDto dto) {
        if (invitationRepository.existsByEmailAndCompanyAndStatus(
                dto.email(), company, InvitationStatus.PENDING)) {
            throw new BadRequestException("A pending invitation already exists for " + dto.email());
        }

        Department dept = null;
        if (dto.departmentId() != null) {
            dept = departmentRepository.findById(dto.departmentId()).orElse(null);
        }

        Invitation invitation = Invitation.builder()
                .company(company)
                .email(dto.email())
                .fullName(dto.fullName())
                .role(dto.role())
                .department(dept)
                .invitedBy(invitedBy)
                .token(UUID.randomUUID().toString())
                .status(InvitationStatus.PENDING)
                .expiresAt(LocalDateTime.now().plusDays(7))
                .build();

        return invitationRepository.save(invitation);
    }

    public Page<Invitation> getAll(Company company, Pageable pageable) {
        return invitationRepository.findByCompany(company, pageable);
    }

    @Transactional
    public void revoke(UUID invitationId) {
        invitationRepository.findById(invitationId).ifPresent(inv -> {
            inv.setStatus(InvitationStatus.REVOKED);
            invitationRepository.save(inv);
        });
    }
}
