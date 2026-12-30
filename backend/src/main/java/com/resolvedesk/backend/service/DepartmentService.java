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

    public Department getById(UUID id) {
        return departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department", id.toString()));
    }

    @Transactional
    public Department create(Company company, CreateDepartmentDto dto) {
        if (departmentRepository.findByCompanyAndName(company, dto.name()).isPresent()) {
            throw new BadRequestException("Department '" + dto.name() + "' already exists");
        }
        Profile manager = null;
        if (dto.managerId() != null) {
            manager = profileRepository.findById(dto.managerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Profile", dto.managerId().toString()));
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
    public Department update(UUID id, CreateDepartmentDto dto) {
        Department dept = getById(id);
        dept.setName(dto.name());
        dept.setDescription(dto.description());
        if (dto.managerId() != null) {
            Profile manager = profileRepository.findById(dto.managerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Profile", dto.managerId().toString()));
            dept.setManager(manager);
        }
        return departmentRepository.save(dept);
    }

    @Transactional
    public void deactivate(UUID id) {
        Department dept = getById(id);
        dept.setIsActive(false);
        departmentRepository.save(dept);
    }
}
