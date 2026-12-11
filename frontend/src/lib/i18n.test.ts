import assert from "node:assert/strict";
import test from "node:test";
import { DICTS, defaultLang, parseLang, suggestionsFor } from "./i18n.ts";
import { parseSseEvent, friendlyError, ApiError } from "./api.ts";
import { cleanDraft, plainAnswer, sourceLabel } from "./citations.ts";
import { relativeTime } from "./history.ts";

test("parseLang / defaultLang", () => {
  assert.equal(parseLang("en"), "en");
  assert.equal(parseLang("fr"), null);
  assert.equal(defaultLang(["vi-VN", "en"]), "vi");
  assert.equal(defaultLang(["en-US"]), "en");
});

test("hai bảng chữ có cùng bộ key", () => {
  assert.deepEqual(Object.keys(DICTS.en).sort(), Object.keys(DICTS.vi).sort());
});

test("gợi ý qasper: 4 câu README, 2 câu phải từ chối, cùng nội dung ở cả 2 ngôn ngữ", () => {
  const en = suggestionsFor("qasper", "en");
  assert.equal(en.length, 4);
  assert.equal(en.filter((s) => s.refuse).length, 2);
  assert.deepEqual(suggestionsFor("qasper", "vi"), en);
  assert.equal(suggestionsFor("khac", "en")[0].text, "What are these documents about?");
});

test("parseSseEvent: delta, done, comment, JSON hỏng", () => {
  assert.deepEqual(parseSseEvent('event: delta\ndata: {"text":"Xin "}'), { kind: "delta", data: { text: "Xin " } });
  assert.deepEqual(parseSseEvent("event: done\r\ndata: {\"answer\":\"a\"}"), { kind: "done", data: { answer: "a" } });
  assert.equal(parseSseEvent(": open"), null);
  assert.equal(parseSseEvent("event: delta\ndata: {oops"), null);
});

test("friendlyError tiếng Anh", () => {
  assert.match(friendlyError(new ApiError(429, "Too many requests. Try again in 7 seconds."), "en"), /7 seconds/);
  assert.match(friendlyError(new ApiError(503, "x"), "en"), /busy/);
  assert.match(friendlyError(new Error("boom"), "en"), /console/);
});

test("cleanDraft bỏ dấu hiệu từ chối; plainAnswer đổi [Source n] -> [n]", () => {
  assert.equal(cleanDraft("Không đủ thông tin. INSUFFICIENT_CONTEXT"), "Không đủ thông tin.");
  assert.equal(plainAnswer("Có **14** người [Source 1][Source 2]."), "Có 14 người [1][2].");
});

test("nhãn trang và thời gian tiếng Anh", () => {
  assert.equal(sourceLabel("a.pdf", 3, "en"), "a.pdf · p. 3");
  assert.equal(sourceLabel("a.pdf", 3), "a.pdf · trang 3");
  const now = new Date("2026-12-11T10:00:00Z");
  assert.equal(relativeTime("2026-12-11T09:55:00Z", now, "en"), "5 min ago");
  assert.equal(relativeTime("2026-12-11T09:55:00Z", now), "5 phút trước");
});
