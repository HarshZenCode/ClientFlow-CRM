package com.clientflow.crm.repository;

import com.clientflow.crm.entity.Note;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface NoteRepository extends JpaRepository<Note, UUID> {
    List<Note> findByLeadIdOrderByCreatedAtDesc(UUID leadId);
    List<Note> findByCustomerIdOrderByCreatedAtDesc(UUID customerId);
    List<Note> findByDealIdOrderByCreatedAtDesc(UUID dealId);
}
