package com.resolvedesk.backend.service;

import com.resolvedesk.backend.model.dto.DashboardStatsDto;
import com.resolvedesk.backend.model.entity.Company;
import com.resolvedesk.backend.model.entity.Profile;
import com.resolvedesk.backend.model.enums.BlockerStatus;
import com.resolvedesk.backend.model.enums.Priority;
import com.resolvedesk.backend.model.enums.RequestStatus;
import com.resolvedesk.backend.repository.*;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class DashboardService {

    private final RequestRepository requestRepository;
    private final ProfileRepository profileRepository;
    private final DepartmentRepository departmentRepository;
    private final BlockerImpactRepository blockerRepository;
    private final UserDepartmentRepository userDepartmentRepository;

    public DashboardService(RequestRepository requestRepository,
                             ProfileRepository profileRepository,
                             DepartmentRepository departmentRepository,
                             BlockerImpactRepository blockerRepository,
                             UserDepartmentRepository userDepartmentRepository) {
        this.requestRepository = requestRepository;
        this.profileRepository = profileRepository;
        this.departmentRepository = departmentRepository;
        this.blockerRepository = blockerRepository;
        this.userDepartmentRepository = userDepartmentRepository;
    }

    public DashboardStatsDto getAdminStats(Company company) {
        return build(company, null, "ADMIN");
    }

    public DashboardStatsDto getManagerStats(Profile manager) {
        Company company = manager.getCompany();
        List<UUID> deptIds = userDepartmentRepository.findByProfile(manager).stream()
                .map(ud -> ud.getDepartment().getId()).toList();
        // Managers with assigned departments see dept-scoped stats;
        // unassigned managers fall back to company-wide stats.
        if (deptIds.isEmpty()) {
            return build(company, null, "MANAGER");
        }
        return buildForDepts(company, deptIds);
    }

    private DashboardStatsDto buildForDepts(Company company, List<UUID> deptIds) {
        long total      = requestRepository.countByDepts(company, deptIds);
        long open       = requestRepository.countByDeptsAndStatus(company, deptIds, RequestStatus.NEW);
        long inProgress = requestRepository.countByDeptsAndStatus(company, deptIds, RequestStatus.IN_PROGRESS);
        long resolved   = requestRepository.countByDeptsAndStatus(company, deptIds, RequestStatus.RESOLVED)
                        + requestRepository.countByDeptsAndStatus(company, deptIds, RequestStatus.CLOSED);
        long critical   = requestRepository.countActiveCriticalByDepts(company, deptIds, Priority.CRITICAL);
        long overdue    = requestRepository.findOverdueByCompany(company, LocalDateTime.now()).stream()
                .filter(r -> r.getDepartment() != null && deptIds.contains(r.getDepartment().getId()))
                .count();
        long totalEmp   = profileRepository.countByCompany(company);
        long activeEmp  = profileRepository.countByCompanyAndIsActive(company, true);
        long depts      = departmentRepository.countByCompanyAndIsActive(company, true);
        long blockers   = blockerRepository.countByCompanyAndStatus(company, BlockerStatus.ACTIVE);
        long critBlockers = blockerRepository.countByCompanyAndPriorityAndStatus(company, Priority.CRITICAL, BlockerStatus.ACTIVE);

        List<Map<String, Object>> byStatus = toMapList(
                requestRepository.countGroupedByStatusForDepts(company, deptIds));
        List<Map<String, Object>> byPriority = toMapList(
                requestRepository.countGroupedByPriorityForDepts(company, deptIds));
        List<Map<String, Object>> byDept = toMapList(
                requestRepository.countGroupedByDepartmentForDepts(company, deptIds));
        List<Map<String, Object>> overTime = toMapList(
                requestRepository.countDailyForDepts(company, deptIds, LocalDateTime.now().minusDays(30)));

        return new DashboardStatsDto(total, open, inProgress, resolved, critical, overdue,
                totalEmp, activeEmp, depts, overdue, blockers, critBlockers,
                byStatus, byPriority, byDept, overTime);
    }

    public DashboardStatsDto getAgentStats(Profile agent) {
        Company company = agent.getCompany();
        long assigned   = requestRepository.countByAssignedTo(agent);
        long inProgress = requestRepository.countByAssignedToAndStatus(agent, RequestStatus.IN_PROGRESS);
        long resolved   = requestRepository.countByAssignedToAndStatus(agent, RequestStatus.RESOLVED)
                        + requestRepository.countByAssignedToAndStatus(agent, RequestStatus.CLOSED);
        long waiting    = requestRepository.countByAssignedToAndStatus(agent, RequestStatus.WAITING_FOR_EMPLOYEE);
        long overdue    = requestRepository.findOverdueByAgent(agent, LocalDateTime.now()).size();
        long newAssign  = requestRepository.countByAssignedToAndStatus(agent, RequestStatus.ASSIGNED);

        return new DashboardStatsDto(assigned, newAssign, inProgress, resolved, 0,
                overdue, 0, 0, 0, overdue, 0, 0,
                Collections.emptyList(), Collections.emptyList(), Collections.emptyList(), Collections.emptyList());
    }

    public DashboardStatsDto getEmployeeStats(Profile employee) {
        long total      = requestRepository.countByCreatedBy(employee);
        long open       = requestRepository.countByCreatedByAndStatus(employee, RequestStatus.NEW);
        long inProgress = requestRepository.countByCreatedByAndStatus(employee, RequestStatus.IN_PROGRESS);
        long resolved   = requestRepository.countByCreatedByAndStatus(employee, RequestStatus.RESOLVED)
                        + requestRepository.countByCreatedByAndStatus(employee, RequestStatus.CLOSED);
        long critical   = 0; // employees see their own requests

        return new DashboardStatsDto(total, open, inProgress, resolved, critical,
                0, 0, 0, 0, 0, 0, 0,
                Collections.emptyList(), Collections.emptyList(), Collections.emptyList(), Collections.emptyList());
    }

    private DashboardStatsDto build(Company company, Profile profile, String role) {
        long total      = requestRepository.countByCompany(company);
        long open       = requestRepository.countByCompanyAndStatus(company, RequestStatus.NEW);
        long inProgress = requestRepository.countByCompanyAndStatus(company, RequestStatus.IN_PROGRESS);
        long resolved   = requestRepository.countByCompanyAndStatus(company, RequestStatus.RESOLVED)
                        + requestRepository.countByCompanyAndStatus(company, RequestStatus.CLOSED);
        long critical   = requestRepository.countActiveCriticalByCompany(company);
        long overdue    = requestRepository.findOverdueByCompany(company, LocalDateTime.now()).size();
        long totalEmp   = profileRepository.countByCompany(company);
        long activeEmp  = profileRepository.countByCompanyAndIsActive(company, true);
        long depts      = departmentRepository.countByCompanyAndIsActive(company, true);
        long blockers   = blockerRepository.countByCompanyAndStatus(company, BlockerStatus.ACTIVE);
        long critBlockers = blockerRepository.countByCompanyAndPriorityAndStatus(company, Priority.CRITICAL, BlockerStatus.ACTIVE);

        List<Map<String, Object>> byStatus = toMapList(
                requestRepository.countGroupedByStatusForCompany(company));
        List<Map<String, Object>> byPriority = toMapList(
                requestRepository.countGroupedByPriorityForCompany(company));
        List<Map<String, Object>> byDept = toMapList(
                requestRepository.countGroupedByDepartmentForCompany(company));
        List<Map<String, Object>> overTime = toMapList(
                requestRepository.countDailyByCompany(company, LocalDateTime.now().minusDays(30)));

        return new DashboardStatsDto(total, open, inProgress, resolved, critical, overdue,
                totalEmp, activeEmp, depts, overdue, blockers, critBlockers,
                byStatus, byPriority, byDept, overTime);
    }

    private List<Map<String, Object>> toMapList(List<Object[]> raw) {
        List<Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : raw) {
            Map<String, Object> m = new HashMap<>();
            m.put("name",  String.valueOf(row[0]));
            m.put("value", row[1]);
            result.add(m);
        }
        return result;
    }
}
