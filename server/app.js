import express from "express";
import cookies from "cookie-parser";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { Liveblocks } from "@liveblocks/node";
import { User, Document, Counter, connect } from "./models.js";
import { check, emailOf, field, password, roleOf, writable } from "./policy.js";
import { write } from "./ai.js";

const app = express();
const api = express.Router();
app.disable("x-powered-by");
app.use("/api", api);
api.use(express.json({ limit: "64kb" }), cookies());
api.get("/health", (_req, res) => res.json({ ok: true }));
const env = process.env;
const cookie = {
  httpOnly: true,
  secure: env.NODE_ENV === "production" || !!env.VERCEL,
  sameSite: "lax",
  path: "/",
};
api.use(async (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method !== "GET")
    check(
      req.get("origin") === (env.CLIENT_URL || "http://127.0.0.1:5173") &&
        req.get("X-Forma") === "1",
      403,
      "Invalid request origin.",
    );
  req.body ??= {};
  check(
    env.MONGODB_URI && env.JWT_SECRET?.length >= 32,
    503,
    "Configure MongoDB and JWT_SECRET in .env first.",
  );
  await connect();
  next();
});
function limit(scope, max) {
  return async (req, _res, next) => {
    const key =
      req.user?.id ||
      (env.VERCEL ? req.get("x-vercel-forwarded-for") || req.ip : req.ip);
    const minute = Math.floor(Date.now() / 60000);
    const counter = await Counter.findOneAndUpdate(
      { _id: [scope, key, minute].join(":") },
      {
        $inc: { count: 1 },
        $setOnInsert: { expires: new Date((minute + 2) * 60000) },
      },
      { upsert: true, new: true },
    );
    check(
      counter.count <= max,
      429,
      "Too many requests. Try again in a minute.",
    );
    next();
  };
}
function profile({ id, name, email }) {
  return { id, name, email };
}
function sign(res, user) {
  const token = jwt.sign({ sub: user.id, v: user.version }, env.JWT_SECRET, {
    expiresIn: "7d",
  });
  res
    .cookie("forma", token, { ...cookie, maxAge: 604800000 })
    .json(profile(user));
}
api.post("/register", limit("auth", 12), async (req, res) => {
  const { name, email, password: secret } = req.body;
  const user = await User.create({
    name: field(name, 70),
    email: emailOf(email),
    hash: await bcrypt.hash(password(secret), 12),
  });
  sign(res.status(201), user);
});
api.post("/login", limit("auth", 12), async (req, res) => {
  const user = await User.findOne({ email: emailOf(req.body.email) });
  check(
    user && (await bcrypt.compare(password(req.body.password), user.hash)),
    401,
    "Incorrect email or password.",
  );
  sign(res, user);
});
api.post("/logout", (_req, res) =>
  res.clearCookie("forma", cookie).json({ ok: true }),
);
api.use(async (req, _res, next) => {
  let token;
  try {
    token = jwt.verify(req.cookies.forma, env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    check(false, 401, "Please sign in.");
  }
  req.user = await User.findOne({ _id: token.sub, version: token.v });
  check(req.user, 401, "Session expired.");
  next();
});
api.get("/me", (req, res) => res.json(profile(req.user)));
api.post("/password", limit("password", 6), async (req, res) => {
  check(
    typeof req.body.current === "string" &&
      (await bcrypt.compare(password(req.body.current), req.user.hash)),
    400,
    "Check your current password.",
  );
  const user = await User.findOneAndUpdate(
    { _id: req.user.id, version: req.user.version },
    {
      $set: { hash: await bcrypt.hash(password(req.body.password), 12) },
      $inc: { version: 1 },
    },
    { new: true },
  );
  check(user, 409, "Please sign in again.");
  sign(res, user);
});
function live() {
  check(
    env.LIVEBLOCKS_SECRET_KEY,
    503,
    "Set LIVEBLOCKS_SECRET_KEY to enable documents.",
  );
  return new Liveblocks({ secret: env.LIVEBLOCKS_SECRET_KEY });
}
function describe(doc, id) {
  const role = roleOf(doc, id);
  return {
    id: doc.id,
    title: doc.title,
    role,
    room: doc.room,
    updatedAt: doc.updatedAt,
    createdAt: doc.createdAt,
    members: role === "owner" ? doc.members : undefined,
  };
}
api.get("/documents", async (req, res) => {
  const id = req.user.id;
  const docs = await Document.find({
    $or: [{ owner: id }, { "members.id": id }],
  }).sort({ updatedAt: -1 });
  res.json(docs.map((doc) => describe(doc, id)));
});
api.post("/documents", limit("create", 10), async (req, res) => {
  const doc = new Document({
    owner: req.user.id,
    title: field(req.body.title),
    room: randomUUID(),
  });
  const provider = live();
  await provider.createRoom(doc.room, { defaultAccesses: [] });
  try {
    await doc.save();
  } catch (error) {
    await provider.deleteRoom(doc.room);
    throw error;
  }
  res.status(201).json(describe(doc, req.user.id));
});
const docs = express.Router({ mergeParams: true });
api.use("/documents/:id", docs);
docs.use(async (req, _res, next) => {
  check(/^[a-f\d]{24}$/.test(req.params.id), 404, "Document not found.");
  req.doc = await Document.findById(req.params.id);
  req.role = req.doc && roleOf(req.doc, req.user.id);
  check(req.role, 404, "Document unavailable or access removed.");
  if (req.doc.nextRoom) await finishRotation(req.doc);
  next();
});
docs.get("/", (req, res) => res.json(describe(req.doc, req.user.id)));
docs.post("/authorize", async (req, res) => {
  check(
    req.body.room === req.doc.room,
    403,
    "Room changed. Reopen this document.",
  );
  const colors = ["#375bca", "#af405e", "#337962", "#8555c9"];
  const session = live().prepareSession(req.user.id, {
    userInfo: {
      name: req.user.name,
      color: colors[parseInt(req.user.id.slice(-2), 16) % 4],
    },
  });
  session.allow(
    req.doc.room,
    writable(req.role) ? ["*:write"] : ["*:read", "room:presence:write"],
  );
  const { status, body } = await session.authorize();
  res.status(status).type("json").send(body);
});
docs.use((req, _res, next) => {
  check(writable(req.role), 403, "Read-only document.");
  next();
});
docs.post("/ai", limit("ai", 8), async (req, res) =>
  res.json(await write(req.body)),
);
docs.post("/touch", async (req, res) => {
  await Document.updateOne(
    { _id: req.doc.id },
    { $set: { updatedAt: new Date() } },
  );
  res.json({ ok: true });
});
docs.use((req, _res, next) => {
  check(req.role === "owner", 403, "Owner access required.");
  next();
});
docs.patch("/", async (req, res) => {
  req.doc.title = field(req.body.title);
  await req.doc.save();
  res.json(describe(req.doc, req.user.id));
});
// Store the destination first so a retry can recover a completed provider rename.
async function finishRotation(doc) {
  const provider = live();
  try {
    await provider.updateRoomId({
      currentRoomId: doc.room,
      newRoomId: doc.nextRoom,
    });
  } catch (error) {
    if (error.status !== 404) throw error;
    await provider.getRoom(doc.nextRoom);
  }
  doc.room = doc.nextRoom;
  doc.nextRoom = undefined;
  await doc.save();
}
docs.put("/members", async (req, res) => {
  const { doc, body } = req;
  check(["viewer", "editor", "remove"].includes(body.role));
  const user = await User.findOne({ email: emailOf(body.email) });
  check(user && user.id !== doc.owner, 400, "Choose another registered user.");
  const old = roleOf(doc, user.id);
  doc.members = doc.members.filter((m) => m.id !== user.id);
  if (body.role !== "remove")
    doc.members.push({ ...profile(user), role: body.role });
  if (old && old !== body.role) doc.nextRoom = randomUUID();
  await doc.save();
  if (doc.nextRoom) await finishRotation(doc);
  res.json(describe(doc, req.user.id));
});
docs.delete("/", async (req, res) => {
  const { doc } = req;
  try {
    await live().deleteRoom(doc.room);
  } catch (error) {
    if (error.status !== 404) throw error;
  }
  await Document.deleteOne({ _id: doc.id, room: doc.room });
  res.json({ ok: true });
});
app.use((_req, res) => res.status(404).json({ message: "Unknown route." }));
app.use((error, _req, res, _next) => {
  if (error.public)
    return res.status(error.status).json({ message: error.message });
  if (error.code === 11000)
    return res
      .status(409)
      .json({ message: "Already registered or duplicate request." });
  if (error.name === "VersionError")
    return res
      .status(409)
      .json({ message: "Document changed. Refresh and retry." });
  if ([400, 413].includes(error.status))
    return res
      .status(error.status)
      .json({ message: "Invalid request or payload size." });
  console.error(error.name, error.status);
  res
    .status(503)
    .json({ message: "Service unavailable. Check configuration and retry." });
});
export default app;
