package com.resolvedesk.backend.repository;

import com.resolvedesk.backend.model.entity.Company;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface CompanyRepository extends JpaRepository<Company, UUID> {
    Optional<Company> findByName(String name);
    Optional<Company> findByNameIgnoreCase(String name);
    Optional<Company> findByDomain(String domain);
    boolean existsByName(String name);
}
