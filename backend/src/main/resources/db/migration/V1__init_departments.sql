CREATE TABLE departments (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    code VARCHAR(20) NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO departments (name, code) VALUES
    ('Information Technology', 'IT'),
    ('Computer Engineering', 'COMP'),
    ('Electronics and Telecommunication', 'ENTC'),
    ('Mechanical Engineering', 'MECH'),
    ('Civil Engineering', 'CIVIL');
