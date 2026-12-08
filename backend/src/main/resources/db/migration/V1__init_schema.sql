-- ClientFlow CRM initial schema (PostgreSQL). All timestamps are stored in UTC.

CREATE TABLE users (
    id UUID PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(30),
    password_hash VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    token_version INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT ck_users_role CHECK (role IN ('ADMIN', 'SALES_REP'))
);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    revoked_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_refresh_tokens_hash UNIQUE (token_hash)
);

CREATE TABLE companies (
    id UUID PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    industry VARCHAR(100),
    website VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(30),
    company_size VARCHAR(30),
    address VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100),
    description VARCHAR(2000),
    archived_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE customers (
    id UUID PRIMARY KEY,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(30),
    job_title VARCHAR(120),
    company_id UUID REFERENCES companies (id) ON DELETE SET NULL,
    status VARCHAR(20) NOT NULL,
    assigned_to_id UUID REFERENCES users (id) ON DELETE SET NULL,
    address VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100),
    notes VARCHAR(4000),
    archived_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_customers_status CHECK (status IN ('ACTIVE', 'INACTIVE', 'PROSPECT'))
);

CREATE TABLE leads (
    id UUID PRIMARY KEY,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(30),
    company_name VARCHAR(160),
    job_title VARCHAR(120),
    source VARCHAR(30) NOT NULL,
    status VARCHAR(30) NOT NULL,
    priority VARCHAR(10) NOT NULL,
    estimated_value NUMERIC(14, 2),
    assigned_to_id UUID REFERENCES users (id) ON DELETE SET NULL,
    notes VARCHAR(4000),
    next_follow_up_date DATE,
    converted_customer_id UUID REFERENCES customers (id) ON DELETE SET NULL,
    converted_at TIMESTAMP WITH TIME ZONE,
    archived_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_leads_status CHECK (status IN ('NEW', 'CONTACTED', 'QUALIFIED', 'UNQUALIFIED', 'CONVERTED', 'LOST')),
    CONSTRAINT ck_leads_estimated_value CHECK (estimated_value IS NULL OR estimated_value >= 0)
);

CREATE TABLE deals (
    id UUID PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    customer_id UUID REFERENCES customers (id) ON DELETE SET NULL,
    company_id UUID REFERENCES companies (id) ON DELETE SET NULL,
    amount NUMERIC(14, 2) NOT NULL,
    stage VARCHAR(30) NOT NULL,
    priority VARCHAR(10) NOT NULL,
    probability INTEGER NOT NULL,
    source VARCHAR(30),
    expected_close_date DATE,
    assigned_to_id UUID REFERENCES users (id) ON DELETE SET NULL,
    description VARCHAR(2000),
    lost_reason VARCHAR(500),
    actual_close_date DATE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_deals_amount CHECK (amount >= 0),
    CONSTRAINT ck_deals_probability CHECK (probability BETWEEN 0 AND 100),
    CONSTRAINT ck_deals_stage CHECK (stage IN ('NEW_OPPORTUNITY', 'QUALIFICATION', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'))
);

CREATE TABLE tasks (
    id UUID PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description VARCHAR(2000),
    assigned_to_id UUID REFERENCES users (id) ON DELETE SET NULL,
    lead_id UUID REFERENCES leads (id) ON DELETE SET NULL,
    customer_id UUID REFERENCES customers (id) ON DELETE SET NULL,
    deal_id UUID REFERENCES deals (id) ON DELETE SET NULL,
    due_date DATE,
    priority VARCHAR(10) NOT NULL,
    status VARCHAR(20) NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE,
    archived_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_tasks_status CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'))
);

CREATE TABLE activities (
    id UUID PRIMARY KEY,
    type VARCHAR(30) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description VARCHAR(4000),
    performed_by_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    lead_id UUID REFERENCES leads (id) ON DELETE SET NULL,
    customer_id UUID REFERENCES customers (id) ON DELETE SET NULL,
    deal_id UUID REFERENCES deals (id) ON DELETE SET NULL,
    company_id UUID REFERENCES companies (id) ON DELETE SET NULL,
    occurred_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE notes (
    id UUID PRIMARY KEY,
    content VARCHAR(4000) NOT NULL,
    author_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    lead_id UUID REFERENCES leads (id) ON DELETE CASCADE,
    customer_id UUID REFERENCES customers (id) ON DELETE CASCADE,
    deal_id UUID REFERENCES deals (id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_users_role_active ON users (role, active);
CREATE INDEX idx_refresh_tokens_user ON refresh_tokens (user_id);
CREATE INDEX idx_companies_name ON companies (name);
CREATE INDEX idx_companies_industry ON companies (industry);
CREATE INDEX idx_customers_email ON customers (email);
CREATE INDEX idx_customers_assigned ON customers (assigned_to_id);
CREATE INDEX idx_customers_company ON customers (company_id);
CREATE INDEX idx_leads_email ON leads (email);
CREATE INDEX idx_leads_status ON leads (status);
CREATE INDEX idx_leads_assigned ON leads (assigned_to_id);
CREATE INDEX idx_leads_created ON leads (created_at);
CREATE INDEX idx_deals_stage ON deals (stage);
CREATE INDEX idx_deals_assigned ON deals (assigned_to_id);
CREATE INDEX idx_deals_customer ON deals (customer_id);
CREATE INDEX idx_deals_company ON deals (company_id);
CREATE INDEX idx_deals_closed ON deals (actual_close_date);
CREATE INDEX idx_tasks_assigned_due ON tasks (assigned_to_id, due_date);
CREATE INDEX idx_tasks_status ON tasks (status);
CREATE INDEX idx_activities_occurred ON activities (occurred_at);
CREATE INDEX idx_activities_performed_by ON activities (performed_by_id);
CREATE INDEX idx_activities_lead ON activities (lead_id);
CREATE INDEX idx_activities_customer ON activities (customer_id);
CREATE INDEX idx_activities_deal ON activities (deal_id);
CREATE INDEX idx_notes_lead ON notes (lead_id);
CREATE INDEX idx_notes_customer ON notes (customer_id);
CREATE INDEX idx_notes_deal ON notes (deal_id);
