import type { FastifyInstance } from "fastify";
import { ApiError, errorEnvelope } from "../../errors.js";
import { JmapClient, JmapError } from "../../stalwart/jmap-client.js";
import { sendError } from "../mailboxes/routes.js";
import type { MailboxService } from "../mailboxes/service.js";

/**
 * Inbox read — GET /api/v1/mailboxes/{id}/messages (INB-004).
 *
 * JMAP-DIRECT read path (decision, provisional): Email/query + Email/get
 * against Stalwart, authenticated as the admin account with
 * `accountId` = the mailbox's Stalwart account id — exactly the shape the
 * PoC proved (`verify_message`). No DB inbox exists in this slice; the
 * DB-ingestion webhook/pipe (INB-001) has no specified contract and is OUT
 * of this slice, so there is no messages table to read from.
 *
 * Auth: X-Mailbox-Token, compared (constant-time) against the stored
 * SHA-256 hash (ADR-009). Missing/wrong token -> 401; expired mailbox -> 410.
 *
 * Pagination: page default 1, limit default 20, max 100 (OpenAPI
 * PageQuery/LimitQuery). Newest first (sort receivedAt desc).
 * OTP extraction is NOT done here (later slice); hasOtp is false and
 * extractedOtp is null until then.
 */
export interface MessageListItem {
  id: string;
  mailboxId: string;
  fromAddress: string | null;
  toAddress: string | null;
  subject: string | null;
  bodyText: string | null;
  bodyHtmlSanitized: null;
  extractedOtp: null;
  extractedLinks: string[];
  hasOtp: boolean;
  isRead: boolean;
  receivedAt: string | null;
}

export function registerMessageRoutes(
  app: FastifyInstance,
  service: MailboxService,
  jmap: JmapClient,
): void {
  app.get("/api/v1/mailboxes/:id/messages", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const query = request.query as Record<string, string | undefined>;
      const page = parsePage(query.page);
      const limit = parseLimit(query.limit);
      const token = request.headers["x-mailbox-token"];
      const row = await service.getForToken(id, typeof token === "string" ? token : undefined);

      let result;
      try {
        result = await jmap.listMessages(row.stalwartAccountId, (page - 1) * limit, limit);
      } catch (err) {
        if (err instanceof JmapError) {
          throw new ApiError(
            502,
            "ERR_STALWART_COMMUNICATION",
            `Stalwart inbox read failed: ${err.message}`,
          );
        }
        throw err;
      }

      const items: MessageListItem[] = result.messages.map((m) => ({
        id: m.id,
        mailboxId: row.id,
        fromAddress: m.from[0]?.email ?? null,
        toAddress: m.to[0]?.email ?? null,
        subject: m.subject,
        bodyText: m.preview,
        bodyHtmlSanitized: null,
        extractedOtp: null,
        extractedLinks: [],
        hasOtp: false,
        isRead: m.keywords.$seen === true,
        receivedAt: m.receivedAt,
      }));
      return reply.send({
        success: true,
        data: items,
        meta: {
          page,
          limit,
          totalItems: result.total,
          totalPages: Math.max(1, Math.ceil(result.total / limit)),
        },
      });
    } catch (err) {
      if (err instanceof ApiError && err.code === "ERR_STALWART_COMMUNICATION") {
        return reply.status(502).send(errorEnvelope(err));
      }
      return sendError(reply, err);
    }
  });
}

function parsePage(raw: string | undefined): number {
  if (raw === undefined) return 1;
  const n = Number.parseInt(raw, 10);
  if (!Number.isInteger(n) || n < 1) {
    throw new ApiError(400, "ERR_VALIDATION", "page must be an integer >= 1");
  }
  return n;
}

function parseLimit(raw: string | undefined): number {
  if (raw === undefined) return 20;
  const n = Number.parseInt(raw, 10);
  if (!Number.isInteger(n) || n < 1 || n > 100) {
    throw new ApiError(400, "ERR_VALIDATION", "limit must be an integer between 1 and 100");
  }
  return n;
}
