-- Website enquiries and call logging for the admin console.
ALTER TABLE leads ADD COLUMN topic VARCHAR(40);
ALTER TABLE leads ADD COLUMN message VARCHAR(4000);

CREATE TABLE lead_calls (
    id UUID PRIMARY KEY,
    lead_id UUID NOT NULL REFERENCES leads (id) ON DELETE CASCADE,
    performed_by_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    outcome VARCHAR(20) NOT NULL,
    notes VARCHAR(2000),
    follow_up_date DATE,
    called_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_lead_calls_outcome CHECK (outcome IN ('CONNECTED', 'NOT_CONNECTED'))
);
CREATE INDEX idx_lead_calls_lead_called ON lead_calls (lead_id, called_at);
CREATE INDEX idx_leads_topic ON leads (topic);
