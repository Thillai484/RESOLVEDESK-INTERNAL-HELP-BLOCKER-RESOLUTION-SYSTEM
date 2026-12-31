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

    public BlockerService(BlockerImpactRepository blockerRepository,
                          DepartmentRepository departmentRepository,
                          ProfileRepository profileRepository,
                          RequestRepository requestRepository,
                          NotificationService notificationService) {
        this.blockerRepository = blockerRepository;
        this.departmentRepository = departmentRepository;
        this.profileRepository = profileRepository;
        this.requestRepository = requestRepository;
        this.notificationService = notificationService;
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
                    .filter(p -> p.getCompany().getId().equals(reporter.getCompany().getId()))
                    .orElse(null);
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

        return blockerRepository.save(blocker);
    }

    public Page<BlockerImpact> getAll(Company company, Pageable pageable) {
        return blockerRepository.findByCompany(company, pageable);
    }

    /** Employees see only blockers they reported; other roles see company-wide. */
    public Page<BlockerImpact> getAllFor(Profile viewer, Pageable pageable) {
        if (viewer.getRole() == com.resolvedesk.backend.model.enums.Role.EMPLOYEE) {
            return blockerRepository.findByReportedBy(viewer, pageable);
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
        if (viewer != null && viewer.getRole() == com.resolvedesk.backend.model.enums.Role.EMPLOYEE
                && blocker.getReportedBy() != null
                && !blocker.getReportedBy().getId().equals(viewer.getId())) {
            throw new com.resolvedesk.backend.exception.ResourceNotFoundException("Blocker", id.toString());
        }
        return blocker;
    }

    @Transactional
    public BlockerImpact updateStatus(UUID id, BlockerStatus newStatus, Profile actor) {
        BlockerImpact blocker = getByIdForCompany(id, actor.getCompany(), actor);
        blocker.setStatus(newStatus);
        if (newStatus == BlockerStatus.RESOLVED) {
            blocker.setResolvedAt(LocalDateTime.now());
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
