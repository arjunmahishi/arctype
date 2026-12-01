const { test } = require("node:test");
const assert = require("node:assert/strict");
const { matches, parseUrl } = require("./search.js");

test("fuzzy matching is case-insensitive and preserves character order", () => {
  for (const [query, text, expected] of [
    ["", "Firefox", true],
    ["ffx", "Firefox", true],
    ["FXF", "Firefox", false],
    ["😀x", "😀 Firefox", true],
    ["tabs", "Firefox", false]
  ]) {
    assert.equal(matches(query, text), expected, `${query} in ${text}`);
  }
});

test("URLs open over HTTP or HTTPS without treating searches as URLs", () => {
  for (const [input, expected] of [
    [" example.com/path ", "https://example.com/path"],
    ["http://localhost:3000", "http://localhost:3000/"],
    ["localhost:3000", "https://localhost:3000/"],
    ["https://example.com", "https://example.com/"],
    ["firefox tabs", null],
    ["firefox", null],
    ["ftp://example.com", null],
    ["https://", null],
    ["", null]
  ]) {
    assert.equal(parseUrl(input), expected, input);
  }
});
