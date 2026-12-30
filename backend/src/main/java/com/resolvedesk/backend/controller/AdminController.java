package com.resolvedesk.backend.controller;

import com.resolvedesk.backend.model.dto.*;
import com.resolvedesk.backend.model.entity.*;
import com.resolvedesk.backend.security.CurrentUser;
import com.resolvedesk.backend.service.*;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final InvitationService invitationService;
    private final DepartmentService departmentService;
    private final ProfileService profileService;
    private final AuditLogService auditLogService;

    public AdminController(InvitationService invitationService,
                           DepartmentService departmentService,
                           ProfileService profileService,
                           AuditLogService auditLogService) {
        this.invitationService = invitationService;
        this.departmentService = departmentService;
        this.profileService    = profileService;
        this.auditLogService   = auditLogService;
    }

    // ── Invitations ─────────────────────────────────────────────────────────
    @PostMapping("/invitations")
    public ResponseEntity<Invitation> invite(@Valid @RequestBody InviteEmployeeDto dto) {
        Invitation inv = invitationService.invite(CurrentUser.get().getCompany(), CurrentUser.get(), dto);
        auditLogService.log(CurrentUser.get().getCompany(), CurrentUser.get(),
                "INVITE_CREATED", "INVITATION", inv.getId(),
                "Invited " + dto.email() + " as " + dto.role());
        return ResponseEntity.status(HttpStatus.CREATED).body(inv);
    }

    @GetMapping("/invitations")
    public ResponseEntity<Page<Invitation>> getInvitations(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(invitationService.getAll(
                CurrentUser.get().getCompany(), PageRequest.of(page, size, Sort.by("createdAt").descending())));
    }

    @DeleteMapping("/invitations/{id}")
    public ResponseEntity<Void> revokeInvitation(@PathVariable UUID id) {
        invitationService.revoke(id, CurrentUser.get().getCompany());
        auditLogService.log(CurrentUser.get().getCompany(), CurrentUser.get(),
                "INVITE_REVOKED", "INVITATION", id, null);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/invitations/{id}/resend")
    public ResponseEntity<Invitation> resendInvitation(@PathVariable UUID id) {
        Invitation inv = invitationService.resend(id, CurrentUser.get().getCompany());
        auditLogService.log(CurrentUser.get().getCompany(), CurrentUser.get(),
                "INVITE_RESENT", "INVITATION", id, "Resent invitation to " + inv.getEmail());
        return ResponseEntity.ok(inv);
    }

    // ── Employees ────────────────────────────────────────────────────────────
    @GetMapping("/employees")
    public ResponseEntity<Page<Profile>> getEmployees(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(profileService.getAll(
                CurrentUser.get().getCompany(), search,
                PageRequest.of(page, size, Sort.by("fullName").ascending())));
    }

    @PatchMapping("/employees/{id}")
    public ResponseEntity<Profile> updateEmployee(@PathVariable UUID id,
                                                   @RequestBody UpdateProfileDto dto) {
        Profile p = profileService.update(id, dto, CurrentUser.get().getCompany());
        auditLogService.log(CurrentUser.get().getCompany(), CurrentUser.get(),
                "EMPLOYEE_UPDATED", "PROFILE", id, "Updated " + p.getEmail());
        return ResponseEntity.ok(p);
    }

    @PatchMapping("/employees/{id}/toggle-active")
    public ResponseEntity<Profile> toggleActive(@PathVariable UUID id) {
        Profile p = profileService.toggleActive(id, CurrentUser.get().getCompany());
        auditLogService.log(CurrentUser.get().getCompany(), CurrentUser.get(),
                p.getIsActive() ? "EMPLOYEE_ACTIVATED" : "EMPLOYEE_DEACTIVATED",
                "PROFILE", id, p.getEmail() + " is now " + (p.getIsActive() ? "active" : "inactive"));
        return ResponseEntity.ok(p);
    }

    // ── Departments ──────────────────────────────────────────────────────────
    @PostMapping("/departments")
    public ResponseEntity<Department> createDept(@Valid @RequestBody CreateDepartmentDto dto) {
        Department d = departmentService.create(CurrentUser.get().getCompany(), dto);
        auditLogService.log(CurrentUser.get().getCompany(), CurrentUser.get(),
                "DEPARTMENT_CREATED", "DEPARTMENT", d.getId(), d.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(d);
    }

    @GetMapping("/departments")
    public ResponseEntity<List<Department>> getDepts() {
        return ResponseEntity.ok(departmentService.getAll(CurrentUser.get().getCompany()));
    }

    @PutMapping("/departments/{id}")
    public ResponseEntity<Department> updateDept(@PathVariable UUID id,
                                                  @Valid @RequestBody CreateDepartmentDto dto) {
        Department d = departmentService.update(id, CurrentUser.get().getCompany(), dto);
        auditLogService.log(CurrentUser.get().getCompany(), CurrentUser.get(),
                "DEPARTMENT_UPDATED", "DEPARTMENT", id, d.getName());
        return ResponseEntity.ok(d);
    }

    @DeleteMapping("/departments/{id}")
    public ResponseEntity<Void> deactivateDept(@PathVariable UUID id) {
        departmentService.deactivate(id, CurrentUser.get().getCompany());
        auditLogService.log(CurrentUser.get().getCompany(), CurrentUser.get(),
                "DEPARTMENT_DEACTIVATED", "DEPARTMENT", id, null);
        return ResponseEntity.noContent().build();
    }

    // ── Audit Logs ───────────────────────────────────────────────────────────
    @GetMapping("/audit-logs")
    public ResponseEntity<Page<AuditLog>> getAuditLogs(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(auditLogService.getAll(
                CurrentUser.get().getCompany(), PageRequest.of(page, size)));
    }
}
