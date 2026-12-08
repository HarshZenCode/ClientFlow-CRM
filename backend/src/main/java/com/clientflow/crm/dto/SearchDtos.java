package com.clientflow.crm.dto;

import java.util.UUID;

public final class SearchDtos {

    private SearchDtos() {}

    public record Hit(String type, UUID id, String title, String subtitle, String path) {}
}
