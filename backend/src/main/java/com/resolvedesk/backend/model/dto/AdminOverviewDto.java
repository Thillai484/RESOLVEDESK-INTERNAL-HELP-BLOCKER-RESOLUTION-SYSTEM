package com.resolvedesk.backend.model.dto;

import java.util.List;
import java.util.Map;

public record AdminOverviewDto(
        Map<String, Object> company,
        String adminName,
        long totalUsers,
        long activeUsers,
        long totalDepartments,
        long totalInvitations,
        long pendingInvitations,
        List<Map<String, Object>> recentActivities
) {}
