package com.resolvedesk.backend.service;

import com.resolvedesk.backend.exception.BadRequestException;
import com.resolvedesk.backend.exception.ResourceNotFoundException;
import com.resolvedesk.backend.model.dto.CreateDepartmentDto;
import com.resolvedesk.backend.model.entity.Company;
import com.resolvedesk.backend.model.entity.Department;
import com.resolvedesk.backend.model.entity.Profile;
import com.resolvedesk.backend.repository.DepartmentRepository;
import com.resolvedesk.backend.repository.ProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final ProfileRepository profileRepository;

    public DepartmentService(DepartmentRepository departmentRepository,
                              ProfileRepository profileRepository) {
        this.departmentRepository = departmentRepository;
        this.profileRepository = profileRepository;
    }

    public List<Department> getAllActive(Company company) {
        return departmentRepository.findByCompanyAndIsActive(company, true);
    }

    public List<Department> getAll(Company company) {
        return departmentRepository.findByCompany(company);
    }

    public Department getById(UUID id, Company company) {
        Department dept = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department", id.toString()));
        if (!dept.getCompany().getId().equals(company.getId())) {
            throw new ResourceNotFoundException("Department", id.toString());
        }
        return dept;
    }

    private Profile findManagerInCompany(UUID managerId, Company company) {
        Profile manager = profileRepository.findById(managerId)
                .orElseThrow(() -> new ResourceNotFoundException("Profile", managerId.toString()));
        if (!manager.getCompany().getId().equals(company.getId())) {
            throw new BadRequestException("Manager must belong to your company");
        }
        return manager;
    }

    @Transactional
    public Department create(Company company, CreateDepartmentDto dto) {
        if (departmentRepository.findByCompanyAndName(company, dto.name()).isPresent()) {
            throw new BadRequestException("Department '" + dto.name() + "' already exists");
        }
        Profile manager = null;
        if (dto.managerId() != null) {
            manager = findManagerInCompany(dto.managerId(), company);
        }
        Department dept = Department.builder()
                .company(company)
                .name(dto.name())
                .description(dto.description())
                .manager(manager)
                .isActive(true)
                .build();
        return departmentRepository.save(dept);
    }

    @Transactional
    public Department update(UUID id, Company company, CreateDepartmentDto dto) {
        Department dept = getById(id, company);
        dept.setName(dto.name());
        dept.setDescription(dto.description());
        if (dto.managerId() != null) {
            dept.setManager(findManagerInCompany(dto.managerId(), company));
        }
        return departmentRepository.save(dept);
    }

    @Transactional
    public void deactivate(UUID id, Company company) {
        Department dept = getById(id, company);
        dept.setIsActive(false);
        departmentRepository.save(dept);
    }
}
