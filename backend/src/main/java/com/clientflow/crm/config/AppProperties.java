package com.clientflow.crm.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "app")
public record AppProperties(Jwt jwt, CookieSettings cookie, Cors cors, Seed seed, Csv csv) {

    public record Jwt(String secret, long accessTokenMinutes, long refreshTokenDays) {}

    public record CookieSettings(boolean secure) {}

    public record Cors(List<String> allowedOrigins) {}

    public record Seed(boolean enabled, String password, String adminEmail, String adminPassword) {}

    public record Csv(int maxRows) {}
}
