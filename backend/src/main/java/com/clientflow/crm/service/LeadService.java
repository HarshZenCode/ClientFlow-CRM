package com.clientflow.crm.service;

import com.clientflow.crm.config.AppProperties;
import com.clientflow.crm.dto.ActivityDtos;
import com.clientflow.crm.dto.LeadDtos;
import com.clientflow.crm.dto.PageResponse;
import com.clientflow.crm.dto.TaskDtos;
import com.clientflow.crm.entity.Company;
import com.clientflow.crm.entity.Customer;
import com.clientflow.crm.entity.Deal;
import com.clientflow.crm.entity.Lead;
import com.clientflow.crm.entity.User;
import com.clientflow.crm.enums.ActivityType;
import com.clientflow.crm.enums.DealStage;
import com.clientflow.crm.enums.LeadSource;
import com.clientflow.crm.enums.LeadStatus;
import com.clientflow.crm.enums.Priority;
import com.clientflow.crm.enums.CustomerStatus;
import com.clientflow.crm.exception.ApiException;
import com.clientflow.crm.repository.CompanyRepository;
import com.clientflow.crm.repository.CustomerRepository;
import com.clientflow.crm.repository.DealRepository;
import com.clientflow.crm.repository.LeadRepository;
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
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class LeadService {

    private static final Map<String, String> SORTS = Map.of(
            "createdAt", "createdAt", "updatedAt", "updatedAt", "name", "firstName",
            "firstName", "firstName", "lastName", "lastName", "estimatedValue", "estimatedValue");
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final int EXPORT_LIMIT = 5000;
    private static final List<String> EXPORT_HEADERS = List.of("First Name", "Last Name", "Email", "Phone",
            "Company", "Job Title", "Source", "Status", "Priority", "Estimated Value", "Assigned To", "Created");

    private final LeadRepository leads;
    private final CustomerRepository customers;
    private final CompanyRepository companies;
    private final DealRepository deals;
    private final TaskRepository tasks;
    private final UserService users;
    private final ActivityService activity;
    private final AccessPolicy access;
    private final AppProperties props;

    @Transactional(readOnly = true)
    public PageResponse<LeadDtos.Summary> list(CurrentUser actor, LeadDtos.ListQuery query, int page, int size, String sort) {
        Pageable pageable = Paging.of(page, size, sort, SORTS, "createdAt");
        return PageResponse.of(leads.findAll(spec(actor, query), pageable), LeadDtos.Summary::from);
    }

    @Transactional(readOnly = true)
    public LeadDtos.Detail detail(CurrentUser actor, UUID id) {
        Lead lead = access.loadLead(actor, id);
        return new LeadDtos.Detail(LeadDtos.Summary.from(lead), lead.getJobTitle(), lead.getNotes(),
                com.clientflow.crm.dto.NamedRef.of(lead.getConvertedCustomer()), lead.getConvertedAt(), lead.getUpdatedAt(),
                activity.timelineForLead(id), activity.notesForLead(id),
                tasks.findByLeadIdAndArchivedAtIsNull(id).stream().map(TaskDtos.Response::from).toList());
    }

    @Transactional
    public LeadDtos.Summary create(CurrentUser actor, LeadDtos.CreateRequest request) {
        String email = normalizeEmail(request.email());
        ensureUniqueEmail(email, null);
        if (request.status() == LeadStatus.CONVERTED) {
            throw ApiException.badRequest("Use the conversion endpoint to convert a lead");
        }
        Lead lead = new Lead();
        lead.setFirstName(request.firstName().trim());
        lead.setLastName(request.lastName().trim());
        lead.setEmail(email);
        lead.setPhone(blankToNull(request.phone()));
        lead.setCompanyName(blankToNull(request.companyName()));
        lead.setJobTitle(blankToNull(request.jobTitle()));
        lead.setSource(request.source() == null ? LeadSource.OTHER : request.source());
        lead.setStatus(request.status() == null ? LeadStatus.NEW : request.status());
        lead.setPriority(request.priority() == null ? Priority.MEDIUM : request.priority());
        lead.setEstimatedValue(request.estimatedValue());
        lead.setNotes(blankToNull(request.notes()));
        lead.setNextFollowUpDate(request.nextFollowUpDate());
        User assignee = users.resolveAssignee(actor, request.assignedToId());
        lead.setAssignedTo(assignee);
        leads.save(lead);
        if (assignee != null) {
            activity.record(ActivityType.ASSIGNMENT, "Lead created and assigned to " + assignee.getFullName(),
                    null, users.load(actor.id()), lead, null, null, null);
        }
        return LeadDtos.Summary.from(lead);
    }

    @Transactional
    public LeadDtos.Summary update(CurrentUser actor, UUID id, LeadDtos.UpdateRequest request) {
        Lead lead = access.loadLead(actor, id);
        if (lead.getStatus() == LeadStatus.CONVERTED) {
            throw ApiException.conflict("Converted leads are read-only to preserve history");
        }
        if (request.status() == LeadStatus.CONVERTED) {
            throw ApiException.badRequest("Use the conversion endpoint to convert a lead");
        }
        if (request.email() != null) {
            String email = normalizeEmail(request.email());
            ensureUniqueEmail(email, id);
            lead.setEmail(email);
        }
        if (request.firstName() != null) lead.setFirstName(request.firstName().trim());
        if (request.lastName() != null) lead.setLastName(request.lastName().trim());
        if (request.phone() != null) lead.setPhone(blankToNull(request.phone()));
        if (request.companyName() != null) lead.setCompanyName(blankToNull(request.companyName()));
        if (request.jobTitle() != null) lead.setJobTitle(blankToNull(request.jobTitle()));
        if (request.source() != null) lead.setSource(request.source());
        if (request.priority() != null) lead.setPriority(request.priority());
        if (request.estimatedValue() != null) lead.setEstimatedValue(request.estimatedValue());
        if (request.notes() != null) lead.setNotes(blankToNull(request.notes()));
        if (request.nextFollowUpDate() != null) lead.setNextFollowUpDate(request.nextFollowUpDate());
        if (request.status() != null && request.status() != lead.getStatus()) {
            LeadStatus previous = lead.getStatus();
            lead.setStatus(request.status());
            activity.record(ActivityType.STATUS_CHANGE,
                    "Lead status changed from " + previous + " to " + request.status(),
                    null, users.load(actor.id()), lead, null, null, null);
        }
        return LeadDtos.Summary.from(lead);
    }

    @Transactional
    public LeadDtos.Summary assign(CurrentUser actor, UUID id, LeadDtos.AssignRequest request) {
        access.requireAdmin(actor);
        Lead lead = access.loadLead(actor, id);
        User assignee = request.assignedToId() == null ? null : users.loadActive(request.assignedToId());
        lead.setAssignedTo(assignee);
        activity.record(ActivityType.ASSIGNMENT,
                "Lead assigned to " + (assignee == null ? "no one" : assignee.getFullName()),
                null, users.load(actor.id()), lead, null, null, null);
        return LeadDtos.Summary.from(lead);
    }

    @Transactional
    public void archive(CurrentUser actor, UUID id) {
        Lead lead = access.loadLead(actor, id);
        lead.setArchivedAt(Instant.now());
    }

    /**
     * Converts a QUALIFIED lead into a customer inside one transaction. The lead is retained with status
     * CONVERTED and a link to the new customer so its history stays intact.
     */
    @Transactional
    public LeadDtos.ConvertResult convert(CurrentUser actor, UUID id, LeadDtos.ConvertRequest request) {
        Lead lead = access.loadLead(actor, id);
        if (lead.getConvertedCustomer() != null || lead.getStatus() == LeadStatus.CONVERTED) {
            throw ApiException.conflict("This lead has already been converted");
        }
        if (lead.getStatus() != LeadStatus.QUALIFIED) {
            throw ApiException.badRequest("Only qualified leads can be converted");
        }
        if (lead.getEmail() != null && !request.force()
                && customers.existsByEmailIgnoreCaseAndArchivedAtIsNull(lead.getEmail())) {
            throw ApiException.conflict("A customer with this email already exists. Resend with force=true to convert anyway.");
        }
        User actorUser = users.load(actor.id());
        Company company = resolveCompany(lead.getCompanyName());

        Customer customer = new Customer();
        customer.setFirstName(lead.getFirstName());
        customer.setLastName(lead.getLastName());
        customer.setEmail(lead.getEmail());
        customer.setPhone(lead.getPhone());
        customer.setJobTitle(lead.getJobTitle());
        customer.setNotes(lead.getNotes());
        customer.setCompany(company);
        customer.setStatus(CustomerStatus.ACTIVE);
        customer.setAssignedTo(lead.getAssignedTo() != null ? lead.getAssignedTo() : actorUser);
        customers.save(customer);

        lead.setStatus(LeadStatus.CONVERTED);
        lead.setConvertedCustomer(customer);
        lead.setConvertedAt(Instant.now());

        UUID dealId = null;
        if (request.deal() != null) {
            Deal deal = new Deal();
            deal.setTitle(request.deal().title().trim());
            deal.setAmount(request.deal().amount().setScale(2, RoundingMode.HALF_UP));
            deal.setCustomer(customer);
            deal.setCompany(company);
            deal.setStage(DealStage.NEW_OPPORTUNITY);
            deal.setProbability(DealStage.NEW_OPPORTUNITY.getDefaultProbability());
            deal.setPriority(lead.getPriority());
            deal.setSource(lead.getSource());
            deal.setExpectedCloseDate(request.deal().expectedCloseDate());
            deal.setAssignedTo(customer.getAssignedTo());
            deals.save(deal);
            dealId = deal.getId();
        }

        activity.record(ActivityType.CONVERSION, "Lead converted to customer " + customer.getFirstName() + " " + customer.getLastName(),
                null, actorUser, lead, customer, null, company);
        return new LeadDtos.ConvertResult(customer.getId(), dealId);
    }

    @Transactional(readOnly = true)
    public String exportCsv(CurrentUser actor, LeadDtos.ListQuery query) {
        List<List<String>> rows = leads.findAll(spec(actor, query), Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream().limit(EXPORT_LIMIT)
                .map(l -> Arrays.asList(
                        l.getFirstName(), l.getLastName(), l.getEmail(), l.getPhone(), l.getCompanyName(),
                        l.getJobTitle(), l.getSource().name(), l.getStatus().name(), l.getPriority().name(),
                        l.getEstimatedValue() == null ? "" : l.getEstimatedValue().toPlainString(),
                        l.getAssignedTo() == null ? "" : l.getAssignedTo().getFullName(),
                        l.getCreatedAt().toString()))
                .toList();
        return CsvUtil.build(EXPORT_HEADERS, rows);
    }

    public String importTemplate() {
        return CsvUtil.build(List.of("First Name", "Last Name", "Email", "Phone", "Company", "Job Title",
                        "Source", "Priority", "Estimated Value", "Notes"),
                List.of(Arrays.asList("Rahul", "Sharma", "rahul@example.com", "+919876543210", "Acme Technologies",
                        "Procurement Manager", "WEBSITE", "HIGH", "75000", "Requested a demo")));
    }

    @Transactional
    public LeadDtos.ImportResult importCsv(CurrentUser actor, MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Choose a CSV file to import");
        }
        String filename = Optional.ofNullable(file.getOriginalFilename()).orElse("").toLowerCase(Locale.ROOT);
        if (!filename.endsWith(".csv")) {
            throw ApiException.badRequest("Only .csv files are supported");
        }
        List<Map<String, String>> records = CsvUtil.toRecords(
                CsvUtil.parseRows(new String(file.getBytes(), StandardCharsets.UTF_8)));
        if (records.isEmpty()) {
            throw ApiException.badRequest("The file contains no data rows");
        }
        if (records.size() > props.csv().maxRows()) {
            throw ApiException.badRequest("Import is limited to " + props.csv().maxRows() + " rows per file");
        }
        if (!records.get(0).containsKey("firstname") || !records.get(0).containsKey("lastname")) {
            throw ApiException.badRequest("The file must include 'First Name' and 'Last Name' columns");
        }

        User actorUser = users.load(actor.id());
        User assignee = actor.isAdmin() ? null : actorUser;
        Set<String> seenEmails = new HashSet<>();
        List<LeadDtos.RowError> errors = new ArrayList<>();
        int imported = 0;
        for (int i = 0; i < records.size(); i++) {
            try {
                Lead lead = buildImportedLead(records.get(i), seenEmails);
                lead.setAssignedTo(assignee);
                leads.save(lead);
                imported++;
            } catch (ImportRowException e) {
                errors.add(new LeadDtos.RowError(i + 2, e.getMessage()));
            }
        }
        return new LeadDtos.ImportResult(imported, errors.size(), errors);
    }

    private Lead buildImportedLead(Map<String, String> row, Set<String> seenEmails) {
        String first = row.getOrDefault("firstname", "");
        String last = row.getOrDefault("lastname", "");
        if (first.isBlank()) throw new ImportRowException("First name is required");
        if (last.isBlank()) throw new ImportRowException("Last name is required");
        ensureLength(first, 80, "First name");
        ensureLength(last, 80, "Last name");

        String email = normalizeEmail(row.getOrDefault("email", ""));
        if (!email.isEmpty()) {
            if (!EMAIL.matcher(email).matches()) throw new ImportRowException("Invalid email address: " + email);
            ensureLength(email, 255, "Email");
            if (!seenEmails.add(email)) throw new ImportRowException("Duplicate email within this file: " + email);
            if (leads.existsByEmailIgnoreCaseAndArchivedAtIsNull(email)
                    || customers.existsByEmailIgnoreCaseAndArchivedAtIsNull(email)) {
                throw new ImportRowException("Email already exists in leads or customers: " + email);
            }
        }
        LeadSource source = parseEnum(row.get("source"), LeadSource.class, LeadSource.OTHER, "source");
        Priority priority = parseEnum(row.get("priority"), Priority.class, Priority.MEDIUM, "priority");
        BigDecimal value = null;
        String rawValue = row.getOrDefault("estimatedvalue", "");
        if (!rawValue.isBlank()) {
            try {
                value = new BigDecimal(rawValue.replace(",", ""));
            } catch (NumberFormatException e) {
                throw new ImportRowException("Estimated value must be a number");
            }
            if (value.signum() < 0) throw new ImportRowException("Estimated value cannot be negative");
        }
        Lead lead = new Lead();
        lead.setFirstName(first);
        lead.setLastName(last);
        lead.setEmail(email.isEmpty() ? null : email);
        lead.setPhone(blankToNull(row.get("phone")));
        lead.setCompanyName(blankToNull(row.get("company")));
        lead.setJobTitle(blankToNull(row.get("jobtitle")));
        lead.setSource(source);
        lead.setPriority(priority);
        lead.setEstimatedValue(value);
        lead.setNotes(blankToNull(row.get("notes")));
        lead.setStatus(LeadStatus.NEW);
        return lead;
    }

    private <E extends Enum<E>> E parseEnum(String raw, Class<E> type, E fallback, String field) {
        if (raw == null || raw.isBlank()) return fallback;
        String normalized = raw.trim().toUpperCase(Locale.ROOT).replace(' ', '_').replace('-', '_');
        try {
            return Enum.valueOf(type, normalized);
        } catch (IllegalArgumentException e) {
            throw new ImportRowException("Unknown " + field + ": " + raw);
        }
    }

    private static void ensureLength(String value, int max, String field) {
        if (value.length() > max) throw new ImportRowException(field + " must be at most " + max + " characters");
    }

    private void ensureUniqueEmail(String email, UUID leadId) {
        if (email == null) return;
        boolean leadExists = leadId == null
                ? leads.existsByEmailIgnoreCaseAndArchivedAtIsNull(email)
                : leads.existsByEmailIgnoreCaseAndArchivedAtIsNullAndIdNot(email, leadId);
        if (leadExists) throw ApiException.conflict("A lead with this email already exists");
        if (customers.existsByEmailIgnoreCaseAndArchivedAtIsNull(email)) {
            throw ApiException.conflict("A customer with this email already exists");
        }
    }

    private Company resolveCompany(String name) {
        if (name == null || name.isBlank()) return null;
        String trimmed = name.trim();
        return companies.findFirstByNameIgnoreCaseAndArchivedAtIsNull(trimmed).orElseGet(() -> {
            Company company = new Company();
            company.setName(trimmed);
            return companies.save(company);
        });
    }

    private Specification<Lead> spec(CurrentUser actor, LeadDtos.ListQuery q) {
        return (root, criteria, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (!actor.isAdmin()) {
                p.add(cb.equal(root.get("assignedTo").get("id"), actor.id()));
            }
            boolean archived = Boolean.TRUE.equals(q.archived());
            p.add(archived ? cb.isNotNull(root.get("archivedAt")) : cb.isNull(root.get("archivedAt")));
            if (q.q() != null && !q.q().isBlank()) {
                String like = "%" + q.q().trim().toLowerCase(Locale.ROOT) + "%";
                p.add(cb.or(
                        cb.like(cb.lower(root.get("firstName")), like),
                        cb.like(cb.lower(root.get("lastName")), like),
                        cb.like(cb.lower(root.get("email")), like),
                        cb.like(cb.lower(root.get("companyName")), like)));
            }
            if (q.status() != null) p.add(cb.equal(root.get("status"), q.status()));
            if (q.source() != null) p.add(cb.equal(root.get("source"), q.source()));
            if (q.priority() != null) p.add(cb.equal(root.get("priority"), q.priority()));
            if (q.assignedTo() != null) p.add(cb.equal(root.get("assignedTo").get("id"), q.assignedTo()));
            return cb.and(p.toArray(new Predicate[0]));
        };
    }

    private static String normalizeEmail(String email) {
        return email == null || email.isBlank() ? null : email.trim().toLowerCase(Locale.ROOT);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static class ImportRowException extends RuntimeException {
        ImportRowException(String message) {
            super(message);
        }
    }
}
