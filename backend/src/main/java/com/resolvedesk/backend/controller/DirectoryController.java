package com.resolvedesk.backend.controller;

import com.resolvedesk.backend.model.entity.Department;
import com.resolvedesk.backend.model.entity.Profile;
import com.resolvedesk.backend.model.entity.UserDepartment;
import com.resolvedesk.backend.model.enums.Role;
import com.resolvedesk.backend.repository.DepartmentRepository;
import com.resolvedesk.backend.repository.ProfileRepository;
import com.resolvedesk.backend.repository.UserDepartmentRepository;
import com.resolvedesk.backend.security.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Lightweight directory endpoints available to any authenticated user.
 * Used e.g. to populate the "assign to" agent picker without admin rights.
 */
@RestController
@RequestMapping("/directory")
public class DirectoryController {

    private final ProfileRepository profileRepository;
    private final UserDepartmentRepository userDepartmentRepository;
    private final DepartmentRepository departmentRepository;

    public DirectoryController(ProfileRepository profileRepository,
                               UserDepartmentRepository userDepartmentRepository,
                               DepartmentRepository departmentRepository) {
        this.profileRepository = profileRepository;
        this.userDepartmentRepository = userDepartmentRepository;
        this.departmentRepository = departmentRepository;
    }

    /** Active support agents in the caller's company (id + name + email only). */
    @GetMapping("/agents")
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN','MANAGER','SUPPORT_AGENT')")
    public ResponseEntity<List<Map<String, Object>>> agents() {
        List<Profile> agents = profileRepository.findByCompanyAndRoleAndIsActive(
                CurrentUser.get().getCompany(), Role.SUPPORT_AGENT, true);
        List<Map<String, Object>> result = agents.stream().map(p -> Map.<String, Object>of(
                "id", p.getId(),
                "fullName", p.getFullName(),
                "email", p.getEmail()
        )).toList();
        return ResponseEntity.ok(result);
    }

    /**
     * Active Support Agents and Managers in the caller's company.
     * Available to employees when choosing who to send a request or blocker to.
     */
    @GetMapping("/resolvers")
    @org.springframework.security.access.prepost.PreAuthorize("hasAnyRole('ADMIN','MANAGER','SUPPORT_AGENT','EMPLOYEE')")
    public ResponseEntity<List<Map<String, Object>>> resolvers() {
        Profile me = CurrentUser.get();
        List<Profile> users = profileRepository.findByCompanyAndRoleInAndIsActive(
                me.getCompany(),
                java.util.List.of(Role.SUPPORT_AGENT, Role.MANAGER),
                true);
        List<Map<String, Object>> result = users.stream()
                .sorted(java.util.Comparator.comparing(Profile::getFullName,
                        java.util.Comparator.nullsLast(String::compareTo)))
                .map(p -> {
                    Map<String, Object> m = new java.util.HashMap<>();
                    m.put("id", p.getId());
                    m.put("fullName", p.getFullName());
                    m.put("email", p.getEmail());
                    m.put("role", p.getRole().name());
                    return m;
                }).toList();
        return ResponseEntity.ok(result);
    }

    /**
     * Users eligible for request assignment: active managers and support
     * agents in the caller's company (admins assign, they are not assignees).
     */
    @GetMapping("/assignable")
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<Map<String, Object>>> assignable() {
        Profile me = CurrentUser.get();
        List<Profile> users = profileRepository.findByCompanyAndRoleInAndIsActive(
                me.getCompany(),
                java.util.List.of(Role.MANAGER, Role.SUPPORT_AGENT),
                true);
        List<Map<String, Object>> result = users.stream()
                .sorted(java.util.Comparator.comparing(Profile::getFullName,
                        java.util.Comparator.nullsLast(String::compareTo)))
                .map(p -> {
                    Map<String, Object> m = new java.util.HashMap<String, Object>();
                    m.put("id", p.getId());
                    m.put("fullName", p.getFullName());
                    m.put("email", p.getEmail());
                    m.put("role", p.getRole().name());
                    return m;
                }).toList();
        return ResponseEntity.ok(result);
    }

    /** Departments the caller belongs to (managers use this for scoping). */
    @GetMapping("/my-departments")
    public ResponseEntity<List<Map<String, Object>>> myDepartments() {
        Profile me = CurrentUser.get();
        List<Map<String, Object>> result = userDepartmentRepository.findByProfile(me).stream()
                .map(UserDepartment::getDepartment)
                .filter(d -> Boolean.TRUE.equals(d.getIsActive()))
                .map(d -> Map.<String, Object>of(
                        "id", d.getId(),
                        "name", d.getName(),
                        "description", d.getDescription() != null ? d.getDescription() : ""))
                .toList();
        return ResponseEntity.ok(result);
    }

    /**
     * Members of a department. Managers may only query departments they belong to;
     * admins may query any department in their company.
     */
    @GetMapping("/department-members")
    public ResponseEntity<List<Map<String, Object>>> departmentMembers(
            @RequestParam UUID departmentId) {
        Profile me = CurrentUser.get();
        Department dept = departmentRepository.findById(departmentId)
                .filter(d -> d.getCompany().getId().equals(me.getCompany().getId()))
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Department not found"));

        if (me.getRole() == Role.MANAGER) {
            boolean member = userDepartmentRepository.findByProfile(me).stream()
                    .anyMatch(ud -> ud.getDepartment().getId().equals(dept.getId()));
            if (!member) {
                throw new AccessDeniedException("You can only view members of your own departments");
            }
        } else if (me.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Not permitted");
        }

        List<Map<String, Object>> result = userDepartmentRepository
                .findByDepartment(dept).stream()
                .map(ud -> ud.getProfile())
                .filter(p -> Boolean.TRUE.equals(p.getIsActive()))
                .map(p -> {
                    Map<String, Object> m = new java.util.HashMap<String, Object>();
                    m.put("id", p.getId());
                    m.put("fullName", p.getFullName());
                    m.put("email", p.getEmail());
                    m.put("role", p.getRole().name());
                    m.put("phoneNumber", p.getPhoneNumber());
                    m.put("employeeId", p.getEmployeeId());
                    m.put("avatarUrl", p.getAvatarUrl());
                    return m;
                }).toList();
        return ResponseEntity.ok(result);
    }
}
