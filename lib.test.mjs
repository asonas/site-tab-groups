import { test } from "node:test";
import assert from "node:assert/strict";
import { COLORS, matchRule, normalizeSettings, pageKey, resolveRule } from "./lib.js";

const rules = [
  { host: "example.com", title: "example", color: "yellow", ignoreQuery: false },
  { host: "docs.google.com", title: "docs", color: "blue", ignoreQuery: true },
];

test("a rule matches its host and subdomains, not lookalikes", () => {
  assert.equal(matchRule(rules, "https://example.com/app/board/x/")?.title, "example");
  assert.equal(matchRule(rules, "https://www.example.com/app/")?.title, "example");
  assert.equal(matchRule(rules, "https://notexample.com/"), null);
  assert.equal(matchRule(rules, "chrome://newtab/"), null);
});

test("the same page differs only in the fragment or a trailing slash", () => {
  assert.equal(pageKey(rules, "https://example.com/app/board/x/#a"), pageKey(rules, "https://example.com/app/board/x"));
  assert.notEqual(pageKey(rules, "https://example.com/app/board/x/?a=1"), pageKey(rules, "https://example.com/app/board/x/?a=2"));
});

test("ignoreQuery treats URLs that differ in the query as one page", () => {
  assert.equal(pageKey(rules, "https://docs.google.com/d/1/edit?usp=sharing"), pageKey(rules, "https://docs.google.com/d/1/edit"));
});

test("non-web URLs have no page key, so they are never deduplicated", () => {
  assert.equal(pageKey(rules, "chrome://newtab/"), null);
  assert.equal(pageKey(rules, ""), null);
});

test("settings drop rules without a host and turn unknown colors into auto", () => {
  const config = normalizeSettings({ rules: [{ host: " ", title: "x", color: "red" }, { host: "b.com", title: "b", color: "magenta" }] });
  assert.deepEqual(config.rules, [{ host: "b.com", title: "b", color: "auto", ignoreQuery: false }]);
  assert.equal(config.dedupe, true);
  assert.deepEqual(normalizeSettings({}).rules, []);
});

test("an empty title names the group after the host, and auto picks a stable color", () => {
  const rule = resolveRule({ host: "*.Example.org", title: "", color: "auto" });
  assert.equal(rule.title, "example.org");
  assert.ok(COLORS.includes(rule.color));
  assert.equal(rule.color, resolveRule({ host: "example.org", title: "", color: "auto" }).color);
  assert.equal(resolveRule({ host: "example.com", title: "board", color: "red" }).title, "board");
});

test("the most specific host wins regardless of rule order", () => {
  const nested = [{ host: "google.com", title: "google" }, { host: "drive.google.com", title: "drive" }];
  assert.equal(matchRule(nested, "https://drive.google.com/drive/my-drive")?.title, "drive");
  assert.equal(matchRule(nested, "https://mail.google.com/")?.title, "google");
  assert.equal(matchRule([{ host: "example.org" }], "https://team.example.org/posts/1")?.host, "example.org");
});

test("a rule with comma-separated hosts puts all of them in one group", () => {
  const [rule] = normalizeSettings({ rules: [{ host: " Drive.google.com ,, docs.google.com ", title: "", color: "auto" }] }).rules;
  assert.equal(rule.host, "drive.google.com, docs.google.com");
  const resolved = resolveRule(rule);
  assert.equal(resolved.title, "drive.google.com");
  assert.equal(resolved.color, resolveRule({ host: "drive.google.com", title: "", color: "auto" }).color);
  assert.equal(matchRule([rule], "https://docs.google.com/document/d/1/edit"), rule);
  assert.equal(matchRule([rule], "https://drive.google.com/drive/my-drive"), rule);
  assert.equal(matchRule([rule], "https://mail.google.com/"), null);
});

test("specificity counts the host that matched, not the rule's first host", () => {
  const mixed = [{ host: "a.example, google.com", title: "wide" }, { host: "docs.google.com", title: "docs" }];
  assert.equal(matchRule(mixed, "https://docs.google.com/")?.title, "docs");
  assert.equal(matchRule(mixed, "https://mail.google.com/")?.title, "wide");
});

test("every locale has every message the options page and the manifest use", async () => {
  const { readFileSync } = await import("node:fs");
  const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  const en = JSON.parse(read("./_locales/en/messages.json"));
  const ja = JSON.parse(read("./_locales/ja/messages.json"));
  assert.deepEqual(Object.keys(ja).sort(), Object.keys(en).sort());

  const used = [
    ...[...read("./options.html").matchAll(/data-i18n(?:-placeholder)?="(\w+)"/g)].map((m) => m[1]),
    ...[...read("./manifest.json").matchAll(/__MSG_(\w+)__/g)].map((m) => m[1]),
    ...[...read("./options.js").matchAll(/t\("(\w+)"/g)].map((m) => m[1]),
    ...COLORS.map((color) => `color_${color}`),
  ];
  for (const key of used) assert.ok(en[key], `missing message: ${key}`);
  // The Chrome Web Store rejects a description longer than 132 characters.
  for (const messages of [en, ja]) assert.ok(messages.extDescription.message.length <= 132);
});
