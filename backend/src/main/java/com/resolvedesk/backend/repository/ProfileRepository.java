package com.resolvedesk.backend.repository;

import com.resolvedesk.backend.model.entity.Company;
import com.resolvedesk.backend.model.entity.Profile;
import com.resolvedesk.backend.model.enums.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ProfileRepository extends JpaRepository<Profile, UUID> {
    Optional<Profile> findByFirebaseUid(String firebaseUid);
    Optional<Profile> findByEmail(String email);

    @Query("SELECT p FROM Profile p WHERE LOWER(p.email) = LOWER(:email)")
    Optional<Profile> findByEmailIgnoreCase(@Param("email") String email);
    List<Profile> findByCompanyAndRole(Company company, Role role);
    List<Profile> findByCompanyAndRoleAndIsActive(Company company, Role role, boolean isActive);
    boolean existsByCompanyAndRoleAndIsActiveTrue(Company company, Role role);
    List<Profile> findByCompanyAndIsActive(Company company, boolean isActive);
    List<Profile> findByCompanyAndRoleInAndIsActive(Company company, java.util.Collection<Role> roles, boolean isActive);
    Page<Profile> findByCompany(Company company, Pageable pageable);
    long countByCompanyAndIsActive(Company company, boolean isActive);
    long countByCompany(Company company);

    @Query("SELECT p FROM Profile p WHERE p.company = :company AND " +
           "(LOWER(p.fullName) LIKE LOWER(CONCAT('%',:q,'%')) OR " +
           " LOWER(p.email) LIKE LOWER(CONCAT('%',:q,'%')))")
    Page<Profile> searchByCompany(@Param("company") Company company,
                                   @Param("q") String query,
                                   Pageable pageable);
}
