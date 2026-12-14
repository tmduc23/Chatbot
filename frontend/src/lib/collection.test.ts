import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultCollectionName, isUnnamed } from "./collection.ts";

test("tên tạm: phần trước @, chữ thường, tối đa 60 ký tự", () => {
  assert.equal(defaultCollectionName("  An.Nguyen@Example.com "), "an.nguyen");
  assert.equal(defaultCollectionName(`${"a".repeat(80)}@x.io`), "a".repeat(60));
  assert.equal(defaultCollectionName("@x.io"), "me");
});

test("chưa đặt tên: chỉ khi đăng nhập bằng email và tên bộ trùng tên tạm", () => {
  const user = { kind: "token" as const, token: "t", email: "an@example.com" };
  assert.equal(isUnnamed("an", user), true);
  assert.equal(isUnnamed("Luận văn", user), false);
  assert.equal(isUnnamed("an", { kind: "key", key: "k" }), false);
  assert.equal(isUnnamed("an", null), false);
});
