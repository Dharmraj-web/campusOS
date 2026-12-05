CREATE TABLE academic_resources (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    resource_type VARCHAR(30) NOT NULL CHECK (resource_type IN ('NOTES', 'PYQ', 'SYLLABUS', 'REFERENCE')),
    resource_url VARCHAR(500) NOT NULL,
    subject VARCHAR(120) NOT NULL,
    semester INT NOT NULL CHECK (semester BETWEEN 1 AND 8),
    department_id BIGINT NOT NULL REFERENCES departments(id),
    uploaded_by BIGINT NOT NULL REFERENCES users(id),
    status VARCHAR(20) NOT NULL CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    reviewed_by BIGINT REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_academic_resources_department_id ON academic_resources (department_id);
CREATE INDEX idx_academic_resources_status ON academic_resources (status);
CREATE INDEX idx_academic_resources_uploaded_by ON academic_resources (uploaded_by);
