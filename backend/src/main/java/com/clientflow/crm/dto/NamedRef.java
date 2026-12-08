package com.clientflow.crm.dto;

import com.clientflow.crm.entity.Company;
import com.clientflow.crm.entity.Customer;
import com.clientflow.crm.entity.Deal;
import com.clientflow.crm.entity.Lead;
import com.clientflow.crm.entity.User;

import java.util.UUID;

public record NamedRef(UUID id, String name) {

    public static NamedRef of(User u) {
        return u == null ? null : new NamedRef(u.getId(), u.getFullName());
    }

    public static NamedRef of(Company c) {
        return c == null ? null : new NamedRef(c.getId(), c.getName());
    }

    public static NamedRef of(Customer c) {
        return c == null ? null : new NamedRef(c.getId(), c.getFirstName() + " " + c.getLastName());
    }

    public static NamedRef of(Lead l) {
        return l == null ? null : new NamedRef(l.getId(), l.getFirstName() + " " + l.getLastName());
    }

    public static NamedRef of(Deal d) {
        return d == null ? null : new NamedRef(d.getId(), d.getTitle());
    }
}
