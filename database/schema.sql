-- Konferans Bildiri Gönderim Sistemi - PostgreSQL şema betiği
-- Çalıştırma:  psql -U postgres -d konferans -f database/schema.sql
-- (docker compose kullanılırsa bu dosya ilk açılışta otomatik çalışır)

CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(200) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,                 -- bcrypt
    role          VARCHAR(20)  NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT ck_users_role CHECK (role IN ('yazar', 'hakem', 'yonetici'))
);

CREATE TABLE IF NOT EXISTS papers (
    id              SERIAL PRIMARY KEY,
    title           VARCHAR(200)  NOT NULL,
    abstract        VARCHAR(1500) NOT NULL,
    keywords        VARCHAR(400)  NOT NULL,              -- virgülle ayrılmış
    track           VARCHAR(60)   NOT NULL,
    status          VARCHAR(30)   NOT NULL DEFAULT 'Gönderildi',
    file_name       VARCHAR(255)  NOT NULL,
    submitted_by_id INTEGER       NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    submitted_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_papers_status CHECK (status IN
        ('Gönderildi', 'İncelemede', 'Revizyon İstendi', 'Kabul Edildi', 'Reddedildi'))
);
CREATE INDEX IF NOT EXISTS ix_papers_status       ON papers (status);
CREATE INDEX IF NOT EXISTS ix_papers_track        ON papers (track);
CREATE INDEX IF NOT EXISTS ix_papers_submitted_by ON papers (submitted_by_id);

-- Bildirinin yazarları (hesabı olmayan ortak yazarlar da olabilir)
CREATE TABLE IF NOT EXISTS paper_authors (
    id          SERIAL PRIMARY KEY,
    paper_id    INTEGER      NOT NULL REFERENCES papers (id) ON DELETE CASCADE,
    full_name   VARCHAR(100) NOT NULL,
    email       VARCHAR(200) NOT NULL,
    institution VARCHAR(150) NOT NULL,
    sort_order  INTEGER      NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ix_paper_authors_paper ON paper_authors (paper_id);

-- Hakem atamaları (bildiri <-> hakem, çoktan çoğa)
CREATE TABLE IF NOT EXISTS paper_reviewers (
    paper_id    INTEGER     NOT NULL REFERENCES papers (id) ON DELETE CASCADE,
    reviewer_id INTEGER     NOT NULL REFERENCES users (id)  ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (paper_id, reviewer_id)
);

-- Hakem değerlendirmeleri (bir hakem bir bildiriyi bir kez değerlendirir)
CREATE TABLE IF NOT EXISTS reviews (
    id             SERIAL PRIMARY KEY,
    paper_id       INTEGER       NOT NULL REFERENCES papers (id) ON DELETE CASCADE,
    reviewer_id    INTEGER       NOT NULL REFERENCES users (id)  ON DELETE CASCADE,
    score          INTEGER       NOT NULL,
    recommendation VARCHAR(20)   NOT NULL,
    comment        VARCHAR(2000) NOT NULL,
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_reviews_paper_reviewer UNIQUE (paper_id, reviewer_id),
    CONSTRAINT ck_reviews_score CHECK (score BETWEEN 1 AND 10),
    CONSTRAINT ck_reviews_recommendation CHECK (recommendation IN ('Kabul', 'Revizyon', 'Red'))
);
CREATE INDEX IF NOT EXISTS ix_reviews_reviewer ON reviews (reviewer_id);
