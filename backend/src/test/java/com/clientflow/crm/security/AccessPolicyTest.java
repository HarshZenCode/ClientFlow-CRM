package com.clientflow.crm.security;

import com.clientflow.crm.entity.User;
import com.clientflow.crm.enums.Role;
import com.clientflow.crm.exception.ApiException;
import com.clientflow.crm.repository.CompanyRepository;
import com.clientflow.crm.repository.CustomerRepository;
import com.clientflow.crm.repository.DealRepository;
import com.clientflow.crm.repository.LeadRepository;
import com.clientflow.crm.repository.TaskRepository;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

class AccessPolicyTest {

    private final AccessPolicy policy = new AccessPolicy(
            mock(LeadRepository.class), mock(CustomerRepository.class), mock(DealRepository.class),
            mock(TaskRepository.class), mock(CompanyRepository.class));

    private static User owner(UUID id) {
        User u = new User();
        try {
            var field = User.class.getSuperclass().getDeclaredField("id");
            field.setAccessible(true);
            field.set(u, id);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
        u.setRole(Role.SALES_REP);
        return u;
    }

    @Test
    void administratorCanAccessAnyRecord() {
        CurrentUser admin = new CurrentUser(UUID.randomUUID(), "a@x.com", "Admin", Role.ADMIN);
        assertTrue(policy.canAccess(admin, owner(UUID.randomUUID())));
        assertTrue(policy.canAccess(admin, null));
    }

    @Test
    void representativeCannotAccessRecordAssignedToSomeoneElse() {
        CurrentUser rep = new CurrentUser(UUID.randomUUID(), "r@x.com", "Rep", Role.SALES_REP);
        assertFalse(policy.canAccess(rep, owner(UUID.randomUUID())));
        assertThrows(ApiException.class, () -> policy.requireAccess(rep, owner(UUID.randomUUID())));
    }

    @Test
    void representativeCanAccessOwnRecordButNotUnassignedOnes() {
        UUID id = UUID.randomUUID();
        CurrentUser rep = new CurrentUser(id, "r@x.com", "Rep", Role.SALES_REP);
        assertTrue(policy.canAccess(rep, owner(id)));
        assertFalse(policy.canAccess(rep, null));
    }

    @Test
    void onlyAdministratorsPassAdminChecks() {
        CurrentUser rep = new CurrentUser(UUID.randomUUID(), "r@x.com", "Rep", Role.SALES_REP);
        assertThrows(ApiException.class, () -> policy.requireAdmin(rep));
    }
}
