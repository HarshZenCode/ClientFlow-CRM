package com.clientflow.crm.service;

import com.clientflow.crm.dto.CustomerDtos;
import com.clientflow.crm.dto.DealDtos;
import com.clientflow.crm.dto.PageResponse;
import com.clientflow.crm.dto.TaskDtos;
import com.clientflow.crm.entity.Customer;
import com.clientflow.crm.enums.ActivityType;
import com.clientflow.crm.enums.CustomerStatus;
import com.clientflow.crm.exception.ApiException;
import com.clientflow.crm.repository.CustomerRepository;
import com.clientflow.crm.repository.DealRepository;
import com.clientflow.crm.repository.TaskRepository;
import com.clientflow.crm.security.AccessPolicy;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.util.CsvUtil;
import com.clientflow.crm.util.Paging;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CustomerService {

    private static final Map<String, String> SORTS = Map.of(
            "createdAt", "createdAt", "updatedAt", "updatedAt", "name", "firstName",
            "firstName", "firstName", "lastName", "lastName");

    private final CustomerRepository customers;
    private final DealRepository deals;
    private final TaskRepository tasks;
    private final UserService users;
    private final ActivityService activity;
    private final AccessPolicy access;

    @Transactional(readOnly = true)
    public PageResponse<CustomerDtos.Summary> list(CurrentUser actor, String q, CustomerStatus status,
                                                   UUID assignedTo, UUID companyId, Boolean archived,
                                                   int page, int size, String sort) {
        Pageable pageable = Paging.of(page, size, sort, SORTS, "createdAt");
        return PageResponse.of(customers.findAll(spec(actor, q, status, assignedTo, companyId, archived), pageable),
                CustomerDtos.Summary::from);
    }

    @Transactional(readOnly = true)
    public CustomerDtos.Detail detail(CurrentUser actor, UUID id) {
        Customer customer = access.loadCustomer(actor, id);
        List<DealDtos.Summary> visibleDeals = deals.findByCustomerId(id).stream()
                .filter(d -> access.canAccess(actor, d.getAssignedTo()))
                .map(DealDtos.Summary::from).toList();
        return new CustomerDtos.Detail(
                CustomerDtos.Response.from(customer),
                visibleDeals,
                tasks.findByCustomerIdAndArchivedAtIsNull(id).stream().map(TaskDtos.Response::from).toList(),
                activity.timelineForCustomer(id),
                activity.notesForCustomer(id));
    }

    @Transactional
    public CustomerDtos.Response create(CurrentUser actor, CustomerDtos.Request request) {
        String email = normalizeEmail(request.email());
        if (email != null && customers.existsByEmailIgnoreCaseAndArchivedAtIsNull(email)) {
            throw ApiException.conflict("A customer with this email already exists");
        }
        Customer customer = new Customer();
        apply(customer, request);
        customer.setEmail(email);
        customer.setAssignedTo(users.resolveAssignee(actor, request.assignedToId()));
        customers.save(customer);
        return CustomerDtos.Response.from(customer);
    }

    @Transactional
    public CustomerDtos.Response update(CurrentUser actor, UUID id, CustomerDtos.Request request) {
        Customer customer = access.loadCustomer(actor, id);
        String email = normalizeEmail(request.email());
        if (email != null && customers.existsByEmailIgnoreCaseAndArchivedAtIsNullAndIdNot(email, id)) {
            throw ApiException.conflict("A customer with this email already exists");
        }
        apply(customer, request);
        customer.setEmail(email);
        if (request.assignedToId() != null) {
            customer.setAssignedTo(users.resolveAssignee(actor, request.assignedToId()));
        }
        return CustomerDtos.Response.from(customer);
    }

    @Transactional
    public CustomerDtos.Response setStatus(CurrentUser actor, UUID id, CustomerStatus status) {
        Customer customer = access.loadCustomer(actor, id);
        customer.setStatus(status);
        return CustomerDtos.Response.from(customer);
    }

    @Transactional
    public void archive(CurrentUser actor, UUID id) {
        Customer customer = access.loadCustomer(actor, id);
        customer.setArchivedAt(Instant.now());
    }

    @Transactional(readOnly = true)
    public String exportCsv(CurrentUser actor, String q, CustomerStatus status) {
        List<List<String>> rows = customers.findAll(spec(actor, q, status, null, null, false),
                        Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream().limit(5000)
                .map(c -> Arrays.asList(c.getFirstName(), c.getLastName(), c.getEmail(), c.getPhone(),
                        c.getJobTitle(), c.getCompany() == null ? "" : c.getCompany().getName(),
                        c.getStatus().name(), c.getCity(), c.getCountry(),
                        c.getAssignedTo() == null ? "" : c.getAssignedTo().getFullName()))
                .toList();
        return CsvUtil.build(List.of("First Name", "Last Name", "Email", "Phone", "Job Title", "Company",
                "Status", "City", "Country", "Assigned To"), rows);
    }

    private void apply(Customer customer, CustomerDtos.Request r) {
        customer.setFirstName(r.firstName().trim());
        customer.setLastName(r.lastName().trim());
        customer.setPhone(blankToNull(r.phone()));
        customer.setJobTitle(blankToNull(r.jobTitle()));
        customer.setCompany(r.companyId() == null ? null : access.loadCompany(r.companyId()));
        customer.setStatus(r.status() == null ? CustomerStatus.ACTIVE : r.status());
        customer.setAddress(blankToNull(r.address()));
        customer.setCity(blankToNull(r.city()));
        customer.setState(blankToNull(r.state()));
        customer.setCountry(blankToNull(r.country()));
        customer.setNotes(blankToNull(r.notes()));
    }

    private Specification<Customer> spec(CurrentUser actor, String q, CustomerStatus status, UUID assignedTo,
                                         UUID companyId, Boolean archived) {
        return (root, criteria, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (!actor.isAdmin()) p.add(cb.equal(root.get("assignedTo").get("id"), actor.id()));
            boolean wantArchived = Boolean.TRUE.equals(archived);
            p.add(wantArchived ? cb.isNotNull(root.get("archivedAt")) : cb.isNull(root.get("archivedAt")));
            if (q != null && !q.isBlank()) {
                String like = "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
                p.add(cb.or(cb.like(cb.lower(root.get("firstName")), like),
                        cb.like(cb.lower(root.get("lastName")), like),
                        cb.like(cb.lower(root.get("email")), like)));
            }
            if (status != null) p.add(cb.equal(root.get("status"), status));
            if (assignedTo != null) p.add(cb.equal(root.get("assignedTo").get("id"), assignedTo));
            if (companyId != null) p.add(cb.equal(root.get("company").get("id"), companyId));
            return cb.and(p.toArray(new Predicate[0]));
        };
    }

    private static String normalizeEmail(String email) {
        return email == null || email.isBlank() ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
