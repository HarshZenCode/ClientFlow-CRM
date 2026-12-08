package com.clientflow.crm.dto;

import com.clientflow.crm.entity.Company;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class CompanyDtos {

    private CompanyDtos() {}

    public record Request(
            @Schema(example = "Acme Technologies") @NotBlank @Size(max = 160) String name,
            @Schema(example = "Software") @Size(max = 100) String industry,
            @Schema(example = "https://acme.example.com")
            @Pattern(regexp = "^$|^https?://[^\\s]+$", message = "Website must start with http:// or https://")
            @Size(max = 255) String website,
            @Schema(example = "hello@acme.example.com") @Email @Size(max = 255) String email,
            @Schema(example = "+919876543210")
            @Pattern(regexp = "^$|^[+0-9()\\-\\s]{6,30}$", message = "Phone number format is invalid") String phone,
            @Schema(example = "51-200") @Size(max = 30) String companySize,
            @Size(max = 255) String address,
            @Size(max = 100) String city,
            @Size(max = 100) String state,
            @Size(max = 100) String country,
            @Size(max = 2000) String description) {}

    public record Response(UUID id, String name, String industry, String website, String email, String phone,
                           String companySize, String address, String city, String state, String country,
                           String description, boolean archived, Instant createdAt, Instant updatedAt) {
        public static Response from(Company c) {
            return new Response(c.getId(), c.getName(), c.getIndustry(), c.getWebsite(), c.getEmail(), c.getPhone(),
                    c.getCompanySize(), c.getAddress(), c.getCity(), c.getState(), c.getCountry(),
                    c.getDescription(), c.getArchivedAt() != null, c.getCreatedAt(), c.getUpdatedAt());
        }
    }

    public record Detail(Response company, List<CustomerDtos.Summary> customers, List<DealDtos.Summary> deals,
                         BigDecimal wonValue, List<ActivityDtos.Response> activities) {}
}
