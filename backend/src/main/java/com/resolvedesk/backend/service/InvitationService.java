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
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class InvitationService {

    private final InvitationRepository invitationRepository;
    private final DepartmentRepository departmentRepository;
    private final ProfileRepository profileRepository;
    private final NotificationService notificationService;
    private final EmailService emailService;
    private final TransactionTemplate transactionTemplate;

    public InvitationService(InvitationRepository invitationRepository,
                              DepartmentRepository departmentRepository,
                              ProfileRepository profileRepository,
                              NotificationService notificationService,
                              EmailService emailService,
                              TransactionTemplate transactionTemplate) {
        this.invitationRepository = invitationRepository;
        this.departmentRepository = departmentRepository;
        this.profileRepository = profileRepository;
        this.notificationService = notificationService;
        this.emailService = emailService;
        this.transactionTemplate = transactionTemplate;
    }

    public Invitation invite(Company company, Profile invitedBy, InviteEmployeeDto dto) {
        // Save the invitation in a short transaction so no DB connection is held during email I/O.
        Invitation saved = transactionTemplate.execute(status -> {
            // Administrators are created only via company registration — never by invitation.
            if (dto.role() == com.resolvedesk.backend.model.enums.Role.ADMIN) {
                throw new BadRequestException("Administrator accounts cannot be created via invitation");
            }
            String normalizedEmail = dto.email().trim().toLowerCase();
            // A live (PENDING/SENT, non-expired) invitation blocks duplicates;
            // FAILED / EXPIRED / REVOKED / ACCEPTED invitations may be re-issued.
            invitationRepository.findFirstByEmailIgnoreCaseAndCompanyOrderByCreatedAtDesc(normalizedEmail, company)
                    .ifPresent(existing -> {
                        boolean live = (existing.getStatus() == InvitationStatus.PENDING
                                || existing.getStatus() == InvitationStatus.SENT)
                                && existing.getExpiresAt().isAfter(LocalDateTime.now());
                        if (live) {
                            throw new BadRequestException(
                                    "A pending invitation already exists for " + normalizedEmail);
                        }
                    });

            // An existing active profile in this company cannot be re-invited.
            profileRepository.findByEmailIgnoreCase(normalizedEmail)
                    .filter(p -> p.getCompany() != null
                            && p.getCompany().getId().equals(company.getId())
                            && Boolean.TRUE.equals(p.getIsActive()))
                    .ifPresent(p -> {
                        throw new BadRequestException(
                                normalizedEmail + " already has an active account in your company");
                    });

            Department dept = null;
            if (dto.departmentId() != null) {
                dept = departmentRepository.findById(dto.departmentId())
                        .filter(d -> d.getCompany().getId().equals(company.getId()))
                        .orElseThrow(() -> new BadRequestException("Department not found in your company"));
            }

            Invitation invitation = Invitation.builder()
                    .company(company)
                    .email(normalizedEmail)
                    .fullName(dto.fullName())
                    .phoneNumber(dto.phoneNumber())
                    .role(dto.role())
                    .department(dept)
                    .invitedBy(invitedBy)
                    .token(UUID.randomUUID().toString())
                    .status(InvitationStatus.PENDING)
                    .expiresAt(LocalDateTime.now().plusDays(7))
                    .build();

            return invitationRepository.save(invitation);
        });

        return deliverInvitation(saved, company.getName());
    }

    /** Re-issue a fresh token and resend the invitation email. */
    public Invitation resend(UUID invitationId, Company company) {
        Invitation saved = transactionTemplate.execute(status -> {
            Invitation inv = invitationRepository.findById(invitationId)
                    .orElseThrow(() -> new com.resolvedesk.backend.exception.ResourceNotFoundException(
                            "Invitation", invitationId.toString()));
            if (!inv.getCompany().getId().equals(company.getId())) {
                throw new com.resolvedesk.backend.exception.ResourceNotFoundException(
                        "Invitation", invitationId.toString());
            }
            if (inv.getStatus() == InvitationStatus.ACCEPTED) {
                throw new BadRequestException("Invitation has already been accepted");
            }
            if (inv.getStatus() == InvitationStatus.REVOKED) {
                throw new BadRequestException("Invitation was revoked — create a new invitation instead");
            }

            inv.setToken(UUID.randomUUID().toString());
            inv.setStatus(InvitationStatus.PENDING);
            inv.setExpiresAt(LocalDateTime.now().plusDays(7));
            inv.setAcceptedAt(null);
            return invitationRepository.save(inv);
        });

        return deliverInvitation(saved, company.getName());
    }

    /** Sends the invitation email OUTSIDE any DB transaction; SENT on delivery, FAILED honestly on failure. */
    private Invitation deliverInvitation(Invitation invitation, String companyName) {
        InvitationStatus newStatus;
        try {
            emailService.sendInvitation(
                    invitation.getEmail(), invitation.getFullName(), invitation.getToken(),
                    companyName, invitation.getRole().name(), invitation.getExpiresAt());
            newStatus = InvitationStatus.SENT;
        } catch (Exception e) {
            newStatus = InvitationStatus.FAILED;
        }
        final InvitationStatus finalStatus = newStatus;
        return transactionTemplate.execute(status -> {
            Invitation managed = invitationRepository.findById(invitation.getId()).orElse(invitation);
            managed.setStatus(finalStatus);
            return invitationRepository.save(managed);
        });
    }

    public Page<Invitation> getAll(Company company, Pageable pageable) {
        return invitationRepository.findByCompany(company, pageable);
    }

    @Transactional
    public void revoke(UUID invitationId, Company company) {
        invitationRepository.findById(invitationId).ifPresent(inv -> {
            if (inv.getCompany().getId().equals(company.getId())) {
                inv.setStatus(InvitationStatus.REVOKED);
                invitationRepository.save(inv);
            }
        });
    }
}
