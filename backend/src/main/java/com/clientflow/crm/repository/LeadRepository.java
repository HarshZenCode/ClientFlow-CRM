package com.clientflow.crm.repository;

import com.clientflow.crm.entity.Lead;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.UUID;

public interface LeadRepository extends JpaRepository<Lead, UUID>, JpaSpecificationExecutor<Lead> {
    List<Lead> findByArchivedAtIsNull();
    List<Lead> findByAssignedToIdAndArchivedAtIsNull(UUID userId);
    boolean existsByEmailIgnoreCaseAndArchivedAtIsNull(String email);
    boolean existsByEmailIgnoreCaseAndArchivedAtIsNullAndIdNot(String email, UUID id);
}
