const { test } = require("node:test");
const assert = require("node:assert/strict");
const { matches, matchRanges, parseUrl } = require("./search.js");

test("fuzzy matching is case-insensitive and preserves character order", () => {
  for (const [query, text, ranges] of [
    ["", "Firefox", []],
    ["ffx", "Firefox", [[0, 1], [4, 5], [6, 7]]],
    ["FXF", "Firefox", null],
    ["😀x", "😀 Firefox", [[0, 2], [9, 10]]],
    ["i\u0307x", "İx", [[0, 2]]],
    ["tabs", "Firefox", null]
  ]) {
    assert.equal(matches(query, text), ranges !== null, `${query} in ${text}`);
    assert.deepEqual(matchRanges(query, text), ranges, `${query} in ${text}`);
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
