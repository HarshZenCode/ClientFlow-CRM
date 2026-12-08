package com.clientflow.crm.dto;

import com.clientflow.crm.entity.Task;
import com.clientflow.crm.enums.Priority;
import com.clientflow.crm.enums.TaskStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.UUID;

public final class TaskDtos {

    private TaskDtos() {}

    public record ListQuery(String q, TaskStatus status, Priority priority, UUID assignedTo,
                            Boolean overdue, LocalDate dueFrom, LocalDate dueTo) {}

    public record CreateRequest(
            @Schema(example = "Send revised proposal") @NotBlank @Size(max = 200) String title,
            @Size(max = 2000) String description,
            @Schema(example = "2026-12-10") LocalDate dueDate,
            Priority priority,
            UUID assignedToId,
            UUID leadId,
            UUID customerId,
            UUID dealId) {}

    public record UpdateRequest(
            @Size(max = 200) String title,
            @Size(max = 2000) String description,
            LocalDate dueDate,
            Priority priority,
            TaskStatus status,
            UUID assignedToId) {}

    public record Response(UUID id, String title, String description, LocalDate dueDate, Priority priority,
                           TaskStatus status, boolean overdue, NamedRef assignedTo, NamedRef lead,
                           NamedRef customer, NamedRef deal, Instant completedAt, Instant createdAt) {
        public static Response from(Task t) {
            LocalDate today = LocalDate.now(ZoneOffset.UTC);
            boolean overdue = t.getStatus().isOpen() && t.getDueDate() != null && t.getDueDate().isBefore(today);
            return new Response(t.getId(), t.getTitle(), t.getDescription(), t.getDueDate(), t.getPriority(),
                    t.getStatus(), overdue, NamedRef.of(t.getAssignedTo()), NamedRef.of(t.getLead()),
                    NamedRef.of(t.getCustomer()), NamedRef.of(t.getDeal()), t.getCompletedAt(), t.getCreatedAt());
        }
    }
}
