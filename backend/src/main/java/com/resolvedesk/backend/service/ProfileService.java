package com.resolvedesk.backend.service;

import com.resolvedesk.backend.exception.BadRequestException;
import com.resolvedesk.backend.exception.ResourceNotFoundException;
import com.resolvedesk.backend.model.dto.UpdateProfileDto;
import com.resolvedesk.backend.model.entity.Company;
import com.resolvedesk.backend.model.entity.Department;
import com.resolvedesk.backend.model.entity.Profile;
import com.resolvedesk.backend.model.entity.UserDepartment;
import com.resolvedesk.backend.model.enums.Role;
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
    private final UserDepartmentRepository userDepartmentRepository;

    public ProfileService(ProfileRepository profileRepository,
                          DepartmentRepository departmentRepository,
                          UserDepartmentRepository userDepartmentRepository) {
        this.profileRepository = profileRepository;
        this.departmentRepository = departmentRepository;
        this.userDepartmentRepository = userDepartmentRepository;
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
    public Profile update(UUID id, UpdateProfileDto dto, Profile actor) {
        Company actorCompany = actor.getCompany();
        Profile profile = getById(id);
        if (!profile.getCompany().getId().equals(actorCompany.getId())) {
            throw new ResourceNotFoundException("Profile", id.toString());
        }
        // Admin role can never be assigned through employee management —
        // admins are created only via company registration.
        if (dto.role() == Role.ADMIN) {
            throw new BadRequestException("Administrator role cannot be assigned here");
        }
        // The admin cannot demote or deactivate themselves.
        boolean self = profile.getId().equals(actor.getId());
        if (self && ((dto.role() != null && dto.role() != Role.ADMIN)
                || Boolean.FALSE.equals(dto.isActive()))) {
            throw new BadRequestException("You cannot change your own role or deactivate your account");
        }
        if (dto.fullName()    != null) profile.setFullName(dto.fullName());
        if (dto.phoneNumber() != null) profile.setPhoneNumber(dto.phoneNumber());
        if (dto.employeeId()  != null) profile.setEmployeeId(dto.employeeId());
        if (dto.avatarUrl()   != null) profile.setAvatarUrl(dto.avatarUrl());
        if (dto.role()        != null) profile.setRole(dto.role());
        if (dto.isActive()    != null) profile.setIsActive(dto.isActive());
        if (dto.departmentId() != null) {
            Department dept = departmentRepository.findById(dto.departmentId())
                    .filter(d -> d.getCompany().getId().equals(actorCompany.getId()))
                    .orElseThrow(() -> new ResourceNotFoundException("Department", dto.departmentId().toString()));
            userDepartmentRepository.deleteByProfile(profile);
            userDepartmentRepository.save(UserDepartment.builder()
                    .profile(profile).department(dept).isPrimary(true).build());
        }
        return profileRepository.save(profile);
    }

    @Transactional
    public Profile toggleActive(UUID id, Profile actor) {
        Profile profile = getById(id);
        if (!profile.getCompany().getId().equals(actor.getCompany().getId())) {
            throw new ResourceNotFoundException("Profile", id.toString());
        }
        if (profile.getId().equals(actor.getId())) {
            throw new BadRequestException("You cannot deactivate your own account");
        }
        profile.setIsActive(!profile.getIsActive());
        return profileRepository.save(profile);
    }
}
