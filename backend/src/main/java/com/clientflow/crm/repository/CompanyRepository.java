package com.clientflow.crm.repository;

import com.clientflow.crm.entity.Company;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CompanyRepository extends JpaRepository<Company, UUID>, JpaSpecificationExecutor<Company> {
    List<Company> findByArchivedAtIsNull();
    Optional<Company> findFirstByNameIgnoreCaseAndArchivedAtIsNull(String name);
    boolean existsByNameIgnoreCaseAndArchivedAtIsNull(String name);
    boolean existsByNameIgnoreCaseAndArchivedAtIsNullAndIdNot(String name, UUID id);
}
