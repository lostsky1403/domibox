/**
 * JMAP strict-validation tests with a mocked transport.
 * Mirrors the PoC runner's rules: every call id exactly once, method name
 * match, type:"error" fails, non-empty notCreated/notUpdated/notDestroyed
 * fails, Foo/get needs a real list under `data` or `list`.
 */
import { describe, expect, it } from "vitest";
import {
  JmapClient,
  JmapError,
  USING_MAIL,
  USING_MGMT,
  type FetchImpl,
} from "../../src/stalwart/jmap-client.js";

function mockFetch(responder: (url: string, body?: string) => { status: number; json: unknown }): FetchImpl {
  return async (url, init) => {
    const r = responder(url, init?.body);
    return { status: r.status, text: async () => JSON.stringify(r.json) };
  };
}

const SESSION_OK = {
  capabilities: { "urn:ietf:params:jmap:core": {}, "urn:ietf:params:jmap:mail": {} },
  accounts: {
    main: { accountCapabilities: { "urn:stalwart:jmap": {} } },
  },
};

function sessionFetch(): FetchImpl {
  return mockFetch((url) => {
    if (url.includes("/.well-known/jmap")) return { status: 200, json: SESSION_OK };
    return { status: 404, json: {} };
  });
}

describe("JmapClient.session", () => {
  it("discovers the session via /.well-known/jmap (NOT /jmap/, which 404s)", async () => {
    const client = new JmapClient("http://localhost:18082/jmap/", "admin", "secret", sessionFetch());
    const session = await client.session();
    expect(session.capabilities).toBeDefined();
  });

  it("accepts urn:stalwart:jmap from accountCapabilities (union check)", async () => {
    const client = new JmapClient("http://localhost:18082/jmap/", "admin", "secret", sessionFetch());
    await expect(client.session()).resolves.toBeDefined();
  });

  it("rejects a session missing a required capability", async () => {
    const fetchImpl = mockFetch(() => ({
      status: 200,
      json: { capabilities: { "urn:ietf:params:jmap:core": {} }, accounts: {} },
    }));
    const client = new JmapClient("http://localhost:18082/jmap/", "admin", "secret", fetchImpl);
    await expect(client.session()).rejects.toThrow(JmapError);
  });

  it("rejects non-200 and non-JSON session responses", async () => {
    const bad = mockFetch(() => ({ status: 404, json: {} }));
    await expect(
      new JmapClient("http://localhost:18082/jmap/", "a", "b", bad).session(),
    ).rejects.toThrow(/HTTP 404/);
  });
});

describe("JmapClient.call strict validation", () => {
  function callFetch(responseJson: unknown): FetchImpl {
    return mockFetch(() => ({ status: 200, json: responseJson }));
  }

  const queryCall = ["Email/query", { accountId: "acc1", limit: 20 }, "eq"] as [
    string,
    Record<string, unknown>,
    string,
  ];

  it("returns the method responses on a well-formed reply", async () => {
    const fetchImpl = callFetch({
      methodResponses: [["Email/query", { accountId: "acc1", ids: ["m1"], total: 1 }, "eq"]],
    });
    const client = new JmapClient("http://localhost:18082/jmap/", "a", "b", fetchImpl);
    const out = await client.call(USING_MAIL, [queryCall]);
    expect(out.get("eq")?.ids).toEqual(["m1"]);
  });

  it("fails when a call id is missing from the response", async () => {
    const fetchImpl = callFetch({ methodResponses: [] });
    const client = new JmapClient("http://localhost:18082/jmap/", "a", "b", fetchImpl);
    await expect(client.call(USING_MAIL, [queryCall])).rejects.toThrow(/missing method responses/);
  });

  it("fails on a duplicate call id in the response", async () => {
    const fetchImpl = callFetch({
      methodResponses: [
        ["Email/query", { ids: [] }, "eq"],
        ["Email/query", { ids: [] }, "eq"],
      ],
    });
    const client = new JmapClient("http://localhost:18082/jmap/", "a", "b", fetchImpl);
    await expect(client.call(USING_MAIL, [queryCall])).rejects.toThrow(/duplicate call id/);
  });

  it("fails on an unexpected call id and on a method name mismatch", async () => {
    const unexpected = callFetch({
      methodResponses: [["Email/query", { ids: [] }, "zz"]],
    });
    const client = new JmapClient("http://localhost:18082/jmap/", "a", "b", unexpected);
    await expect(client.call(USING_MAIL, [queryCall])).rejects.toThrow(/unexpected call id/);

    const mismatch = callFetch({
      methodResponses: [["Email/get", { data: [] }, "eq"]],
    });
    const client2 = new JmapClient("http://localhost:18082/jmap/", "a", "b", mismatch);
    await expect(client2.call(USING_MAIL, [queryCall])).rejects.toThrow(/method name mismatch/);
  });

  it("fails when a method returns type:error", async () => {
    const fetchImpl = callFetch({
      methodResponses: [
        ["Email/query", { type: "error", description: "account not found" }, "eq"],
      ],
    });
    const client = new JmapClient("http://localhost:18082/jmap/", "a", "b", fetchImpl);
    await expect(client.call(USING_MAIL, [queryCall])).rejects.toThrow(/account not found/);
  });

  it("fails on non-empty notCreated / notDestroyed", async () => {
    const fetchImpl = callFetch({
      methodResponses: [
        [
          "x:Account/set",
          { created: {}, notCreated: { new1: { type: "invalidArguments" } } },
          "ac",
        ],
      ],
    });
    const client = new JmapClient("http://localhost:18082/jmap/", "a", "b", fetchImpl);
    await expect(
      client.call(USING_MGMT, [
        ["x:Account/set", { create: { new1: { "@type": "User" } } }, "ac"],
      ]),
    ).rejects.toThrow(/notCreated/);
  });

  it("accepts Foo/get list under `list` (Stalwart) and under `data` (standard)", async () => {
    const listFetch = callFetch({
      methodResponses: [["x:Account/get", { list: [{ id: "1", name: "mbx-x" }] }, "vg"]],
    });
    const c1 = new JmapClient("http://localhost:18082/jmap/", "a", "b", listFetch);
    const out1 = await c1.call(USING_MGMT, [["x:Account/get", { ids: ["1"] }, "vg"]]);
    expect(JmapClient.objects(out1.get("vg") ?? {})).toHaveLength(1);

    const dataFetch = callFetch({
      methodResponses: [["Email/get", { data: [{ id: "m1" }] }, "eg"]],
    });
    const c2 = new JmapClient("http://localhost:18082/jmap/", "a", "b", dataFetch);
    const out2 = await c2.call(USING_MAIL, [
      ["Email/get", { accountId: "a", ids: ["m1"] }, "eg"],
    ]);
    expect(JmapClient.objects(out2.get("eg") ?? {})).toHaveLength(1);
  });

  it("fails when Foo/get carries no list at all", async () => {
    const fetchImpl = callFetch({
      methodResponses: [["Email/get", { accountId: "a" }, "eg"]],
    });
    const client = new JmapClient("http://localhost:18082/jmap/", "a", "b", fetchImpl);
    await expect(
      client.call(USING_MAIL, [["Email/get", { accountId: "a", ids: ["m1"] }, "eg"]]),
    ).rejects.toThrow(/missing or invalid data/);
  });
});

describe("JmapClient.listMessages", () => {
  it("queries then gets, newest first, and maps the summary shape", async () => {
    const fetchImpl = mockFetch((_url, body) => {
      const parsed = JSON.parse(body ?? "{}") as { methodCalls: Array<[string, unknown, string]> };
      const method = parsed.methodCalls[0][0];
      if (method === "Email/query") {
        return {
          status: 200,
          json: { methodResponses: [["Email/query", { ids: ["m1", "m2"], total: 2 }, "eq"]] },
        };
      }
      return {
        status: 200,
        json: {
          methodResponses: [
            [
              "Email/get",
              {
                data: [
                  {
                    id: "m1",
                    subject: "Hello",
                    receivedAt: "2026-12-07T08:00:00Z",
                    from: [{ email: "a@example.com" }],
                    to: [{ email: "mbx-x@sintaksis.biz.id" }],
                    hasAttachment: false,
                    preview: "Hi",
                    keywords: { $seen: true },
                  },
                ],
              },
              "eg",
            ],
          ],
        },
      };
    });
    const client = new JmapClient("http://localhost:18082/jmap/", "a", "b", fetchImpl);
    const { total, messages } = await client.listMessages("acc1", 0, 20);
    expect(total).toBe(2);
    expect(messages).toHaveLength(1);
    expect(messages[0].subject).toBe("Hello");
    expect(messages[0].keywords.$seen).toBe(true);
  });
});
