package com.clientflow.crm.service;

import com.clientflow.crm.dto.ActivityDtos;
import com.clientflow.crm.dto.CompanyDtos;
import com.clientflow.crm.dto.CustomerDtos;
import com.clientflow.crm.dto.DealDtos;
import com.clientflow.crm.dto.PageResponse;
import com.clientflow.crm.entity.Company;
import com.clientflow.crm.enums.DealStage;
import com.clientflow.crm.exception.ApiException;
import com.clientflow.crm.repository.CompanyRepository;
import com.clientflow.crm.repository.CustomerRepository;
import com.clientflow.crm.repository.DealRepository;
import com.clientflow.crm.security.AccessPolicy;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.util.Paging;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CompanyService {

    private static final Map<String, String> SORTS = Map.of("createdAt", "createdAt", "name", "name", "updatedAt", "updatedAt");

    private final CompanyRepository companies;
    private final CustomerRepository customers;
    private final DealRepository deals;
    private final ActivityService activity;
    private final AccessPolicy access;

    @Transactional(readOnly = true)
    public PageResponse<CompanyDtos.Response> list(String q, String industry, int page, int size, String sort) {
        Pageable pageable = Paging.of(page, size, sort, SORTS, "name");
        Specification<Company> spec = (root, criteria, cb) -> {
            List<Predicate> p = new ArrayList<>();
            p.add(cb.isNull(root.get("archivedAt")));
            if (q != null && !q.isBlank()) {
                String like = "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
                p.add(cb.or(cb.like(cb.lower(root.get("name")), like), cb.like(cb.lower(root.get("website")), like)));
            }
            if (industry != null && !industry.isBlank()) p.add(cb.equal(root.get("industry"), industry.trim()));
            return cb.and(p.toArray(new Predicate[0]));
        };
        return PageResponse.of(companies.findAll(spec, pageable), CompanyDtos.Response::from);
    }

    @Transactional(readOnly = true)
    public List<String> industries() {
        return companies.findByArchivedAtIsNull().stream()
                .map(Company::getIndustry).filter(i -> i != null && !i.isBlank()).distinct().sorted().toList();
    }

    @Transactional(readOnly = true)
    public CompanyDtos.Detail detail(CurrentUser actor, UUID id) {
        Company company = load(id);
        List<CustomerDtos.Summary> companyCustomers = customers.findByCompanyIdAndArchivedAtIsNull(id).stream()
                .filter(c -> access.canAccess(actor, c.getAssignedTo()))
                .map(CustomerDtos.Summary::from).toList();
        List<DealDtos.Summary> companyDeals = deals.findByCompanyId(id).stream()
                .filter(d -> access.canAccess(actor, d.getAssignedTo()))
                .map(DealDtos.Summary::from).toList();
        BigDecimal wonValue = deals.findByCompanyId(id).stream()
                .filter(d -> d.getStage() == DealStage.WON && access.canAccess(actor, d.getAssignedTo()))
                .map(d -> d.getAmount()).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CompanyDtos.Detail(CompanyDtos.Response.from(company), companyCustomers, companyDeals, wonValue,
                activity.timelineForCompany(id));
    }

    @Transactional
    public CompanyDtos.Response create(CompanyDtos.Request request) {
        String name = request.name().trim();
        if (companies.existsByNameIgnoreCaseAndArchivedAtIsNull(name)) {
            throw ApiException.conflict("A company with this name already exists");
        }
        Company company = new Company();
        apply(company, request);
        return CompanyDtos.Response.from(companies.save(company));
    }

    @Transactional
    public CompanyDtos.Response update(UUID id, CompanyDtos.Request request) {
        Company company = load(id);
        if (companies.existsByNameIgnoreCaseAndArchivedAtIsNullAndIdNot(request.name().trim(), id)) {
            throw ApiException.conflict("A company with this name already exists");
        }
        apply(company, request);
        return CompanyDtos.Response.from(company);
    }

    @Transactional
    public void archive(CurrentUser actor, UUID id) {
        access.requireAdmin(actor);
        load(id).setArchivedAt(Instant.now());
    }

    private Company load(UUID id) {
        return companies.findById(id).filter(c -> c.getArchivedAt() == null)
                .orElseThrow(() -> ApiException.notFound("Company not found"));
    }

    private static void apply(Company c, CompanyDtos.Request r) {
        c.setName(r.name().trim());
        c.setIndustry(blankToNull(r.industry()));
        c.setWebsite(blankToNull(r.website()));
        c.setEmail(blankToNull(r.email()));
        c.setPhone(blankToNull(r.phone()));
        c.setCompanySize(blankToNull(r.companySize()));
        c.setAddress(blankToNull(r.address()));
        c.setCity(blankToNull(r.city()));
        c.setState(blankToNull(r.state()));
        c.setCountry(blankToNull(r.country()));
        c.setDescription(blankToNull(r.description()));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
