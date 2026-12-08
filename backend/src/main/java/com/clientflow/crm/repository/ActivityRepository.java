package com.clientflow.crm.repository;

import com.clientflow.crm.entity.Activity;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ActivityRepository extends JpaRepository<Activity, UUID> {
    List<Activity> findByLeadIdOrderByOccurredAtDesc(UUID leadId, Pageable pageable);
    List<Activity> findByCustomerIdOrderByOccurredAtDesc(UUID customerId, Pageable pageable);
    List<Activity> findByDealIdOrderByOccurredAtDesc(UUID dealId, Pageable pageable);
    List<Activity> findByCompanyIdOrderByOccurredAtDesc(UUID companyId, Pageable pageable);
    List<Activity> findByPerformedByIdOrderByOccurredAtDesc(UUID userId, Pageable pageable);
    List<Activity> findAllByOrderByOccurredAtDesc(Pageable pageable);
}
