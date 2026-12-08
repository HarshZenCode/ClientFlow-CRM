package com.clientflow.crm.seed;

import com.clientflow.crm.config.AppProperties;
import com.clientflow.crm.entity.Activity;
import com.clientflow.crm.entity.Company;
import com.clientflow.crm.entity.Customer;
import com.clientflow.crm.entity.Deal;
import com.clientflow.crm.entity.Lead;
import com.clientflow.crm.entity.Note;
import com.clientflow.crm.entity.Task;
import com.clientflow.crm.entity.User;
import com.clientflow.crm.enums.ActivityType;
import com.clientflow.crm.enums.CustomerStatus;
import com.clientflow.crm.enums.DealStage;
import com.clientflow.crm.enums.LeadSource;
import com.clientflow.crm.enums.LeadStatus;
import com.clientflow.crm.enums.Priority;
import com.clientflow.crm.enums.Role;
import com.clientflow.crm.enums.TaskStatus;
import com.clientflow.crm.repository.ActivityRepository;
import com.clientflow.crm.repository.CompanyRepository;
import com.clientflow.crm.repository.CustomerRepository;
import com.clientflow.crm.repository.DealRepository;
import com.clientflow.crm.repository.LeadRepository;
import com.clientflow.crm.repository.NoteRepository;
import com.clientflow.crm.repository.TaskRepository;
import com.clientflow.crm.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;

/**
 * Development-only sample data. Runs only when app.seed.enabled=true and the users table is empty,
 * so it never overwrites user-created records. Passwords come from configuration, not source code.
 */
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "app.seed", name = "enabled", havingValue = "true")
public class DevDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    private final AppProperties props;
    private final UserRepository users;
    private final CompanyRepository companies;
    private final CustomerRepository customers;
    private final LeadRepository leads;
    private final DealRepository deals;
    private final TaskRepository tasks;
    private final ActivityRepository activities;
    private final NoteRepository notes;
    private final PasswordEncoder encoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        boolean emptyDatabase = users.count() == 0;
        ensureAdmin();
        if (!emptyDatabase) {
            log.info("Sample data skipped: users already exist");
            return;
        }
        String password = props.seed().password();
        if (password == null || password.isBlank()) {
            log.warn("Seed skipped: SEED_PASSWORD is not set");
            return;
        }
        LocalDate today = LocalDate.now(ZoneOffset.UTC);

        User admin = user("Aditi Verma", "admin@clientflow.local", Role.ADMIN, password);
        User rahul = user("Rahul Sharma", "rahul.sharma@clientflow.local", Role.SALES_REP, password);
        User priya = user("Priya Nair", "priya.nair@clientflow.local", Role.SALES_REP, password);

        Company acme = company("Acme Technologies", "Software", "https://acme.example.com", "51-200", "Bengaluru", "India");
        Company nimbus = company("Nimbus Logistics", "Logistics", "https://nimbus.example.com", "201-1000", "Gurugram", "India");
        Company brightleaf = company("Brightleaf Health", "Healthcare", "https://brightleaf.example.com", "11-50", "Pune", "India");

        Customer rajeev = customer("Rajeev", "Mehta", "rajeev.mehta@acme.example.com", "Engineering Director", acme, rahul);
        Customer sneha = customer("Sneha", "Kapoor", "sneha.kapoor@nimbus.example.com", "Operations Head", nimbus, priya);

        lead("Vikram", "Singh", "vikram.singh@example.com", "Acme Technologies", LeadSource.WEBSITE, LeadStatus.NEW, Priority.HIGH, "95000", rahul, today.plusDays(2));
        lead("Ananya", "Iyer", "ananya.iyer@example.com", "Nimbus Logistics", LeadSource.REFERRAL, LeadStatus.CONTACTED, Priority.MEDIUM, "42000", priya, today.plusDays(5));
        lead("Karan", "Joshi", "karan.joshi@example.com", "Brightleaf Health", LeadSource.COLD_CALL, LeadStatus.QUALIFIED, Priority.HIGH, "120000", rahul, today.minusDays(1));
        lead("Meera", "Desai", "meera.desai@example.com", "Startup Labs", LeadSource.SOCIAL_MEDIA, LeadStatus.LOST, Priority.LOW, "18000", priya, null);
        lead("Arjun", "Rao", null, "Freelance", LeadSource.ADVERTISEMENT, LeadStatus.UNQUALIFIED, Priority.LOW, null, rahul, null);
        lead("Pooja", "Gupta", "pooja.gupta@example.com", "Acme Technologies", LeadSource.EMAIL, LeadStatus.NEW, Priority.MEDIUM, "27500", priya, today.plusDays(7));

        Deal negotiation = deal("Acme platform licence", rajeev.getCompany(), rajeev, "240000", DealStage.NEGOTIATION, 75, rahul, LeadSource.REFERRAL, today.plusDays(20), null);
        deal("Nimbus fleet analytics rollout", nimbus, sneha, "185000", DealStage.PROPOSAL, 50, priya, LeadSource.WEBSITE, today.plusDays(35), null);
        Deal won = deal("Acme onboarding services", acme, rajeev, "60000", DealStage.WON, 100, rahul, LeadSource.REFERRAL, today.minusDays(3), today.minusDays(3));
        won.setActualCloseDate(today.minusDays(3));
        Deal lost = deal("Brightleaf pilot", brightleaf, null, "35000", DealStage.LOST, 0, priya, LeadSource.COLD_CALL, today.minusDays(10), today.minusDays(10));
        lost.setLostReason("Budget frozen until next fiscal year");
        deal("Nimbus support retainer", nimbus, sneha, "24000", DealStage.NEW_OPPORTUNITY, 10, priya, LeadSource.EMAIL, today.plusDays(60), null);

        task("Send revised licence proposal", rahul, rajeev, negotiation, today.minusDays(2), Priority.HIGH, TaskStatus.PENDING);
        task("Prepare fleet analytics demo", priya, sneha, null, today.plusDays(3), Priority.MEDIUM, TaskStatus.IN_PROGRESS);
        task("Follow up with Karan Joshi on qualification notes", rahul, null, null, today.plusDays(1), Priority.HIGH, TaskStatus.PENDING);
        task("Quarterly account review", admin, null, null, today.plusDays(14), Priority.LOW, TaskStatus.PENDING);

        activity(ActivityType.MEETING, "Requirements workshop with Acme", "Covered SSO and reporting needs.", rahul, rajeev.getCompany(), rajeev, negotiation);
        activity(ActivityType.CALL, "Intro call with Sneha Kapoor", "Discussed fleet telemetry use cases.", priya, null, sneha, null);
        activity(ActivityType.EMAIL, "Sent pricing overview to Vikram Singh", null, rahul, null, null, null);

        Note note = new Note();
        note.setContent("Rajeev prefers annual billing and wants a volume discount above 50 seats.");
        note.setAuthor(rahul);
        note.setCustomer(rajeev);
        notes.save(note);

        log.info("Seeded development data: 3 users, 3 companies, 2 customers, 6 leads, 6 deals, 4 tasks");
        log.info("Development sign-in: admin@clientflow.local (password from SEED_PASSWORD)");
    }

    /** Creates the administrator account from configuration if it does not exist yet. Never changes an existing password. */
    private void ensureAdmin() {
        String email = props.seed().adminEmail();
        String password = props.seed().adminPassword();
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            return;
        }
        String normalized = email.trim().toLowerCase(java.util.Locale.ROOT);
        if (users.existsByEmailIgnoreCase(normalized)) {
            return;
        }
        User admin = new User();
        admin.setFullName("Administrator");
        admin.setEmail(normalized);
        admin.setRole(Role.ADMIN);
        admin.setPasswordHash(encoder.encode(password));
        users.save(admin);
        log.info("Development administrator account created: {}", normalized);
    }

    private User user(String name, String email, Role role, String password) {
        User u = new User();
        u.setFullName(name);
        u.setEmail(email);
        u.setRole(role);
        u.setPasswordHash(encoder.encode(password));
        return users.save(u);
    }

    private Company company(String name, String industry, String website, String size, String city, String country) {
        Company c = new Company();
        c.setName(name);
        c.setIndustry(industry);
        c.setWebsite(website);
        c.setCompanySize(size);
        c.setCity(city);
        c.setCountry(country);
        return companies.save(c);
    }

    private Customer customer(String first, String last, String email, String title, Company company, User owner) {
        Customer c = new Customer();
        c.setFirstName(first);
        c.setLastName(last);
        c.setEmail(email);
        c.setJobTitle(title);
        c.setCompany(company);
        c.setStatus(CustomerStatus.ACTIVE);
        c.setAssignedTo(owner);
        return customers.save(c);
    }

    private void lead(String first, String last, String email, String company, LeadSource source, LeadStatus status,
                      Priority priority, String value, User owner, LocalDate followUp) {
        Lead l = new Lead();
        l.setFirstName(first);
        l.setLastName(last);
        l.setEmail(email);
        l.setCompanyName(company);
        l.setSource(source);
        l.setStatus(status);
        l.setPriority(priority);
        l.setEstimatedValue(value == null ? null : new BigDecimal(value));
        l.setAssignedTo(owner);
        l.setNextFollowUpDate(followUp);
        leads.save(l);
    }

    private Deal deal(String title, Company company, Customer customer, String amount, DealStage stage, int probability,
                      User owner, LeadSource source, LocalDate expectedClose, LocalDate closedOn) {
        Deal d = new Deal();
        d.setTitle(title);
        d.setCompany(company);
        d.setCustomer(customer);
        d.setAmount(new BigDecimal(amount));
        d.setStage(stage);
        d.setProbability(probability);
        d.setPriority(Priority.MEDIUM);
        d.setSource(source);
        d.setAssignedTo(owner);
        d.setExpectedCloseDate(expectedClose);
        d.setActualCloseDate(closedOn);
        return deals.save(d);
    }

    private void task(String title, User owner, Customer customer, Deal deal, LocalDate due, Priority priority, TaskStatus status) {
        Task t = new Task();
        t.setTitle(title);
        t.setAssignedTo(owner);
        t.setCustomer(customer);
        t.setDeal(deal);
        t.setDueDate(due);
        t.setPriority(priority);
        t.setStatus(status);
        tasks.save(t);
    }

    private void activity(ActivityType type, String title, String description, User by, Company company,
                          Customer customer, Deal deal) {
        Activity a = new Activity();
        a.setType(type);
        a.setTitle(title);
        a.setDescription(description);
        a.setPerformedBy(by);
        a.setCompany(company);
        a.setCustomer(customer);
        a.setDeal(deal);
        a.setOccurredAt(Instant.now().minus(2, ChronoUnit.DAYS));
        activities.save(a);
    }
}
