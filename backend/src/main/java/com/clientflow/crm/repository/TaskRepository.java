package com.clientflow.crm.repository;

import com.clientflow.crm.entity.Task;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.UUID;

public interface TaskRepository extends JpaRepository<Task, UUID>, JpaSpecificationExecutor<Task> {
    List<Task> findByArchivedAtIsNull();
    List<Task> findByAssignedToIdAndArchivedAtIsNull(UUID userId);
    List<Task> findByCustomerIdAndArchivedAtIsNull(UUID customerId);
    List<Task> findByDealIdAndArchivedAtIsNull(UUID dealId);
    List<Task> findByLeadIdAndArchivedAtIsNull(UUID leadId);
}
