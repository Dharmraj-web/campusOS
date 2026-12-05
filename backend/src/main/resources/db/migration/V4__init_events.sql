CREATE TABLE campus_events (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(30) NOT NULL CHECK (category IN ('EVENT', 'NOTICE', 'WORKSHOP', 'EXAM')),
    event_date TIMESTAMP WITH TIME ZONE,
    location VARCHAR(150),
    department_id BIGINT REFERENCES departments(id),
    created_by BIGINT NOT NULL REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_campus_events_category ON campus_events (category);
CREATE INDEX idx_campus_events_department_id ON campus_events (department_id);
CREATE INDEX idx_campus_events_created_at ON campus_events (created_at DESC);
