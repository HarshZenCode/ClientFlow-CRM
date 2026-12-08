package com.clientflow.crm.dto;

import com.clientflow.crm.enums.CallOutcome;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class AdminDtos {

    private AdminDtos() {}

    /** One inquiry (lead) as shown in the admin console. stage is derived from the latest call and assignment. */
    public record Row(UUID id, String name, String email, String phone, String company, String topic, String message,
                      String source, Instant createdAt, NamedRef assignedTo, String stage, String leadStatus,
                      String lastCallOutcome, Instant lastCallAt, long callCount, LocalDate followUpDate,
                      boolean followUpOpen) {}

    public record Overview(Instant generatedAt, long total, long newCount, long assigned, long connected,
                           long notConnected, long followUpsOpen, long converted, long customers, long usersTotal,
                           long usersActive, long inquiriesToday, List<InquiryDtos.Series> monthly,
                           List<InquiryDtos.Bucket> stages, List<InquiryDtos.Bucket> sources, List<Row> recent,
                           List<Row> followUps, List<UserDtos.Response> latestUsers) {}

    @Schema(description = "Log the outcome of a call to an inquiry")
    public record CallRequest(
            @Schema(example = "CONNECTED") @NotNull CallOutcome outcome,
            @Schema(example = "Interested in a demo next week") @Size(max = 2000) String notes,
            @Schema(example = "2026-12-14") LocalDate followUpDate) {}
}
