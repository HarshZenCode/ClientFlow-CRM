package com.clientflow.crm.service;

import com.clientflow.crm.dto.PageResponse;
import com.clientflow.crm.dto.UserDtos;
import com.clientflow.crm.entity.RefreshToken;
import com.clientflow.crm.entity.User;
import com.clientflow.crm.enums.Role;
import com.clientflow.crm.exception.ApiException;
import com.clientflow.crm.repository.RefreshTokenRepository;
import com.clientflow.crm.repository.UserRepository;
import com.clientflow.crm.security.AccessPolicy;
import com.clientflow.crm.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class UserService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String TEMP_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";

    private final UserRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordEncoder encoder;
    private final AccessPolicy access;

    public UserService(UserRepository users, RefreshTokenRepository refreshTokens,
                       PasswordEncoder encoder, AccessPolicy access) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.encoder = encoder;
        this.access = access;
    }

    @Transactional(readOnly = true)
    public PageResponse<UserDtos.Response> list(CurrentUser actor, String q, int page, int size) {
        access.requireAdmin(actor);
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by("fullName"));
        String term = q == null ? "" : q.trim();
        Page<User> result = term.isEmpty()
                ? users.findAll(pageable)
                : users.findByFullNameContainingIgnoreCaseOrEmailContainingIgnoreCase(term, term, pageable);
        return PageResponse.of(result, UserDtos.Response::from);
    }

    @Transactional(readOnly = true)
    public List<UserDtos.Option> options() {
        return users.findByActiveTrueOrderByFullNameAsc().stream().map(UserDtos.Option::from).toList();
    }

    @Transactional
    public UserDtos.Response create(CurrentUser actor, UserDtos.CreateRequest request) {
        access.requireAdmin(actor);
        String email = normalizeEmail(request.email());
        if (users.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("A user with this email already exists");
        }
        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(blankToNull(request.phone()));
        user.setRole(request.role());
        user.setPasswordHash(encoder.encode(request.initialPassword()));
        return UserDtos.Response.from(users.save(user));
    }

    @Transactional
    public UserDtos.Response update(CurrentUser actor, UUID id, UserDtos.UpdateRequest request) {
        access.requireAdmin(actor);
        User user = load(id);
        boolean removesAdmin = user.getRole() == Role.ADMIN && user.isActive()
                && ((request.role() != null && request.role() != Role.ADMIN)
                    || Boolean.FALSE.equals(request.active()));
        if (removesAdmin) {
            ensureAnotherActiveAdmin();
        }
        if (request.email() != null) {
            String email = normalizeEmail(request.email());
            if (users.existsByEmailIgnoreCaseAndIdNot(email, id)) {
                throw ApiException.conflict("A user with this email already exists");
            }
            user.setEmail(email);
        }
        if (request.fullName() != null && !request.fullName().isBlank()) {
            user.setFullName(request.fullName().trim());
        }
        if (request.phone() != null) {
            user.setPhone(blankToNull(request.phone()));
        }
        if (request.role() != null) {
            user.setRole(request.role());
        }
        if (request.active() != null && request.active() != user.isActive()) {
            user.setActive(request.active());
            if (!user.isActive()) {
                user.setTokenVersion(user.getTokenVersion() + 1);
                revokeAllSessions(user);
            }
        }
        return UserDtos.Response.from(user);
    }

    @Transactional
    public UserDtos.TemporaryPassword resetPassword(CurrentUser actor, UUID id) {
        access.requireAdmin(actor);
        User user = load(id);
        String temporary = randomPassword();
        user.setPasswordHash(encoder.encode(temporary));
        user.setTokenVersion(user.getTokenVersion() + 1);
        revokeAllSessions(user);
        return new UserDtos.TemporaryPassword(user.getId(), temporary,
                "Share this password securely. It is shown only once and the user's sessions have been signed out.");
    }

    @Transactional
    public UserDtos.Response updateProfile(CurrentUser actor, UserDtos.ProfileRequest request) {
        User user = load(actor.id());
        String email = normalizeEmail(request.email());
        if (users.existsByEmailIgnoreCaseAndIdNot(email, user.getId())) {
            throw ApiException.conflict("A user with this email already exists");
        }
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(blankToNull(request.phone()));
        return UserDtos.Response.from(user);
    }

    /** Resolves an assignee respecting scope: representatives may only assign records to themselves. */
    @Transactional(readOnly = true)
    public User resolveAssignee(CurrentUser actor, UUID requestedId) {
        if (!actor.isAdmin()) {
            if (requestedId != null && !requestedId.equals(actor.id())) {
                throw ApiException.forbidden("Sales representatives can only assign records to themselves");
            }
            return loadActive(actor.id());
        }
        return requestedId == null ? null : loadActive(requestedId);
    }

    @Transactional(readOnly = true)
    public User loadActive(UUID id) {
        return users.findById(id).filter(User::isActive)
                .orElseThrow(() -> ApiException.badRequest("The selected user does not exist or is inactive"));
    }

    @Transactional(readOnly = true)
    public User load(UUID id) {
        return users.findById(id).orElseThrow(() -> ApiException.notFound("User not found"));
    }

    /** Revokes all outstanding refresh tokens for the user. */
    @Transactional
    public void revokeAllSessions(User user) {
        Instant now = Instant.now();
        for (RefreshToken token : refreshTokens.findByUserAndRevokedAtIsNull(user)) {
            token.setRevokedAt(now);
        }
    }

    private void ensureAnotherActiveAdmin() {
        if (users.countByRoleAndActiveTrue(Role.ADMIN) <= 1) {
            throw ApiException.conflict("At least one active administrator must remain in the system");
        }
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static String randomPassword() {
        StringBuilder sb = new StringBuilder(14);
        for (int i = 0; i < 14; i++) {
            sb.append(TEMP_CHARS.charAt(RANDOM.nextInt(TEMP_CHARS.length())));
        }
        return sb.toString();
    }
}
