package com.resolvedesk.backend.repository;

import com.resolvedesk.backend.model.entity.Department;
import com.resolvedesk.backend.model.entity.Profile;
import com.resolvedesk.backend.model.entity.UserDepartment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface UserDepartmentRepository extends JpaRepository<UserDepartment, UUID> {
    List<UserDepartment> findByProfile(Profile profile);
    List<UserDepartment> findByDepartment(Department department);
    void deleteByProfile(Profile profile);
}
