package com.resolvedesk.backend.controller;

import com.resolvedesk.backend.model.dto.DashboardStatsDto;
import com.resolvedesk.backend.model.enums.Role;
import com.resolvedesk.backend.security.CurrentUser;
import com.resolvedesk.backend.service.DashboardService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/stats")
    public ResponseEntity<DashboardStatsDto> stats() {
        var profile = CurrentUser.get();
        DashboardStatsDto stats = switch (profile.getRole()) {
            case ADMIN          -> dashboardService.getAdminStats(profile.getCompany());
            case MANAGER        -> dashboardService.getManagerStats(profile.getCompany());
            case SUPPORT_AGENT  -> dashboardService.getAgentStats(profile);
            case EMPLOYEE       -> dashboardService.getEmployeeStats(profile);
        };
        return ResponseEntity.ok(stats);
    }
}
