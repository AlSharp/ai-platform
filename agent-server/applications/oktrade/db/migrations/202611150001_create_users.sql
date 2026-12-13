-- migrate:up

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'USER'
        CHECK (role IN ('ADMIN', 'USER')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT users_username_not_empty
        CHECK (length(trim(username)) > 0)
);

CREATE UNIQUE INDEX users_username_unique
    ON users (lower(username));

-- migrate:down

DROP TABLE IF EXISTS users;