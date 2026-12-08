package com.clientflow.crm.security;

import com.clientflow.crm.entity.Company;
import com.clientflow.crm.entity.Customer;
import com.clientflow.crm.entity.Deal;
import com.clientflow.crm.entity.Lead;
import com.clientflow.crm.entity.Task;
import com.clientflow.crm.entity.User;
import com.clientflow.crm.exception.ApiException;
import com.clientflow.crm.repository.CompanyRepository;
import com.clientflow.crm.repository.CustomerRepository;
import com.clientflow.crm.repository.DealRepository;
import com.clientflow.crm.repository.LeadRepository;
import com.clientflow.crm.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

/**
 * Central ownership rules. Administrators see everything; sales representatives only see records
 * assigned to them. Companies are shared workspace records visible to all authenticated users.
 */
@Component
@RequiredArgsConstructor
public class AccessPolicy {

    private final LeadRepository leads;
    private final CustomerRepository customers;
    private final DealRepository deals;
    private final TaskRepository tasks;
    private final CompanyRepository companies;

    public void requireAdmin(CurrentUser user) {
        if (!user.isAdmin()) {
            throw ApiException.forbidden("Administrator access is required for this action");
        }
    }

    public boolean canAccess(CurrentUser user, User owner) {
        return user.isAdmin() || (owner != null && owner.getId().equals(user.id()));
    }

    public void requireAccess(CurrentUser user, User owner) {
        if (!canAccess(user, owner)) {
            throw ApiException.forbidden("You do not have access to this record");
        }
    }

    public Lead loadLead(CurrentUser user, UUID id) {
        Lead lead = leads.findById(id).orElseThrow(() -> ApiException.notFound("Lead not found"));
        requireAccess(user, lead.getAssignedTo());
        return lead;
    }

    public Customer loadCustomer(CurrentUser user, UUID id) {
        Customer customer = customers.findById(id).orElseThrow(() -> ApiException.notFound("Customer not found"));
        requireAccess(user, customer.getAssignedTo());
        return customer;
    }

    public Deal loadDeal(CurrentUser user, UUID id) {
        Deal deal = deals.findById(id).orElseThrow(() -> ApiException.notFound("Deal not found"));
        requireAccess(user, deal.getAssignedTo());
        return deal;
    }

    public Task loadTask(CurrentUser user, UUID id) {
        Task task = tasks.findById(id).orElseThrow(() -> ApiException.notFound("Task not found"));
        requireAccess(user, task.getAssignedTo());
        return task;
    }

    public Company loadCompany(UUID id) {
        return companies.findById(id)
                .filter(c -> c.getArchivedAt() == null)
                .orElseThrow(() -> ApiException.badRequest("The selected company does not exist"));
    }

    public List<Lead> visibleLeads(CurrentUser user) {
        return user.isAdmin() ? leads.findByArchivedAtIsNull() : leads.findByAssignedToIdAndArchivedAtIsNull(user.id());
    }

    public List<Customer> visibleCustomers(CurrentUser user) {
        return user.isAdmin() ? customers.findByArchivedAtIsNull() : customers.findByAssignedToIdAndArchivedAtIsNull(user.id());
    }

    public List<Deal> visibleDeals(CurrentUser user) {
        return user.isAdmin() ? deals.findAll() : deals.findByAssignedToId(user.id());
    }

    public List<Task> visibleTasks(CurrentUser user) {
        return user.isAdmin() ? tasks.findByArchivedAtIsNull() : tasks.findByAssignedToIdAndArchivedAtIsNull(user.id());
    }
}
