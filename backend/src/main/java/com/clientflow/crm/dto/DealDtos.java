package com.clientflow.crm.dto;

import com.clientflow.crm.entity.Deal;
import com.clientflow.crm.enums.DealStage;
import com.clientflow.crm.enums.LeadSource;
import com.clientflow.crm.enums.Priority;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class DealDtos {

    private DealDtos() {}

    public record ListQuery(String q, DealStage stage, UUID assignedTo, UUID customerId, UUID companyId, Priority priority) {}

    public record CreateRequest(
            @Schema(example = "Acme annual licence renewal") @NotBlank @Size(max = 200) String title,
            UUID customerId,
            UUID companyId,
            @Schema(example = "75000.00") @NotNull @DecimalMin("0.00") @Digits(integer = 12, fraction = 2) BigDecimal amount,
            DealStage stage,
            @Min(0) @Max(100) Integer probability,
            LocalDate expectedCloseDate,
            UUID assignedToId,
            @Size(max = 2000) String description,
            Priority priority,
            LeadSource source) {}

    public record UpdateRequest(
            @Size(max = 200) String title,
            UUID customerId,
            UUID companyId,
            @DecimalMin("0.00") @Digits(integer = 12, fraction = 2) BigDecimal amount,
            @Min(0) @Max(100) Integer probability,
            LocalDate expectedCloseDate,
            UUID assignedToId,
            @Size(max = 2000) String description,
            Priority priority,
            LeadSource source) {}

    @Schema(description = "Move a deal to another stage. lostReason is required when stage is LOST.")
    public record StageRequest(@NotNull DealStage stage, @Size(max = 500) String lostReason) {}

    public record Summary(UUID id, String title, BigDecimal amount, DealStage stage, Priority priority,
                          int probability, LocalDate expectedCloseDate, NamedRef customer, NamedRef company,
                          NamedRef assignedTo, LeadSource source, Instant createdAt, Instant updatedAt) {
        public static Summary from(Deal d) {
            return new Summary(d.getId(), d.getTitle(), d.getAmount(), d.getStage(), d.getPriority(),
                    d.getProbability(), d.getExpectedCloseDate(), NamedRef.of(d.getCustomer()),
                    NamedRef.of(d.getCompany()), NamedRef.of(d.getAssignedTo()), d.getSource(),
                    d.getCreatedAt(), d.getUpdatedAt());
        }
    }

    public record Detail(Summary deal, String description, String lostReason, LocalDate actualCloseDate,
                         List<ActivityDtos.Response> activities, List<ActivityDtos.NoteResponse> notes) {}

    public record Column(DealStage stage, long count, BigDecimal total, List<Summary> deals) {}

    public record Board(List<Column> columns) {}
}
