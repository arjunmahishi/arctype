const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");

test("copy URL command writes the active URL before showing confirmation", async () => {
  for (const [tab, failCopy, expected] of [
    [{ id: 7, url: "https://example.com/path?q=1#part" }, false, ["copy", "toast"]],
    [{ id: 7, url: "https://example.com/" }, true, ["copy"]],
    [{ id: 7 }, false, []],
    [undefined, false, []]
  ]) {
    const calls = [];
    let onCommand;
    const browser = {
      commands: { onCommand: { addListener: (listener) => { onCommand = listener; } } },
      runtime: { onMessage: { addListener: () => {} } },
      scripting: { executeScript: async ({ target, files }) => {
        assert.equal(target.tabId, tab.id);
        assert.equal(files[0], "copy-toast.js");
        calls.push("toast");
      } }
    };
    const navigator = { clipboard: { writeText: async (url) => {
      assert.equal(url, tab.url);
      calls.push("copy");
      if (failCopy) throw new Error("Clipboard unavailable");
    } } };
    vm.runInNewContext(readFileSync("background.js", "utf8"), { browser, navigator, console: { error: () => {} } });
    await onCommand("copy-url", tab);
    assert.deepEqual(calls, expected);
  }
});

test("history requests search for up to 50 matching URLs", async () => {
  for (const [query, fail] of [["docs", false], ["older page", false], ["docs", true]]) {
    let onMessage;
    const history = [{ url: "https://example.com/" }];
    const browser = {
      commands: { onCommand: { addListener: () => {} } },
      runtime: { onMessage: { addListener: (listener) => { onMessage = listener; } } },
      history: { search: async (options) => {
        assert.equal(options.text, query);
        assert.equal(options.startTime, 0);
        assert.equal(options.maxResults, 50);
        if (fail) throw new Error("History unavailable");
        return history;
      } }
    };
    vm.runInNewContext(readFileSync("background.js", "utf8"), { browser });
    if (fail) await assert.rejects(onMessage({ type: "list-history", query }), /History unavailable/);
    else assert.equal(await onMessage({ type: "list-history", query }), history);
  }
});
