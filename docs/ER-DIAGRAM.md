# Entity relationship overview

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : "owns"
    USERS ||--o{ LEADS : "is assigned"
    USERS ||--o{ CUSTOMERS : "owns"
    USERS ||--o{ DEALS : "owns"
    USERS ||--o{ TASKS : "is assigned"
    USERS ||--o{ ACTIVITIES : "performed by"
    USERS ||--o{ NOTES : "authored by"
    COMPANIES ||--o{ CUSTOMERS : "employs"
    COMPANIES ||--o{ DEALS : "linked to"
    COMPANIES ||--o{ ACTIVITIES : "linked to"
    CUSTOMERS ||--o{ DEALS : "party to"
    CUSTOMERS ||--o{ TASKS : "linked to"
    CUSTOMERS ||--o{ ACTIVITIES : "linked to"
    CUSTOMERS ||--o{ NOTES : "linked to"
    CUSTOMERS |o--o{ LEADS : "converted from"
    LEADS ||--o{ TASKS : "linked to"
    LEADS ||--o{ ACTIVITIES : "linked to"
    LEADS ||--o{ NOTES : "linked to"
    DEALS ||--o{ TASKS : "linked to"
    DEALS ||--o{ ACTIVITIES : "linked to"
    DEALS ||--o{ NOTES : "linked to"

    USERS {
        uuid id PK
        varchar full_name
        varchar email UK
        varchar role "ADMIN | SALES_REP"
        boolean active
        int token_version
    }
    REFRESH_TOKENS {
        uuid id PK
        uuid user_id FK
        varchar token_hash UK
        timestamptz expires_at
        timestamptz revoked_at
    }
    COMPANIES {
        uuid id PK
        varchar name
        varchar industry
        timestamptz archived_at
    }
    CUSTOMERS {
        uuid id PK
        varchar first_name
        varchar last_name
        uuid company_id FK
        uuid assigned_to_id FK
        varchar status
        timestamptz archived_at
    }
    LEADS {
        uuid id PK
        varchar status
        varchar source
        varchar priority
        numeric estimated_value
        uuid assigned_to_id FK
        uuid converted_customer_id FK
        timestamptz archived_at
    }
    DEALS {
        uuid id PK
        varchar title
        numeric amount "14,2"
        varchar stage
        int probability
        uuid customer_id FK
        uuid company_id FK
        uuid assigned_to_id FK
        date actual_close_date
    }
    TASKS {
        uuid id PK
        varchar title
        date due_date
        varchar status
        uuid lead_id FK
        uuid customer_id FK
        uuid deal_id FK
        uuid assigned_to_id FK
    }
    ACTIVITIES {
        uuid id PK
        varchar type
        uuid performed_by_id FK
        uuid lead_id FK
        uuid customer_id FK
        uuid deal_id FK
        uuid company_id FK
        timestamptz occurred_at
    }
    NOTES {
        uuid id PK
        varchar content
        uuid author_id FK
        uuid lead_id FK
        uuid customer_id FK
        uuid deal_id FK
    }
```
