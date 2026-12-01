const { test } = require("node:test");
const assert = require("node:assert/strict");
const { matches, matchRanges, rankTabs, rankHistory, isStrongTabMatch, parseUrl } = require("./search.js");

test("fuzzy matching is case-insensitive and preserves character order", () => {
  for (const [query, text, ranges] of [
    ["", "Firefox", []],
    ["ffx", "Firefox", [[0, 1], [4, 5], [6, 7]]],
    ["FXF", "Firefox", null],
    ["😀x", "😀 Firefox", [[0, 2], [9, 10]]],
    ["i\u0307x", "İx", [[0, 2]]],
    ["abc", "a---abc", [[4, 7]]],
    ["abc", "a--------a-b---c", [[9, 10], [11, 12], [15, 16]]],
    ["tabs", "Firefox", null]
  ]) {
    assert.equal(matches(query, text), ranges !== null, `${query} in ${text}`);
    assert.deepEqual(matchRanges(query, text), ranges, `${query} in ${text}`);
  }

  for (const [query, tabs, expected] of [
    ["github", [{ title: "Getting Help", url: "https://example.com/g/i/t/h/u/b" }, { title: "GitHub" }], [1, 0]],
    ["yt", [{ title: "Your latest activity" }, { title: "YouTube" }], [1, 0]],
    ["docs", [{ url: "https://example.com/docs" }, { title: "Docs" }], [1, 0]],
    ["firefox", [{ title: "Free Information on Firefox" }, { url: "https://firefox.com" }], [1, 0]],
    ["abc", [{ title: "a---b---c" }, { title: "x abc" }], [1, 0]],
    ["abc", [{ title: "a", url: "https://xyz.org/bc" }, { title: "ABC" }], [1]],
    ["tab", [{ title: "stable" }, { title: "my tab" }], [1, 0]],
    ["foo", [{ url: "https://xyz.org/foo" }, { title: "foo bar" }], [1, 0]],
    ["x", [{ title: "x one" }, { title: "x two" }, { title: "none" }], [0, 1]],
    ["", [{ title: "second" }, { title: "first" }], [0, 1]]
  ]) {
    assert.deepEqual(rankTabs(query, tabs), expected.map((index) => tabs[index]), query);
  }

  for (const [query, history, expected] of [
    ["gma", [{ title: "Gmail" }, { title: "Giant Mail" }], [0]],
    ["GML", [{ title: "Gmail" }, { url: "https://example.com/gml" }], [1]],
    ["docs", [{ title: "Other", url: "https://example.com/docs", lastVisitTime: 2 }, { title: "Docs", url: "https://example.com/", lastVisitTime: 1 }], [1, 0]],
    ["abc", [{ title: "ab", url: "https://example.com/c" }, { title: "abc" }], [1]]
  ]) {
    assert.deepEqual(rankHistory(query, history), expected.map((index) => history[index]), query);
  }

  for (const [query, text, ranges] of [
    ["abc", "a-b-c abc", [[6, 9]]],
    ["abc", "a-b-c", null],
    ["i\u0307x", "İx", [[0, 2]]]
  ]) {
    assert.deepEqual(matchRanges(query, text, true), ranges, `${query} in ${text}`);
  }

  for (const [query, tab, expected] of [
    ["git", { title: "GitHub" }, true],
    ["github", { url: "https://github.com/arctype" }, true],
    ["yt", { title: "YouTube - Mozilla Firefox" }, true],
    ["how to cook pasta", { title: "How to Cook Pasta - Recipes" }, true],
    ["how to cook pasta", { title: "how to quickly cook pasta" }, false],
    ["abc", { title: "a---xxb---xxc" }, false],
    ["docs", { url: "https://example.com/docs" }, false],
    ["", { title: "GitHub" }, false]
  ]) {
    assert.equal(isStrongTabMatch(query, tab), expected, query);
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
