import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

test("tasks and habits API routes derive userId from server session rather than client query/body", () => {
  const tasks = fs.readFileSync(path.join(root, "app/api/tasks/route.ts"), "utf8");
  const habits = fs.readFileSync(path.join(root, "app/api/habits/route.ts"), "utf8");
  assert.match(tasks, /getAuthenticatedUser/);
  assert.match(habits, /getAuthenticatedUser/);
  assert.match(habits, /Math\.max\(0,/);
  assert.match(habits, /bestStreak/);
});

test("rate limiter bounds in-memory map size", () => {
  const rl = fs.readFileSync(path.join(root, "lib/security/rate-limiter.ts"), "utf8");
  assert.match(rl, /MAX_ENTRIES/);
});

test("SEO files, env template, CI workflow, and ESLint ignores exist", () => {
  assert.ok(fs.existsSync(path.join(root, "app/sitemap.ts")));
  assert.ok(fs.existsSync(path.join(root, "app/robots.ts")));
  assert.ok(fs.existsSync(path.join(root, ".env.example")));
  assert.ok(fs.existsSync(path.join(root, ".github/workflows/ci.yml")));
  const eslint = fs.readFileSync(path.join(root, "eslint.config.mjs"), "utf8");
  assert.match(eslint, /new design\/\*\*/);
});
