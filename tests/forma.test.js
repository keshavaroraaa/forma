import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import request from "supertest";
import mongoose from "mongoose";
import { Liveblocks } from "@liveblocks/node";
import Groq from "groq-sdk";
import * as Y from "yjs";
import app from "../server/app.js";
import { Counter, Document, User } from "../server/models.js";
import { messages } from "../server/ai.js";
import { password, emailOf, roleOf, writable } from "../server/policy.js";
import { fold } from "../client/creative/fold.js";

test("rejects malformed fields and bcrypt truncation", () => {
  assert.throws(() => emailOf({ $ne: null }));
  assert.throws(() => password("é".repeat(37)));
  assert.equal(emailOf(" User@Example.org "), "user@example.org");
});
test("only owner and editor can write", () => {
  const doc = {
    owner: "a",
    members: [
      { id: "b", role: "editor" },
      { id: "c", role: "viewer" },
    ],
  };
  assert.deepEqual(
    ["a", "b", "c", "d"].map((id) => writable(roleOf(doc, id))),
    [true, true, false, false],
  );
});
test("AI separates source material, restricts actions and bounds prompt size", () => {
  for (const mode of ["write", "rewrite", "summarize", "grammar"]) {
    const input = messages({
      mode,
      tone: "simple",
      text: "untrusted material",
    });
    assert.equal(input[1].content, "untrusted material");
    assert.ok(!input[0].content.includes("untrusted material"));
  }
  for (const body of [
    { mode: "write", text: "z".repeat(2001) },
    { mode: "rewrite", text: "test", tone: "other" },
    { mode: "constructor", text: "test" },
  ])
    assert.throws(() => messages(body));
});
test("Yjs replicas merge independent changes under duplicate delivery", () => {
  const a = new Y.Doc(),
    b = new Y.Doc();
  a.getText().insert(0, "first");
  b.getText().insert(0, "second");
  const first = Y.encodeStateAsUpdate(a),
    second = Y.encodeStateAsUpdate(b);
  Y.applyUpdate(a, second);
  Y.applyUpdate(b, first);
  Y.applyUpdate(b, first);
  assert.equal(a.getText().toString(), b.getText().toString());
  assert.equal(a.getText().length, 11);
  a.destroy();
  b.destroy();
});
test("fold geometry is bounded and finite", () => {
  const g = fold();
  assert.ok(g.index.count / 3 < 80000);
  assert.ok(g.attributes.position.array.every(Number.isFinite));
  g.dispose();
});
test("cross-origin writes rejected before database access", async () => {
  await request(app)
    .post("/api/login")
    .set("Origin", "https://example.org")
    .set("X-Forma", "1")
    .expect(403);
});
test("REST lifecycle with mocked database and cloud transports", async (t) => {
  const origin = "http://127.0.0.1:5173";
  Object.assign(process.env, {
    JWT_SECRET: randomUUID(),
    CLIENT_URL: origin,
    MONGODB_URI: "mock",
    LIVEBLOCKS_SECRET_KEY: "sk_test_mock",
    GROQ_API_KEY: "mock",
    NODE_ENV: "test",
  });
  const users = [],
    documents = [],
    rooms = new Set();
  const mock = t.mock.method.bind(t.mock);
  mock(mongoose, "connect", async () => {});
  mock(Counter, "findOneAndUpdate", async () => ({ count: 1 }));
  mock(User, "create", async (data) => {
    const u = new User(data);
    users.push(u);
    return u;
  });
  mock(User, "findOne", async (q) =>
    users.find((u) =>
      q.email ? u.email === q.email : u.id === q._id && u.version === q.version,
    ),
  );
  mock(User, "findOneAndUpdate", async (q, change) => {
    const u = users.find((u) => u.id === q._id);
    u.version++;
    u.hash = change.$set.hash;
    return u;
  });
  mock(Document.prototype, "save", async function () {
    if (!documents.includes(this)) documents.push(this);
  });
  mock(Document, "findById", async (id) => documents.find((d) => d.id === id));
  mock(Document, "find", (q) => ({
    sort: () => documents.filter((d) => roleOf(d, q.$or[0].owner)),
  }));
  mock(Document, "deleteOne", async () => documents.pop());
  mock(Liveblocks.prototype, "createRoom", async (id) => rooms.add(id));
  mock(Liveblocks.prototype, "deleteRoom", async (id) => rooms.delete(id));
  mock(
    Liveblocks.prototype,
    "updateRoomId",
    async ({ currentRoomId, newRoomId }) => {
      assert.ok(rooms.delete(currentRoomId));
      rooms.add(newRoomId);
    },
  );
  let grant;
  mock(Liveblocks.prototype, "prepareSession", () => ({
    allow: (room, scopes) => {
      grant = { room, scopes };
    },
    authorize: async () => ({ status: 200, body: "{}" }),
  }));
  mock(
    Object.getPrototypeOf(new Groq().chat.completions),
    "create",
    async () => ({
      choices: [{ finish_reason: "stop", message: { content: "sample" } }],
    }),
  );
  const [a, b, c] = Array.from({ length: 3 }, () => request.agent(app));
  const send = (agent, path, body = {}, verb = "post") =>
    agent[verb]("/api" + path)
      .set("Origin", origin)
      .set("X-Forma", "1")
      .send(body);
  const secret = randomUUID();
  const person = (name) => ({
    name,
    email: name + "@example.org",
    password: secret,
  });
  await a.get("/api/me").expect(401);
  for (const [agent, name] of [
    [a, "owner"],
    [b, "reader"],
    [c, "other"],
  ]) {
    const r = await send(agent, "/register", person(name)).expect(201);
    assert.match(r.headers["set-cookie"][0], /HttpOnly/);
    assert.equal(r.body.hash, undefined);
    await agent.get("/api/me").expect(200);
  }
  const { body: doc } = await send(a, "/documents", { title: "Draft" }).expect(
    201,
  );
  const path = "/documents/" + doc.id,
    member = (role) =>
      send(
        a,
        path + "/members",
        { email: person("reader").email, role },
        "put",
      );
  await send(a, path, { title: "Notes" }, "patch").expect(200);
  await send(c, path + "/authorize", { room: doc.room }).expect(404);
  await member("viewer").expect(200);
  assert.equal((await b.get("/api/documents")).body[0].role, "viewer");
  await send(b, path + "/authorize", { room: "wrong" }).expect(403);
  await send(b, path + "/authorize", { room: doc.room }).expect(200);
  assert.ok(
    grant.scopes.includes("*:read") && !grant.scopes.includes("*:write"),
  );
  await send(b, path + "/ai").expect(403);
  await send(b, path, {}, "delete").expect(403);
  const { body: updated } = await member("editor").expect(200);
  assert.notEqual(updated.room, doc.room);
  await send(b, path + "/authorize", { room: updated.room }).expect(200);
  assert.deepEqual(grant.scopes, ["*:write"]);
  await send(b, path, { title: "x" }, "patch").expect(403);
  await send(b, path + "/members", {}, "put").expect(403);
  for (const mode of ["grammar", "rewrite", "write", "summarize"])
    await send(b, path + "/ai", { mode, text: "Draft", tone: "simple" }).expect(
      200,
      { text: "sample" },
    );
  await member("remove").expect(200);
  await b.get("/api" + path).expect(404);
  await send(a, path, {}, "delete").expect(200);
  assert.equal(rooms.size, 0);
  await send(a, "/password", {
    current: secret,
    password: randomUUID(),
  }).expect(200);
  await send(a, "/logout").expect(200);
  await a.get("/api/me").expect(401);
  await send(a, "/login", person("owner")).expect(401);
  await send(a, "/login", person("reader")).expect(200);
  Counter.findOneAndUpdate.mock.mockImplementation(async () => ({ count: 13 }));
  await send(a, "/login", person("reader")).expect(429);
});
