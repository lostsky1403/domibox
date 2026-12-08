-- DomiBox Telegram bot slice — 0002_bot
-- PostgreSQL 16. Additive only; idempotent (IF NOT EXISTS).
-- Creates ONLY telegram_mailboxes: which chat owns which mailbox.
-- NOT created here: telegram_bindings (FK to a users table that does not
-- exist — pairing/dashboard slice) and telegram_sessions (no grammY
-- session state is needed — commands are stateless). See README § "Bot
-- decisions" and docs gaps BOT-G1 / BOT-G7.

CREATE TABLE IF NOT EXISTS telegram_mailboxes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chat_id BIGINT NOT NULL,
    mailbox_id UUID NOT NULL REFERENCES mailboxes(id) ON DELETE CASCADE,
    address VARCHAR(384) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (chat_id, mailbox_id)
);

CREATE INDEX IF NOT EXISTS idx_telegram_mailboxes_chat_id ON telegram_mailboxes(chat_id);
