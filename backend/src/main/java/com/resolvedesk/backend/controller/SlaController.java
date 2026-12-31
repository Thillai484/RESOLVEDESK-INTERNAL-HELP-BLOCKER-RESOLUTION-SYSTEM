package com.resolvedesk.backend.controller;

import com.resolvedesk.backend.model.entity.Request;
import com.resolvedesk.backend.model.entity.SlaPolicy;
import com.resolvedesk.backend.model.enums.Priority;
import com.resolvedesk.backend.security.CurrentUser;
import com.resolvedesk.backend.service.RequestService;
import com.resolvedesk.backend.service.SlaService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/sla")
public class SlaController {

    private final SlaService    slaService;
    private final RequestService requestService;

    public SlaController(SlaService slaService, RequestService requestService) {
        this.slaService     = slaService;
        this.requestService = requestService;
    }

    /** Get SLA details for a specific request. */
    @GetMapping("/requests/{id}")
    public ResponseEntity<Map<String, Object>> getRequestSla(@PathVariable UUID id) {
        Request request = requestService.getByIdFor(id, CurrentUser.get());
        return ResponseEntity.ok(slaService.getSlaDetails(request));
    }

    /** Get all active SLA policies for the current user's company. */
    @GetMapping("/policies")
    public ResponseEntity<List<SlaPolicy>> getPolicies() {
        return ResponseEntity.ok(slaService.getPolicies(CurrentUser.get().getCompany()));
    }

    /** Create or update an SLA policy (admin only). */
    @PutMapping("/policies")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<SlaPolicy> upsertPolicy(@RequestBody Map<String, Object> body) {
        Priority priority;
        try {
            priority = Priority.valueOf(String.valueOf(body.get("priority")));
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new com.resolvedesk.backend.exception.BadRequestException("Invalid priority value");
        }
        int responseHours   = parsePositiveInt(body.get("responseTimeHours"), "responseTimeHours");
        int resolutionHours = parsePositiveInt(body.get("resolutionTimeHours"), "resolutionTimeHours");
        boolean workingHours = body.containsKey("workingHoursOnly")
                               && Boolean.TRUE.equals(body.get("workingHoursOnly"));

        SlaPolicy saved = slaService.upsertPolicy(
                CurrentUser.get().getCompany(),
                priority, responseHours, resolutionHours, workingHours);
        return ResponseEntity.ok(saved);
    }

    private int parsePositiveInt(Object val, String field) {
        if (val == null) {
            throw new com.resolvedesk.backend.exception.BadRequestException(field + " is required");
        }
        try {
            int n = Integer.parseInt(val.toString());
            if (n < 1) {
                throw new com.resolvedesk.backend.exception.BadRequestException(field + " must be at least 1");
            }
            return n;
        } catch (NumberFormatException e) {
            throw new com.resolvedesk.backend.exception.BadRequestException(field + " must be a valid integer");
        }
    }
}
