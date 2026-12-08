package com.clientflow.crm.service;

import com.clientflow.crm.config.AppProperties;
import com.clientflow.crm.dto.LeadDtos;
import com.clientflow.crm.entity.Customer;
import com.clientflow.crm.entity.Lead;
import com.clientflow.crm.entity.User;
import com.clientflow.crm.enums.LeadStatus;
import com.clientflow.crm.enums.Role;
import com.clientflow.crm.exception.ApiException;
import com.clientflow.crm.repository.CompanyRepository;
import com.clientflow.crm.repository.CustomerRepository;
import com.clientflow.crm.repository.DealRepository;
import com.clientflow.crm.repository.LeadRepository;
import com.clientflow.crm.repository.TaskRepository;
import com.clientflow.crm.security.AccessPolicy;
import com.clientflow.crm.security.CurrentUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.io.IOException;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LeadServiceTest {

    @Mock LeadRepository leads;
    @Mock CustomerRepository customers;
    @Mock CompanyRepository companies;
    @Mock DealRepository deals;
    @Mock TaskRepository tasks;
    @Mock UserService users;
    @Mock ActivityService activity;
    @Mock AccessPolicy access;
    @Mock AppProperties props;
    @InjectMocks LeadService service;

    private final CurrentUser admin = new CurrentUser(UUID.randomUUID(), "admin@x.com", "Admin", Role.ADMIN);
    private final User adminUser = new User();

    @BeforeEach
    void setUp() {
        adminUser.setFullName("Admin");
        adminUser.setRole(Role.ADMIN);
        lenient().when(users.load(admin.id())).thenReturn(adminUser);
        lenient().when(customers.save(any(Customer.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    private Lead lead(LeadStatus status, String email) {
        Lead lead = new Lead();
        lead.setFirstName("Karan");
        lead.setLastName("Joshi");
        lead.setEmail(email);
        lead.setStatus(status);
        return lead;
    }

    private LeadDtos.ConvertRequest convertRequest(boolean force) {
        return new LeadDtos.ConvertRequest(force, null);
    }

    @Test
    void convertsQualifiedLeadIntoCustomerAndMarksLeadConverted() {
        Lead lead = lead(LeadStatus.QUALIFIED, "karan@example.com");
        UUID id = UUID.randomUUID();
        when(access.loadLead(admin, id)).thenReturn(lead);
        when(customers.existsByEmailIgnoreCaseAndArchivedAtIsNull("karan@example.com")).thenReturn(false);

        LeadDtos.ConvertResult result = service.convert(admin, id, convertRequest(false));

        assertEquals(LeadStatus.CONVERTED, lead.getStatus());
        assertNotNull(lead.getConvertedCustomer());
        assertNotNull(lead.getConvertedAt());
        assertEquals(lead.getConvertedCustomer().getId(), result.customerId());
        assertEquals(null, result.dealId());
        verify(activity).record(any(), any(), any(), any(), any(), any(), any(), any());
    }

    @Test
    void rejectsConversionOfUnqualifiedLead() {
        Lead lead = lead(LeadStatus.NEW, null);
        UUID id = UUID.randomUUID();
        when(access.loadLead(admin, id)).thenReturn(lead);

        ApiException ex = assertThrows(ApiException.class, () -> service.convert(admin, id, convertRequest(false)));
        assertEquals("Only qualified leads can be converted", ex.getMessage());
    }

    @Test
    void preventsConvertingTheSameLeadTwice() {
        Lead lead = lead(LeadStatus.CONVERTED, "karan@example.com");
        lead.setConvertedCustomer(new Customer());
        UUID id = UUID.randomUUID();
        when(access.loadLead(admin, id)).thenReturn(lead);

        ApiException ex = assertThrows(ApiException.class, () -> service.convert(admin, id, convertRequest(false)));
        assertEquals(409, ex.getStatus().value());
    }

    @Test
    void detectsDuplicateCustomerEmailBeforeConversion() {
        Lead lead = lead(LeadStatus.QUALIFIED, "karan@example.com");
        UUID id = UUID.randomUUID();
        when(access.loadLead(admin, id)).thenReturn(lead);
        when(customers.existsByEmailIgnoreCaseAndArchivedAtIsNull("karan@example.com")).thenReturn(true);

        ApiException ex = assertThrows(ApiException.class, () -> service.convert(admin, id, convertRequest(false)));
        assertEquals(409, ex.getStatus().value());
        assertEquals(LeadStatus.QUALIFIED, lead.getStatus());
    }

    @Test
    void forceFlagAllowsConversionDespiteDuplicateEmail() {
        Lead lead = lead(LeadStatus.QUALIFIED, "karan@example.com");
        UUID id = UUID.randomUUID();
        when(access.loadLead(admin, id)).thenReturn(lead);

        service.convert(admin, id, convertRequest(true));

        assertEquals(LeadStatus.CONVERTED, lead.getStatus());
    }

    @Test
    void importReportsRowLevelErrorsAndImportsValidRows() throws IOException {
        when(props.csv()).thenReturn(new AppProperties.Csv(500));
        when(users.load(admin.id())).thenReturn(adminUser);
        String csv = "First Name,Last Name,Email,Source,Priority\n"
                + "Asha,Rao,asha@example.com,WEBSITE,HIGH\n"
                + ",Missing,missing@example.com,WEBSITE,LOW\n";
        MockMultipartFile file = new MockMultipartFile("file", "leads.csv", "text/csv", csv.getBytes());

        LeadDtos.ImportResult result = service.importCsv(admin, file);

        assertEquals(1, result.imported());
        assertEquals(1, result.rejected());
        assertEquals(3, result.errors().get(0).row());
        assertEquals("First name is required", result.errors().get(0).message());
    }

    @Test
    void importRejectsNonCsvFiles() {
        MockMultipartFile file = new MockMultipartFile("file", "leads.xlsx", "application/vnd.ms-excel", new byte[]{1});
        assertThrows(ApiException.class, () -> service.importCsv(admin, file));
    }
}
