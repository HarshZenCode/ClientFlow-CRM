package com.clientflow.crm.repository;

import com.clientflow.crm.entity.Customer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.UUID;

public interface CustomerRepository extends JpaRepository<Customer, UUID>, JpaSpecificationExecutor<Customer> {
    List<Customer> findByArchivedAtIsNull();
    List<Customer> findByAssignedToIdAndArchivedAtIsNull(UUID userId);
    List<Customer> findByCompanyIdAndArchivedAtIsNull(UUID companyId);
    boolean existsByEmailIgnoreCaseAndArchivedAtIsNull(String email);
    boolean existsByEmailIgnoreCaseAndArchivedAtIsNullAndIdNot(String email, UUID id);
}
