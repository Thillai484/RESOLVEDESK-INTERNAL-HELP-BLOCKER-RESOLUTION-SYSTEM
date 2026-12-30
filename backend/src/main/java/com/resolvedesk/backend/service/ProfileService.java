package com.resolvedesk.backend.service;

import com.resolvedesk.backend.exception.ResourceNotFoundException;
import com.resolvedesk.backend.model.dto.UpdateProfileDto;
import com.resolvedesk.backend.model.entity.Company;
import com.resolvedesk.backend.model.entity.Department;
import com.resolvedesk.backend.model.entity.Profile;
import com.resolvedesk.backend.repository.DepartmentRepository;
import com.resolvedesk.backend.repository.ProfileRepository;
import com.resolvedesk.backend.repository.UserDepartmentRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class ProfileService {

    private final ProfileRepository profileRepository;
    private final DepartmentRepository departmentRepository;

    public ProfileService(ProfileRepository profileRepository,
                          DepartmentRepository departmentRepository) {
        this.profileRepository = profileRepository;
        this.departmentRepository = departmentRepository;
    }

    public Page<Profile> getAll(Company company, String search, Pageable pageable) {
        if (search != null && !search.isBlank()) {
            return profileRepository.searchByCompany(company, search, pageable);
        }
        return profileRepository.findByCompany(company, pageable);
    }

    public Profile getById(UUID id) {
        return profileRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Profile", id.toString()));
    }

    @Transactional
    public Profile update(UUID id, UpdateProfileDto dto, Company actorCompany) {
        Profile profile = getById(id);
        if (!profile.getCompany().getId().equals(actorCompany.getId())) {
            throw new com.resolvedesk.backend.exception.ResourceNotFoundException("Profile", id.toString());
        }
        if (dto.fullName()    != null) profile.setFullName(dto.fullName());
        if (dto.phoneNumber() != null) profile.setPhoneNumber(dto.phoneNumber());
        if (dto.employeeId()  != null) profile.setEmployeeId(dto.employeeId());
        if (dto.role()        != null) profile.setRole(dto.role());
        if (dto.isActive()    != null) profile.setIsActive(dto.isActive());
        return profileRepository.save(profile);
    }

    @Transactional
    public Profile toggleActive(UUID id, Company actorCompany) {
        Profile profile = getById(id);
        if (!profile.getCompany().getId().equals(actorCompany.getId())) {
            throw new com.resolvedesk.backend.exception.ResourceNotFoundException("Profile", id.toString());
        }
        profile.setIsActive(!profile.getIsActive());
        return profileRepository.save(profile);
    }
}
