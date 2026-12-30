package com.resolvedesk.backend.model.dto;

import java.util.List;
import java.util.Map;

public record DashboardStatsDto(
        long totalRequests,
        long openRequests,
        long inProgressRequests,
        long resolvedRequests,
        long criticalRequests,
        long overdueRequests,
        long totalEmployees,
        long activeEmployees,
        long totalDepartments,
        long slaBreaches,
        long activeBlockers,
        long criticalBlockers,
        List<Map<String, Object>> requestsByStatus,
        List<Map<String, Object>> requestsByPriority,
        List<Map<String, Object>> requestsByDepartment,
        List<Map<String, Object>> requestsOverTime
) {}
