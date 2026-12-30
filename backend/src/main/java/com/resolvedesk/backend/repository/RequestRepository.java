package com.resolvedesk.backend.repository;

import com.resolvedesk.backend.model.entity.Company;
import com.resolvedesk.backend.model.entity.Department;
import com.resolvedesk.backend.model.entity.Profile;
import com.resolvedesk.backend.model.entity.Request;
import com.resolvedesk.backend.model.enums.Priority;
import com.resolvedesk.backend.model.enums.RequestStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RequestRepository extends JpaRepository<Request, UUID> {

    Optional<Request> findByRequestNumber(String requestNumber);

    Page<Request> findByCompany(Company company, Pageable pageable);
    Page<Request> findByCreatedBy(Profile profile, Pageable pageable);
    Page<Request> findByAssignedTo(Profile agent, Pageable pageable);
    Page<Request> findByDepartment(Department department, Pageable pageable);

    long countByCompanyAndStatus(Company company, RequestStatus status);
    long countByCreatedByAndStatus(Profile profile, RequestStatus status);
    long countByAssignedToAndStatus(Profile agent, RequestStatus status);
    long countByDepartmentAndStatus(Department dept, RequestStatus status);
    long countByCompany(Company company);
    long countByCreatedBy(Profile profile);
    long countByAssignedTo(Profile agent);
    long countByDepartment(Department dept);

    List<Request> findByCompanyAndStatus(Company company, RequestStatus status);
    List<Request> findByAssignedToAndStatus(Profile agent, RequestStatus status);

    @Query("SELECT r FROM Request r WHERE r.company = :company AND " +
           "r.status NOT IN ('RESOLVED','CLOSED','CANCELLED') AND " +
           "r.dueDate < :now")
    List<Request> findOverdueByCompany(@Param("company") Company company,
                                        @Param("now") LocalDateTime now);

    @Query("SELECT r FROM Request r WHERE r.assignedTo = :agent AND " +
           "r.status NOT IN ('RESOLVED','CLOSED','CANCELLED') AND " +
           "r.dueDate < :now")
    List<Request> findOverdueByAgent(@Param("agent") Profile agent,
                                      @Param("now") LocalDateTime now);

    @Query("SELECT r FROM Request r WHERE r.company = :company AND " +
           "(LOWER(r.title) LIKE LOWER(CONCAT('%',:q,'%')) OR " +
           " LOWER(r.description) LIKE LOWER(CONCAT('%',:q,'%')) OR " +
           " r.requestNumber LIKE CONCAT('%',:q,'%'))")
    Page<Request> searchByCompany(@Param("company") Company company,
                                   @Param("q") String query,
                                   Pageable pageable);

    @Query("SELECT r FROM Request r WHERE r.company = :company AND " +
           "(:status IS NULL OR r.status = :status) AND " +
           "(:priority IS NULL OR r.priority = :priority) AND " +
           "(:deptId IS NULL OR r.department.id = :deptId)")
    Page<Request> filterByCompany(@Param("company") Company company,
                                   @Param("status") RequestStatus status,
                                   @Param("priority") Priority priority,
                                   @Param("deptId") UUID deptId,
                                   Pageable pageable);

    @Query("SELECT COUNT(r) FROM Request r WHERE r.company = :company AND " +
           "r.priority = 'CRITICAL' AND r.status NOT IN ('RESOLVED','CLOSED','CANCELLED')")
    long countActiveCriticalByCompany(@Param("company") Company company);

    @Query("SELECT r.status, COUNT(r) FROM Request r WHERE r.company = :company GROUP BY r.status")
    List<Object[]> countGroupedByStatusForCompany(@Param("company") Company company);

    @Query("SELECT r.priority, COUNT(r) FROM Request r WHERE r.company = :company GROUP BY r.priority")
    List<Object[]> countGroupedByPriorityForCompany(@Param("company") Company company);

    @Query("SELECT r.department.name, COUNT(r) FROM Request r WHERE r.company = :company GROUP BY r.department.name")
    List<Object[]> countGroupedByDepartmentForCompany(@Param("company") Company company);

    @Query("SELECT DATE(r.createdAt), COUNT(r) FROM Request r WHERE r.company = :company AND r.createdAt >= :from GROUP BY DATE(r.createdAt) ORDER BY DATE(r.createdAt)")
    List<Object[]> countDailyByCompany(@Param("company") Company company, @Param("from") LocalDateTime from);

    // Role-scoped listing: employeeId set → own requests only;
    // agentId set → requests assigned to agent or unassigned;
    // both null → all company requests (MANAGER/ADMIN).
    @Query("SELECT r FROM Request r WHERE r.company = :company AND " +
           "((:employeeId IS NOT NULL AND r.createdBy.id = :employeeId) OR " +
           " (:agentId IS NOT NULL AND (r.assignedTo.id = :agentId OR r.assignedTo IS NULL)) OR " +
           " (:employeeId IS NULL AND :agentId IS NULL)) AND " +
           "(:status IS NULL OR r.status = :status) AND " +
           "(:priority IS NULL OR r.priority = :priority) AND " +
           "(:deptId IS NULL OR r.department.id = :deptId)")
    Page<Request> listVisible(@Param("company") Company company,
                              @Param("employeeId") UUID employeeId,
                              @Param("agentId") UUID agentId,
                              @Param("status") RequestStatus status,
                              @Param("priority") Priority priority,
                              @Param("deptId") UUID deptId,
                              Pageable pageable);

    @Query("SELECT r FROM Request r WHERE r.company = :company AND " +
           "((:employeeId IS NOT NULL AND r.createdBy.id = :employeeId) OR " +
           " (:agentId IS NOT NULL AND (r.assignedTo.id = :agentId OR r.assignedTo IS NULL)) OR " +
           " (:employeeId IS NULL AND :agentId IS NULL)) AND " +
           "(LOWER(r.title) LIKE LOWER(CONCAT('%',:q,'%')) OR " +
           " LOWER(r.description) LIKE LOWER(CONCAT('%',:q,'%')) OR " +
           " r.requestNumber LIKE CONCAT('%',:q,'%'))")
    Page<Request> searchVisible(@Param("company") Company company,
                                @Param("q") String query,
                                @Param("employeeId") UUID employeeId,
                                @Param("agentId") UUID agentId,
                                Pageable pageable);

    @Query("SELECT r FROM Request r WHERE r.requestNumber LIKE :prefix ORDER BY r.requestNumber DESC")
    List<Request> findLatestByPrefix(@Param("prefix") String prefix, Pageable pageable);
}
