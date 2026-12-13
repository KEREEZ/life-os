import test from "node:test";
import assert from "node:assert/strict";
import { getAdminDesk, adminLink } from "../src/lib/admin-queue.ts";

const monday = new Date(2026, 11, 14, 13);
const task = (id, extra = {}) => ({id, title: id, domainId: "admin", type: "task", status: "active", ...extra});

test("Admin does not pull in tasks from other domains or completed work", () => {
  const data = getAdminDesk([
    task("admin-action"), task("study", {domainId: "growth"}),
    task("done", {status: "done"}), task("archived", {status: "archived"}),
  ], "admin", monday);
  assert.deepEqual(data.next.map(x => x.id), ["admin-action"]);
  assert.equal(data.waiting.length, 0);
});

test("prioritize due tasks, identify 7-day deadlines, and keep waiting separate", () => {
  const data = getAdminDesk([
    task("no date"), task("later", {dueDate: "2026-12-22T10:00:00"}),
    task("waiting", {metadata: {adminStage: "waiting"}, dueDate: "2026-12-14T17:00:00"}),
    task("today", {dueDate: "2026-12-14T10:00:00"}),
    task("overdue", {dueDate: "2026-12-13T12:00:00"}),
    task("next week", {scheduledAt: "2026-12-21T10:00:00"}),
    task("invalid", {dueDate: "broken"}),
  ], "admin", monday);
  assert.deepEqual(data.next.map(x => x.id), ["overdue", "today", "next week", "later", "no date", "invalid"]);
  assert.deepEqual(data.waiting.map(x => x.id), ["waiting"]);
  assert.equal(data.overdue, 1);
  assert.equal(data.dueSoon, 3);
});

test("only active notes, documents, and bookmarks appear as Admin references", () => {
  const data = getAdminDesk([
    task("note", {type: "note"}), task("doc", {type: "document"}),
    task("link", {type: "bookmark"}), task("elsewhere", {domainId: "growth", type: "document"}),
    task("archived", {type: "note", status: "archived"}),
  ], "admin", monday);
  assert.deepEqual(data.references.map(x => x.id).sort(), ["doc", "link", "note"]);
});

test("bookmark links accept web protocols only", () => {
  assert.equal(adminLink("https://example.com/faculty"), "https://example.com/faculty");
  assert.equal(adminLink("javascript:alert(1)"), null);
  assert.equal(adminLink("file:///C:/test"), null);
  assert.equal(adminLink("https://user:pass@example.com"), null);
  assert.equal(adminLink(42), null);
});
