package com.clientflow.crm.service;

import com.clientflow.crm.dto.SearchDtos;
import com.clientflow.crm.entity.Company;
import com.clientflow.crm.entity.Customer;
import com.clientflow.crm.entity.Deal;
import com.clientflow.crm.entity.Lead;
import com.clientflow.crm.repository.CompanyRepository;
import com.clientflow.crm.security.AccessPolicy;
import com.clientflow.crm.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Global search across records the current user is allowed to see. */
@Service
@RequiredArgsConstructor
public class SearchService {

    private static final int PER_TYPE = 8;

    private final AccessPolicy access;
    private final CompanyRepository companies;

    @Transactional(readOnly = true)
    public List<SearchDtos.Hit> search(CurrentUser actor, String query) {
        String term = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        if (term.length() < 2) {
            return List.of();
        }
        List<SearchDtos.Hit> hits = new ArrayList<>();
        access.visibleLeads(actor).stream()
                .filter(l -> matches(term, l.getFirstName(), l.getLastName(), l.getEmail(), l.getCompanyName()))
                .limit(PER_TYPE).map(SearchService::leadHit).forEach(hits::add);
        access.visibleCustomers(actor).stream()
                .filter(c -> matches(term, c.getFirstName(), c.getLastName(), c.getEmail()))
                .limit(PER_TYPE).map(SearchService::customerHit).forEach(hits::add);
        access.visibleDeals(actor).stream()
                .filter(d -> matches(term, d.getTitle()))
                .limit(PER_TYPE).map(SearchService::dealHit).forEach(hits::add);
        companies.findByArchivedAtIsNull().stream()
                .filter(c -> matches(term, c.getName(), c.getWebsite()))
                .limit(PER_TYPE).map(SearchService::companyHit).forEach(hits::add);
        return hits;
    }

    private static boolean matches(String term, String... fields) {
        for (String f : fields) {
            if (f != null && f.toLowerCase(Locale.ROOT).contains(term)) return true;
        }
        return false;
    }

    private static SearchDtos.Hit leadHit(Lead l) {
        return new SearchDtos.Hit("LEAD", l.getId(), l.getFirstName() + " " + l.getLastName(),
                l.getCompanyName(), "/leads/" + l.getId());
    }

    private static SearchDtos.Hit customerHit(Customer c) {
        return new SearchDtos.Hit("CUSTOMER", c.getId(), c.getFirstName() + " " + c.getLastName(),
                c.getEmail(), "/customers/" + c.getId());
    }

    private static SearchDtos.Hit dealHit(Deal d) {
        return new SearchDtos.Hit("DEAL", d.getId(), d.getTitle(), d.getStage().name().replace('_', ' '), "/deals");
    }

    private static SearchDtos.Hit companyHit(Company c) {
        return new SearchDtos.Hit("COMPANY", c.getId(), c.getName(), c.getIndustry(), "/companies/" + c.getId());
    }
}
