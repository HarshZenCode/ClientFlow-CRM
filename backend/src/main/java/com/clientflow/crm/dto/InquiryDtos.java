package com.clientflow.crm.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class InquiryDtos {

    private InquiryDtos() {}

    @Schema(description = "Enquiry submitted from the public website")
    public record SubmitRequest(
            @Schema(example = "Rahul Sharma") @NotBlank @Size(max = 120) String name,
            @Schema(example = "rahul@example.com") @NotBlank @Email @Size(max = 255) String email,
            @Schema(example = "+919876543210") @Size(max = 30) String phone,
            @Schema(example = "Acme Technologies") @Size(max = 160) String company,
            @Schema(example = "DEMO") @NotBlank @Size(max = 40) String topic,
            @Schema(example = "We need a CRM for a five-person sales team.") @NotBlank @Size(min = 10, max = 2000) String message,
            @Size(max = 200) String website) {}

    public record Series(String month, long inquiries, long connected) {}

    public record Bucket(String label, long count) {}

    public record Stats(long totalInquiries, long connected, long notConnected, long newThisMonth,
                        List<Series> monthly, List<Bucket> topics, Instant generatedAt) {}
}
