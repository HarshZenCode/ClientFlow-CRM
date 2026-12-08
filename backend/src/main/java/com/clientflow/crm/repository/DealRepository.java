package com.clientflow.crm.repository;

import com.clientflow.crm.entity.Deal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.UUID;

public interface DealRepository extends JpaRepository<Deal, UUID>, JpaSpecificationExecutor<Deal> {
    List<Deal> findByAssignedToId(UUID userId);
    List<Deal> findByCustomerId(UUID customerId);
    List<Deal> findByCompanyId(UUID companyId);
}
