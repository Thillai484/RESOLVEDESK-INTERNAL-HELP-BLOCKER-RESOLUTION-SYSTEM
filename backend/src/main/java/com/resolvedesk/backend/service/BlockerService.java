package com.resolvedesk.backend.service;

import com.resolvedesk.backend.exception.ResourceNotFoundException;
import com.resolvedesk.backend.model.dto.CreateBlockerDto;
import com.resolvedesk.backend.model.entity.*;
import com.resolvedesk.backend.model.enums.BlockerStatus;
import com.resolvedesk.backend.model.enums.NotificationType;
import com.resolvedesk.backend.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class BlockerService {

    private final BlockerImpactRepository blockerRepository;
    private final DepartmentRepository departmentRepository;
    private final ProfileRepository profileRepository;
    private final RequestRepository requestRepository;
    private final NotificationService notificationService;
    private final UserDepartmentRepository userDepartmentRepository;
    private final AttachmentRepository attachmentRepository;

    public BlockerService(BlockerImpactRepository blockerRepository,
                          DepartmentRepository departmentRepository,
                          ProfileRepository profileRepository,
                          RequestRepository requestRepository,
                          NotificationService notificationService,
                          UserDepartmentRepository userDepartmentRepository,
                          AttachmentRepository attachmentRepository) {
        this.blockerRepository = blockerRepository;
        this.departmentRepository = departmentRepository;
        this.profileRepository = profileRepository;
        this.requestRepository = requestRepository;
        this.notificationService = notificationService;
        this.userDepartmentRepository = userDepartmentRepository;
        this.attachmentRepository = attachmentRepository;
    }

    @Transactional
    public BlockerImpact create(Profile reporter, CreateBlockerDto dto) {
        Department dept = departmentRepository.findById(dto.affectedDepartmentId())
                .filter(d -> d.getCompany().getId().equals(reporter.getCompany().getId()))
                .orElseThrow(() -> new ResourceNotFoundException("Department", dto.affectedDepartmentId().toString()));

        Request related = null;
        if (dto.relatedRequestId() != null) {
            related = requestRepository.findById(dto.relatedRequestId())
                    .filter(r -> r.getCompany().getId().equals(reporter.getCompany().getId()))
                    .orElse(null);
        }

        Profile owner = null;
        if (dto.responsibleOwnerId() != null) {
            owner = profileRepository.findById(dto.responsibleOwnerId())
                    .filter(p -> p.getCompany().getId().equals(reporter.getCompany().getId())
                            && Boolean.TRUE.equals(p.getIsActive())
                            && (p.getRole() == com.resolvedesk.backend.model.enums.Role.SUPPORT_AGENT
                                || p.getRole() == com.resolvedesk.backend.model.enums.Role.MANAGER))
                    .orElseThrow(() -> new com.resolvedesk.backend.exception.BadRequestException(
                            "Target must be an active Support Agent or Manager in your company"));
        }

        BlockerImpact blocker = BlockerImpact.builder()
                .company(reporter.getCompany())
                .title(dto.title())
                .description(dto.description())
                .relatedRequest(related)
                .affectedDepartment(dept)
                .affectedEmployeesCount(dto.affectedEmployeesCount() != null
                        ? dto.affectedEmployeesCount() : 0)
                .affectedProject(dto.affectedProject())
                .affectedProcess(dto.affectedProcess())
                .startDate(dto.startDate())
                .durationDays(dto.durationDays())
                .responsibleOwner(owner)
                .priority(dto.priority())
                .status(BlockerStatus.ACTIVE)
                .impactDescription(dto.impactDescription())
                .reportedBy(reporter)
                .build();

        BlockerImpact saved = blockerRepository.save(blocker);

        if (owner != null) {
            notificationService.send(owner, NotificationType.REQUEST_ASSIGNED,
                    "New blocker sent to you: " + saved.getTitle(),
                    "Reported by " + reporter.getFullName(), saved.getId(), "BLOCKER");
        }
        final Profile routedOwner = owner;
        profileRepository.findByCompanyAndRoleAndIsActive(
                reporter.getCompany(), com.resolvedesk.backend.model.enums.Role.ADMIN, true)
                .forEach(admin -> notificationService.send(admin, NotificationType.BLOCKER_ESCALATED,
                        "New blocker reported: " + saved.getTitle(),
                        routedOwner != null
                                ? "Sent to " + routedOwner.getFullName()
                                : "Reported by " + reporter.getFullName(),
                        saved.getId(), "BLOCKER"));

        return saved;
    }

    public Page<BlockerImpact> getAll(Company company, Pageable pageable) {
        return blockerRepository.findByCompany(company, pageable);
    }

    /** Departments a manager is authorized to oversee. Empty = unrestricted company fallback. */
    private java.util.List<UUID> managerDeptIds(Profile manager) {
        return userDepartmentRepository.findByProfile(manager).stream()
                .map(ud -> ud.getDepartment().getId()).toList();
    }

    /**
     * Role-scoped blocker listing (applies identically to blocker media):
     *  - EMPLOYEE: only blockers they reported
     *  - MANAGER: blockers in their managed departments (or company-wide if unassigned)
     *  - SUPPORT_AGENT / ADMIN: company-wide
     */
    public Page<BlockerImpact> getAllFor(Profile viewer, Pageable pageable) {
        if (viewer.getRole() == com.resolvedesk.backend.model.enums.Role.EMPLOYEE) {
            return blockerRepository.findByReportedBy(viewer, pageable);
        }
        if (viewer.getRole() == com.resolvedesk.backend.model.enums.Role.MANAGER) {
            var deptIds = managerDeptIds(viewer);
            if (!deptIds.isEmpty()) {
                return blockerRepository.findByCompanyAndAffectedDepartmentIdIn(viewer.getCompany(), deptIds, pageable);
            }
        }
        return getAll(viewer.getCompany(), pageable);
    }

    public BlockerImpact getById(UUID id) {
        return blockerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Blocker", id.toString()));
    }

    public BlockerImpact getByIdForCompany(UUID id, Company company) {
        return getByIdForCompany(id, company, null);
    }

    public BlockerImpact getByIdForCompany(UUID id, Company company, Profile viewer) {
        BlockerImpact blocker = getById(id);
        if (!blocker.getCompany().getId().equals(company.getId())) {
            throw new com.resolvedesk.backend.exception.ResourceNotFoundException("Blocker", id.toString());
        }
        if (viewer != null) {
            if (viewer.getRole() == com.resolvedesk.backend.model.enums.Role.EMPLOYEE
                    && blocker.getReportedBy() != null
                    && !blocker.getReportedBy().getId().equals(viewer.getId())) {
                throw new com.resolvedesk.backend.exception.ResourceNotFoundException("Blocker", id.toString());
            }
            if (viewer.getRole() == com.resolvedesk.backend.model.enums.Role.MANAGER) {
                var deptIds = managerDeptIds(viewer);
                if (!deptIds.isEmpty()
                        && (blocker.getAffectedDepartment() == null
                            || !deptIds.contains(blocker.getAffectedDepartment().getId()))) {
                    throw new org.springframework.security.access.AccessDeniedException(
                            "This blocker belongs to a department you do not manage");
                }
            }
            if (viewer.getRole() == com.resolvedesk.backend.model.enums.Role.SUPPORT_AGENT
                    && blocker.getRelatedRequest() != null
                    && blocker.getRelatedRequest().getAssignedTo() != null
                    && !blocker.getRelatedRequest().getAssignedTo().getId().equals(viewer.getId())) {
                throw new org.springframework.security.access.AccessDeniedException(
                        "This blocker is linked to a request assigned to another agent");
            }
        }
        return blocker;
    }

    @Transactional
    public BlockerImpact updateStatus(UUID id, BlockerStatus newStatus, Profile actor) {
        return updateStatus(id, newStatus, actor, null);
    }

    @Transactional
    public BlockerImpact updateStatus(UUID id, BlockerStatus newStatus, Profile actor,
                                      java.math.BigDecimal resolutionAmount) {
        if (actor.getRole() == com.resolvedesk.backend.model.enums.Role.ADMIN) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Administrators cannot change blocker status. Only Support Agents and Managers can update status.");
        }
        BlockerImpact blocker = getByIdForCompany(id, actor.getCompany(), actor);
        // Require a Resolution Report PDF before completing a blocker
        if (newStatus == BlockerStatus.RESOLVED
                && !attachmentRepository.existsByBlockerAndPurpose(blocker, "RESOLUTION")) {
            throw new com.resolvedesk.backend.exception.BadRequestException(
                    "Please upload a Resolution Report PDF documenting what was solved before resolving this blocker.");
        }
        if (resolutionAmount != null) {
            if (resolutionAmount.compareTo(java.math.BigDecimal.ZERO) < 0) {
                throw new com.resolvedesk.backend.exception.BadRequestException(
                        "Resolution amount cannot be negative");
            }
            blocker.setResolutionAmount(resolutionAmount);
        }
        blocker.setStatus(newStatus);
        if (newStatus == BlockerStatus.RESOLVED) {
            blocker.setResolvedAt(LocalDateTime.now());
            String amountNote = resolutionAmount != null ? " · Amount: ₹" + resolutionAmount.toPlainString() : "";
            profileRepository.findByCompanyAndRoleAndIsActive(
                    blocker.getCompany(), com.resolvedesk.backend.model.enums.Role.ADMIN, true)
                    .forEach(admin -> notificationService.send(admin, NotificationType.STATUS_CHANGED,
                            "Blocker resolved: " + blocker.getTitle(),
                            "Resolution report uploaded by " + actor.getFullName() + amountNote,
                            blocker.getId(), "BLOCKER"));
        }
        if (newStatus == BlockerStatus.ESCALATED) {
            notificationService.send(blocker.getReportedBy(),
                    NotificationType.BLOCKER_ESCALATED,
                    "Blocker escalated: " + blocker.getTitle(),
                    "Your blocker has been escalated", blocker.getId(), "BLOCKER");
        }
        return blockerRepository.save(blocker);
    }

    public Map<String, Object> getImpactAnalysis(Company company) {
        Map<String, Object> analysis = new HashMap<>();
        analysis.put("activeBlockers",    blockerRepository.countByCompanyAndStatus(company, BlockerStatus.ACTIVE));
        analysis.put("criticalBlockers",  blockerRepository.countByCompanyAndPriorityAndStatus(company,
                com.resolvedesk.backend.model.enums.Priority.CRITICAL, BlockerStatus.ACTIVE));
        analysis.put("escalatedBlockers", blockerRepository.countByCompanyAndStatus(company, BlockerStatus.ESCALATED));
        analysis.put("resolvedBlockers",  blockerRepository.countByCompanyAndStatus(company, BlockerStatus.RESOLVED));
        Long affected = blockerRepository.sumAffectedEmployeesByCompany(company);
        analysis.put("totalAffectedEmployees", affected != null ? affected : 0);
        return analysis;
    }
}
