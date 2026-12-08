package com.clientflow.crm.dto;

import com.clientflow.crm.entity.Customer;
import com.clientflow.crm.enums.CustomerStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class CustomerDtos {

    private CustomerDtos() {}

    public record Request(
            @Schema(example = "Rahul") @NotBlank @Size(max = 80) String firstName,
            @Schema(example = "Sharma") @NotBlank @Size(max = 80) String lastName,
            @Schema(example = "rahul@example.com") @Email @Size(max = 255) String email,
            @Schema(example = "+919876543210")
            @Pattern(regexp = "^$|^[+0-9()\\-\\s]{6,30}$", message = "Phone number format is invalid") String phone,
            @Size(max = 120) String jobTitle,
            UUID companyId,
            CustomerStatus status,
            UUID assignedToId,
            @Size(max = 255) String address,
            @Size(max = 100) String city,
            @Size(max = 100) String state,
            @Size(max = 100) String country,
            @Size(max = 4000) String notes) {}

    public record Summary(UUID id, String fullName, String email, String phone, String jobTitle,
                          NamedRef company, CustomerStatus status, NamedRef assignedTo, Instant createdAt) {
        public static Summary from(Customer c) {
            return new Summary(c.getId(), c.getFirstName() + " " + c.getLastName(), c.getEmail(), c.getPhone(),
                    c.getJobTitle(), NamedRef.of(c.getCompany()), c.getStatus(), NamedRef.of(c.getAssignedTo()),
                    c.getCreatedAt());
        }
    }

    public record Response(UUID id, String firstName, String lastName, String email, String phone, String jobTitle,
                           NamedRef company, CustomerStatus status, NamedRef assignedTo, String address, String city,
                           String state, String country, String notes, boolean archived,
                           Instant createdAt, Instant updatedAt) {
        public static Response from(Customer c) {
            return new Response(c.getId(), c.getFirstName(), c.getLastName(), c.getEmail(), c.getPhone(),
                    c.getJobTitle(), NamedRef.of(c.getCompany()), c.getStatus(), NamedRef.of(c.getAssignedTo()),
                    c.getAddress(), c.getCity(), c.getState(), c.getCountry(), c.getNotes(),
                    c.getArchivedAt() != null, c.getCreatedAt(), c.getUpdatedAt());
        }
    }

    public record Detail(Response customer, List<DealDtos.Summary> deals, List<TaskDtos.Response> tasks,
                         List<ActivityDtos.Response> activities, List<ActivityDtos.NoteResponse> notes) {}

    public record StatusRequest(@NotNull CustomerStatus status) {}
}
