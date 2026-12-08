package com.clientflow.crm.service;

import com.clientflow.crm.dto.AuthDtos;
import com.clientflow.crm.dto.UserDtos;
import com.clientflow.crm.config.AppProperties;
import com.clientflow.crm.entity.RefreshToken;
import com.clientflow.crm.entity.User;
import com.clientflow.crm.exception.ApiException;
import com.clientflow.crm.repository.RefreshTokenRepository;
import com.clientflow.crm.repository.UserRepository;
import com.clientflow.crm.security.AuthCookies;
import com.clientflow.crm.security.CurrentUser;
import com.clientflow.crm.security.JwtService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;

@Service
public class AuthService {

    private static final String SESSION_EXPIRED = "Your session has expired. Please sign in again.";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final JwtService jwtService;
    private final PasswordEncoder encoder;
    private final AuthCookies cookies;
    private final AppProperties props;
    private final UserService userService;

    public AuthService(UserRepository users, RefreshTokenRepository refreshTokens, JwtService jwtService,
                       PasswordEncoder encoder, AuthCookies cookies, AppProperties props, UserService userService) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.jwtService = jwtService;
        this.encoder = encoder;
        this.cookies = cookies;
        this.props = props;
        this.userService = userService;
    }

    @Transactional
    public UserDtos.Response login(AuthDtos.LoginRequest request, HttpServletResponse response) {
        User user = users.findByEmailIgnoreCase(request.email().trim().toLowerCase(Locale.ROOT))
                .orElse(null);
        if (user == null || !encoder.matches(request.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Invalid email or password");
        }
        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "This account has been deactivated");
        }
        issueSession(user, response);
        return UserDtos.Response.from(user);
    }

    /** Rotates the refresh token. Presenting an already-revoked token revokes every session of that user. */
    @Transactional(noRollbackFor = ApiException.class)
    public UserDtos.Response refresh(String rawRefreshToken, HttpServletResponse response) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw ApiException.unauthorized(SESSION_EXPIRED);
        }
        RefreshToken current = refreshTokens.findByTokenHash(sha256(rawRefreshToken))
                .orElseThrow(() -> ApiException.unauthorized(SESSION_EXPIRED));
        User user = current.getUser();
        if (current.getRevokedAt() != null) {
            userService.revokeAllSessions(user);
            user.setTokenVersion(user.getTokenVersion() + 1);
            cookies.clear(response);
            throw ApiException.unauthorized(SESSION_EXPIRED);
        }
        if (current.getExpiresAt().isBefore(Instant.now()) || !user.isActive()) {
            current.setRevokedAt(Instant.now());
            cookies.clear(response);
            throw ApiException.unauthorized(SESSION_EXPIRED);
        }
        current.setRevokedAt(Instant.now());
        issueSession(user, response);
        return UserDtos.Response.from(user);
    }

    @Transactional
    public void logout(String rawRefreshToken, HttpServletResponse response) {
        if (rawRefreshToken != null && !rawRefreshToken.isBlank()) {
            refreshTokens.findByTokenHash(sha256(rawRefreshToken)).ifPresent(t -> t.setRevokedAt(Instant.now()));
        }
        cookies.clear(response);
    }

    @Transactional(readOnly = true)
    public UserDtos.Response me(CurrentUser actor) {
        return UserDtos.Response.from(users.findById(actor.id())
                .orElseThrow(() -> ApiException.unauthorized(SESSION_EXPIRED)));
    }

    @Transactional
    public void changePassword(CurrentUser actor, AuthDtos.ChangePasswordRequest request, HttpServletResponse response) {
        User user = users.findById(actor.id()).orElseThrow(() -> ApiException.unauthorized(SESSION_EXPIRED));
        if (!encoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("The current password is incorrect");
        }
        if (encoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("The new password must be different from the current password");
        }
        user.setPasswordHash(encoder.encode(request.newPassword()));
        user.setTokenVersion(user.getTokenVersion() + 1);
        userService.revokeAllSessions(user);
        issueSession(user, response);
    }

    private void issueSession(User user, HttpServletResponse response) {
        cookies.writeAccess(response, jwtService.createAccessToken(user), jwtService.accessTokenSeconds());
        String rawToken = newRefreshToken();
        RefreshToken token = new RefreshToken();
        token.setUser(user);
        token.setTokenHash(sha256(rawToken));
        token.setExpiresAt(Instant.now().plus(props.jwt().refreshTokenDays(), ChronoUnit.DAYS));
        refreshTokens.save(token);
        cookies.writeRefresh(response, rawToken, props.jwt().refreshTokenDays() * 86_400L);
    }

    private static String newRefreshToken() {
        byte[] bytes = new byte[48];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    static String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
