require("dotenv").config();

const express = require("express");
const path = require("path");
const Database = require("better-sqlite3");
const cookieSession = require("cookie-session");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const TZ = process.env.TIMEZONE || "Asia/Kolkata";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "change-this-password";

const db = new Database(path.join(__dirname, "gods-own.sqlite"));
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS daily_results (
    result_date TEXT PRIMARY KEY,
    result TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )
`);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieSession({
  name: "godsown_session",
  keys: [process.env.SESSION_SECRET || "replace-this-session-secret"],
  httpOnly: true,
  sameSite: "lax",
  secure: false,
  maxAge: 1000 * 60 * 60 * 8
}));

function nowInIndia() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: TZ }));
}

function todayISO() {
  const d = nowInIndia();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function currentTimeMinutes() {
  const d = nowInIndia();
  return d.getHours() * 60 + d.getMinutes();
}

function isPublished() {
  return currentTimeMinutes() >= 16 * 60;
}

function validDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value || "");
}

function validResult(value) {
  return /^\d{6}$/.test(String(value || ""));
}

function requireAdmin(req, res, next) {
  if (!req.session || !req.session.admin) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

// Public API: only today's result is ever returned.
app.get("/api/today", (req, res) => {
  const date = todayISO();
  const row = db.prepare("SELECT result FROM daily_results WHERE result_date = ?").get(date);
  const published = isPublished();

  res.json({
    date,
    published,
    publishTime: "4:00 PM",
    result: published && row ? row.result : null,
    timezone: TZ
  });
});

// Admin authentication
app.post("/api/admin/login", (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    req.session.admin = true;
    return res.json({ ok: true });
  }
  res.status(401).json({ error: "Invalid username or password" });
});

app.post("/api/admin/logout", (req, res) => {
  req.session = null;
  res.json({ ok: true });
});

app.get("/api/admin/me", requireAdmin, (req, res) => {
  res.json({ ok: true, username: ADMIN_USERNAME });
});

// Admin can see/edit only a requested date; public API never exposes history.
app.get("/api/admin/result", requireAdmin, (req, res) => {
  const date = validDate(req.query.date) ? req.query.date : todayISO();
  const row = db.prepare("SELECT result, updated_at FROM daily_results WHERE result_date = ?").get(date);
  res.json({
    date,
    result: row ? row.result : "",
    updatedAt: row ? row.updated_at : null,
    publishTime: "4:00 PM",
    isToday: date === todayISO(),
    published: date === todayISO() && isPublished()
  });
});

app.put("/api/admin/result", requireAdmin, (req, res) => {
  const { date, result } = req.body;

  if (!validDate(date)) {
    return res.status(400).json({ error: "Invalid date" });
  }
  if (!validResult(result)) {
    return res.status(400).json({ error: "Result must be exactly 6 digits" });
  }

  const updatedAt = new Date().toISOString();
  db.prepare(`
    INSERT INTO daily_results (result_date, result, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(result_date)
    DO UPDATE SET result = excluded.result, updated_at = excluded.updated_at
  `).run(date, String(result), updatedAt);

  res.json({ ok: true, date, result: String(result), updatedAt });
});

app.delete("/api/admin/result", requireAdmin, (req, res) => {
  const date = req.body.date;
  if (!validDate(date)) {
    return res.status(400).json({ error: "Invalid date" });
  }
  db.prepare("DELETE FROM daily_results WHERE result_date = ?").run(date);
  res.json({ ok: true });
});

app.use(express.static(path.join(__dirname, "public")));

app.get("*splat", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`GODS OWN running at http://localhost:${PORT}`);
  console.log(`Timezone: ${TZ}; automatic publish time: 4:00 PM`);
});
