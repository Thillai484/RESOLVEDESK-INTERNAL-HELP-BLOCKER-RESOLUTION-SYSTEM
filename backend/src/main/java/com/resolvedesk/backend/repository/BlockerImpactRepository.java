package com.resolvedesk.backend.repository;

import com.resolvedesk.backend.model.entity.BlockerImpact;
import com.resolvedesk.backend.model.entity.Company;
import com.resolvedesk.backend.model.entity.Profile;
import com.resolvedesk.backend.model.enums.BlockerStatus;
import com.resolvedesk.backend.model.enums.Priority;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface BlockerImpactRepository extends JpaRepository<BlockerImpact, UUID> {
    Page<BlockerImpact> findByCompany(Company company, Pageable pageable);
    Page<BlockerImpact> findByReportedBy(Profile reportedBy, Pageable pageable);
    Page<BlockerImpact> findByCompanyAndAffectedDepartmentIdIn(Company company, java.util.Collection<UUID> deptIds, Pageable pageable);
    Page<BlockerImpact> findByCompanyAndStatus(Company company, BlockerStatus status, Pageable pageable);
    long countByCompanyAndStatus(Company company, BlockerStatus status);
    long countByCompanyAndPriorityAndStatus(Company company, Priority priority, BlockerStatus status);

    @Query("SELECT SUM(b.affectedEmployeesCount) FROM BlockerImpact b WHERE b.company = :company AND b.status = 'ACTIVE'")
    Long sumAffectedEmployeesByCompany(@Param("company") Company company);
}
