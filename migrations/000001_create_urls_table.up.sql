CREATE TABLE IF NOT EXISTS urls (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    short_code       VARCHAR(32)  NOT NULL,
    original_url     TEXT         NOT NULL,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    expires_at       TIMESTAMPTZ  NULL,
    total_clicks     BIGINT       NOT NULL DEFAULT 0,
    last_accessed_at TIMESTAMPTZ  NULL,

    CONSTRAINT uq_urls_short_code UNIQUE (short_code)
);

CREATE INDEX IF NOT EXISTS idx_urls_expires_at ON urls (expires_at) WHERE expires_at IS NOT NULL;
