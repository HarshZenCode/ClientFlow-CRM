package com.clientflow.crm.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "companies")
@Getter
@Setter
@NoArgsConstructor
public class Company extends BaseEntity {

    @Column(name = "name", nullable = false, length = 160)
    private String name;
    @Column(name = "industry", length = 100)
    private String industry;
    @Column(name = "website", length = 255)
    private String website;
    @Column(name = "email", length = 255)
    private String email;
    @Column(name = "phone", length = 30)
    private String phone;
    @Column(name = "company_size", length = 30)
    private String companySize;
    @Column(name = "address", length = 255)
    private String address;
    @Column(name = "city", length = 100)
    private String city;
    @Column(name = "state", length = 100)
    private String state;
    @Column(name = "country", length = 100)
    private String country;
    @Column(name = "description", length = 2000)
    private String description;
    @Column(name = "archived_at")
    private Instant archivedAt;
}
