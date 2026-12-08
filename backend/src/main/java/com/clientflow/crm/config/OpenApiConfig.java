package com.clientflow.crm.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI clientFlowOpenApi() {
        String description = """
                ClientFlow CRM REST API (v1).

                **Authentication:** sign in with `POST /api/v1/auth/login`. The server sets HttpOnly cookies
                (`CF_ACCESS`, `CF_REFRESH`); Swagger UI sends them automatically for same-origin requests.

                **CSRF:** every state-changing request needs the `X-XSRF-TOKEN` header. Copy the value of the
                `XSRF-TOKEN` cookie (visible in browser devtools after any GET request) into the **csrf**
                entry of the Authorize dialog.

                **Roles:** `ADMIN` has full access; `SALES_REP` only sees records assigned to them.
                """;
        return new OpenAPI()
                .info(new Info().title("ClientFlow CRM API").version("v1").description(description)
                        .contact(new Contact().name("ClientFlow CRM")))
                .components(new Components()
                        .addSecuritySchemes("cookieAuth", new SecurityScheme()
                                .type(SecurityScheme.Type.APIKEY).in(SecurityScheme.In.COOKIE).name("CF_ACCESS"))
                        .addSecuritySchemes("csrf", new SecurityScheme()
                                .type(SecurityScheme.Type.APIKEY).in(SecurityScheme.In.HEADER).name("X-XSRF-TOKEN")))
                .addSecurityItem(new SecurityRequirement().addList("cookieAuth").addList("csrf"));
    }
}
