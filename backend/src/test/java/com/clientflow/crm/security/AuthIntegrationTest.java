package com.clientflow.crm.security;

import com.clientflow.crm.entity.User;
import com.clientflow.crm.enums.Role;
import com.clientflow.crm.repository.RefreshTokenRepository;
import com.clientflow.crm.repository.UserRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AuthIntegrationTest {

    private static final String PASSWORD = "Sample!Password1";

    @Autowired MockMvc mvc;
    @Autowired UserRepository users;
    @Autowired RefreshTokenRepository refreshTokens;
    @Autowired PasswordEncoder encoder;

    @BeforeEach
    void seedUser() {
        if (users.findByEmailIgnoreCase("tester@clientflow.local").isEmpty()) {
            User u = new User();
            u.setFullName("Test Admin");
            u.setEmail("tester@clientflow.local");
            u.setRole(Role.ADMIN);
            u.setPasswordHash(encoder.encode(PASSWORD));
            users.save(u);
        }
    }

    @Test
    void protectedEndpointRejectsAnonymousRequests() throws Exception {
        mvc.perform(get("/api/v1/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void wrongPasswordIsRejectedWithoutDetail() throws Exception {
        mvc.perform(post("/api/v1/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"tester@clientflow.local\",\"password\":\"wrong-password\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid email or password"));
    }

    @Test
    void loginIssuesHttpOnlyCookiesAndCurrentUserIsReturned() throws Exception {
        MvcResult login = mvc.perform(post("/api/v1/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"tester@clientflow.local\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("ADMIN"))
                .andReturn();

        Cookie access = login.getResponse().getCookie("CF_ACCESS");
        assertNotNull(access);
        assertTrue(access.isHttpOnly());

        mvc.perform(get("/api/v1/auth/me").cookie(access))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("tester@clientflow.local"))
                .andExpect(jsonPath("$.data.passwordHash").doesNotExist());
    }

    @Test
    void refreshRotatesTokenAndReuseOfOldTokenIsRejected() throws Exception {
        MvcResult login = mvc.perform(post("/api/v1/auth/login").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"tester@clientflow.local\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk()).andReturn();
        Cookie firstRefresh = login.getResponse().getCookie("CF_REFRESH");
        assertNotNull(firstRefresh);

        mvc.perform(post("/api/v1/auth/refresh").with(csrf()).cookie(firstRefresh))
                .andExpect(status().isOk());

        mvc.perform(post("/api/v1/auth/refresh").with(csrf()).cookie(firstRefresh))
                .andExpect(status().isUnauthorized());
    }
}
