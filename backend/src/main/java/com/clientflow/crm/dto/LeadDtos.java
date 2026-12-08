package com.clientflow.crm.dto;

import com.clientflow.crm.entity.Lead;
import com.clientflow.crm.enums.LeadSource;
import com.clientflow.crm.enums.LeadStatus;
import com.clientflow.crm.enums.Priority;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class LeadDtos {

    private LeadDtos() {}

    public record ListQuery(String q, LeadStatus status, LeadSource source, Priority priority,
                            UUID assignedTo, Boolean archived) {}

    @Schema(description = "Create a lead. Example: Rahul Sharma from Acme Technologies")
    public record CreateRequest(
            @Schema(example = "Rahul") @NotBlank @Size(max = 80) String firstName,
            @Schema(example = "Sharma") @NotBlank @Size(max = 80) String lastName,
            @Schema(example = "rahul@example.com") @Email @Size(max = 255) String email,
            @Schema(example = "+919876543210") @Size(max = 30) String phone,
            @Schema(example = "Acme Technologies") @Size(max = 160) String companyName,
            @Schema(example = "Head of Procurement") @Size(max = 120) String jobTitle,
            @Schema(example = "WEBSITE") LeadSource source,
            @Schema(example = "NEW") LeadStatus status,
            @Schema(example = "HIGH") Priority priority,
            @Schema(example = "75000") @DecimalMin("0.00") @Digits(integer = 12, fraction = 2) BigDecimal estimatedValue,
            UUID assignedToId,
            @Size(max = 4000) String notes,
            LocalDate nextFollowUpDate) {}

    @Schema(description = "Partial update. Only non-null fields are applied.")
    public record UpdateRequest(
            @Size(max = 80) String firstName,
            @Size(max = 80) String lastName,
            @Email @Size(max = 255) String email,
            @Size(max = 30) String phone,
            @Size(max = 160) String companyName,
            @Size(max = 120) String jobTitle,
            LeadSource source,
            LeadStatus status,
            Priority priority,
            @DecimalMin("0.00") @Digits(integer = 12, fraction = 2) BigDecimal estimatedValue,
            @Size(max = 4000) String notes,
            LocalDate nextFollowUpDate) {}

    public record AssignRequest(UUID assignedToId) {}

    public record DealDraft(@NotBlank @Size(max = 200) String title,
                            @NotNull @DecimalMin("0.01") @Digits(integer = 12, fraction = 2) BigDecimal amount,
                            LocalDate expectedCloseDate) {}

    public record ConvertRequest(boolean force, @Valid DealDraft deal) {}

    public record ConvertResult(UUID customerId, UUID dealId) {}

    public record Summary(UUID id, String firstName, String lastName, String fullName, String email, String phone,
                          String companyName, LeadStatus status, LeadSource source, Priority priority,
                          BigDecimal estimatedValue, NamedRef assignedTo, LocalDate nextFollowUpDate,
                          boolean archived, Instant createdAt) {
        public static Summary from(Lead l) {
            return new Summary(l.getId(), l.getFirstName(), l.getLastName(), l.getFirstName() + " " + l.getLastName(),
                    l.getEmail(), l.getPhone(), l.getCompanyName(), l.getStatus(), l.getSource(), l.getPriority(),
                    l.getEstimatedValue(), NamedRef.of(l.getAssignedTo()), l.getNextFollowUpDate(),
                    l.getArchivedAt() != null, l.getCreatedAt());
        }
    }

    public record Detail(Summary lead, String jobTitle, String leadNotes, NamedRef convertedCustomer,
                         Instant convertedAt, Instant updatedAt,
                         List<ActivityDtos.Response> activities, List<ActivityDtos.NoteResponse> notes,
                         List<TaskDtos.Response> tasks) {}

    public record RowError(int row, String message) {}

    public record ImportResult(int imported, int rejected, List<RowError> errors) {}
}
