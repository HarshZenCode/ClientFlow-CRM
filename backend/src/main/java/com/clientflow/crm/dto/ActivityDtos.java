package com.clientflow.crm.dto;

import com.clientflow.crm.entity.Activity;
import com.clientflow.crm.entity.Note;
import com.clientflow.crm.enums.ActivityType;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class ActivityDtos {

    private ActivityDtos() {}

    @Schema(description = "Record a call, meeting, email, follow-up or note against a lead, customer, deal or company")
    public record CreateRequest(
            @NotNull ActivityType type,
            @Schema(example = "Discovery call with procurement") @NotBlank @Size(max = 200) String title,
            @Size(max = 4000) String description,
            UUID leadId,
            UUID customerId,
            UUID dealId,
            UUID companyId,
            Instant occurredAt) {}

    public record Response(UUID id, ActivityType type, String title, String description, NamedRef performedBy,
                           UUID leadId, UUID customerId, UUID dealId, UUID companyId,
                           Instant occurredAt, Instant createdAt) {
        public static Response from(Activity a) {
            return new Response(a.getId(), a.getType(), a.getTitle(), a.getDescription(),
                    NamedRef.of(a.getPerformedBy()),
                    a.getLead() == null ? null : a.getLead().getId(),
                    a.getCustomer() == null ? null : a.getCustomer().getId(),
                    a.getDeal() == null ? null : a.getDeal().getId(),
                    a.getCompany() == null ? null : a.getCompany().getId(),
                    a.getOccurredAt(), a.getCreatedAt());
        }
    }

    public record NoteRequest(
            @Schema(example = "Customer asked for a volume discount on the 2027 renewal")
            @NotBlank @Size(max = 4000) String content,
            UUID leadId,
            UUID customerId,
            UUID dealId) {}

    public record NoteResponse(UUID id, String content, NamedRef author, UUID leadId, UUID customerId, UUID dealId,
                               Instant createdAt, Instant updatedAt) {
        public static NoteResponse from(Note n) {
            return new NoteResponse(n.getId(), n.getContent(), NamedRef.of(n.getAuthor()),
                    n.getLead() == null ? null : n.getLead().getId(),
                    n.getCustomer() == null ? null : n.getCustomer().getId(),
                    n.getDeal() == null ? null : n.getDeal().getId(),
                    n.getCreatedAt(), n.getUpdatedAt());
        }
    }
}
