package com.resolvedesk.backend.service;

import com.resolvedesk.backend.exception.BadRequestException;
import com.resolvedesk.backend.model.dto.AdminOverviewDto;
import com.resolvedesk.backend.model.dto.UpdateCompanyDto;
import com.resolvedesk.backend.model.entity.Company;
import com.resolvedesk.backend.model.entity.Invitation;
import com.resolvedesk.backend.model.enums.InvitationStatus;
import com.resolvedesk.backend.repository.AuditLogRepository;
import com.resolvedesk.backend.repository.CompanyRepository;
import com.resolvedesk.backend.repository.DepartmentRepository;
import com.resolvedesk.backend.repository.InvitationRepository;
import com.resolvedesk.backend.repository.ProfileRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class CompanyService {

    private final CompanyRepository companyRepository;
    private final ProfileRepository profileRepository;
    private final DepartmentRepository departmentRepository;
    private final InvitationRepository invitationRepository;
    private final AuditLogRepository auditLogRepository;

    public CompanyService(CompanyRepository companyRepository,
                          ProfileRepository profileRepository,
                          DepartmentRepository departmentRepository,
                          InvitationRepository invitationRepository,
                          AuditLogRepository auditLogRepository) {
        this.companyRepository = companyRepository;
        this.profileRepository = profileRepository;
        this.departmentRepository = departmentRepository;
        this.invitationRepository = invitationRepository;
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional(readOnly = true)
    public Company getCompany(Company company) {
        return companyRepository.findById(company.getId()).orElse(company);
    }

    /** Admin-editable company profile. Ownership fields (id, isActive) are not editable. */
    @Transactional
    public Company updateCompany(Company company, UpdateCompanyDto dto) {
        if (dto.name() != null && !dto.name().isBlank()) {
            String name = dto.name().trim();
            if (!name.equalsIgnoreCase(company.getName())) {
                companyRepository.findByNameIgnoreCase(name).ifPresent(other -> {
                    if (!other.getId().equals(company.getId())) {
                        throw new BadRequestException("A company with this name already exists");
                    }
                });
            }
            company.setName(name);
        }
        if (dto.contactEmail() != null) company.setContactEmail(dto.contactEmail().trim());
        if (dto.phone()        != null) company.setPhone(dto.phone().trim());
        if (dto.address()      != null) company.setAddress(dto.address().trim());
        if (dto.timezone()     != null && !dto.timezone().isBlank()) company.setTimezone(dto.timezone().trim());
        if (dto.dateFormat()   != null && !dto.dateFormat().isBlank()) company.setDateFormat(dto.dateFormat().trim());
        if (dto.logoUrl()      != null) company.setLogoUrl(dto.logoUrl().trim());
        if (dto.domain()       != null) company.setDomain(dto.domain().trim());
        return companyRepository.save(company);
    }

    /** Company administration overview for the admin dashboard. */
    @Transactional(readOnly = true)
    public AdminOverviewDto getOverview(Company company, String adminName) {
        Map<String, Object> co = new HashMap<>();
        co.put("id", company.getId());
        co.put("name", company.getName());
        co.put("domain", company.getDomain());
        co.put("logoUrl", company.getLogoUrl());
        co.put("contactEmail", company.getContactEmail());
        co.put("phone", company.getPhone());
        co.put("address", company.getAddress());
        co.put("timezone", company.getTimezone());
        co.put("dateFormat", company.getDateFormat());

        long pending = invitationRepository
                .countByCompanyAndStatus(company, InvitationStatus.PENDING)
                + invitationRepository.countByCompanyAndStatus(company, InvitationStatus.SENT)
                + invitationRepository.countByCompanyAndStatus(company, InvitationStatus.FAILED);

        List<Map<String, Object>> activities = auditLogRepository
                .findByCompanyOrderByCreatedAtDesc(company,
                        PageRequest.of(0, 8, Sort.by("createdAt").descending()))
                .getContent().stream().map(a -> {
                    Map<String, Object> m = new HashMap<>();
                    m.put("action", a.getAction());
                    m.put("entityType", a.getEntityType());
                    m.put("details", a.getDetails());
                    m.put("performedBy", a.getPerformedBy() != null ? a.getPerformedBy().getFullName() : "System");
                    m.put("createdAt", a.getCreatedAt());
                    return m;
                }).toList();

        return new AdminOverviewDto(
                co,
                adminName,
                profileRepository.countByCompany(company),
                profileRepository.countByCompanyAndIsActive(company, true),
                departmentRepository.countByCompanyAndIsActive(company, true),
                invitationRepository.countByCompany(company),
                pending,
                activities);
    }
}
