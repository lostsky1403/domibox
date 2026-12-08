import type { FastifyInstance } from "fastify";
import { ApiError, errorEnvelope } from "../../errors.js";
import type { MailboxService } from "./service.js";
import { serializeMailbox } from "./service.js";

/**
 * Mailbox routes — POST /api/v1/mailboxes, GET /api/v1/mailboxes/{id}.
 *
 * ENDPOINT DECISION (provisional): POST /api/v1/mailboxes with a `type`
 * enum, per docs/04-technical/api/openapi.yaml (canonical). The api-spec
 * (`docs/04-technical/api-specification.md`) and SRS use
 * POST /api/v1/mailboxes/temporary instead — that variant is NOT
 * implemented; the conflict needs owner ratification.
 *
 * AUTH DECISION (known limitation, provisional): creation is unauthenticated
 * in this slice. The API binds loopback-only and there is no admin auth
 * system yet (OpenAPI /auth/login is a later slice). Admin auth must land
 * before this API is exposed beyond loopback.
 *
 * The 201 response returns the 32-char mailbox token ONCE, in addition to
 * the OpenAPI MailboxDetailResponse fields. The OpenAPI schema has no token
 * field — that is a deliberate deviation: without it the client can never
 * read its own inbox (INB-004 requires X-Mailbox-Token).
 */
export function registerMailboxRoutes(app: FastifyInstance, service: MailboxService): void {
  app.post("/api/v1/mailboxes", async (request, reply) => {
    try {
      const body = (request.body ?? {}) as Record<string, unknown>;
      const { detail, token } = await service.create({
        domainId: body.domainId,
        localPart: body.localPart,
        type: body.type,
        ttl: body.ttl,
        durationMinutes: body.durationMinutes,
        label: body.label,
      });
      return reply.status(201).send({ success: true, data: { ...detail, token } });
    } catch (err) {
      return sendError(reply, err);
    }
  });

  app.get("/api/v1/mailboxes/:id", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const row = await service.getById(id);
      return reply.send({ success: true, data: serializeMailbox(row) });
    } catch (err) {
      return sendError(reply, err);
    }
  });
}

export function sendError(
  reply: { status: (code: number) => { send: (body: unknown) => unknown } },
  err: unknown,
): unknown {
  if (err instanceof ApiError) {
    return reply.status(err.status).send(errorEnvelope(err));
  }
  const wrapped = new ApiError(500, "ERR_INTERNAL", "Internal server error");
  return reply.status(500).send(errorEnvelope(wrapped));
}
