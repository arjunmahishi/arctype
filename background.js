browser.commands.onCommand.addListener(async (command, tab) => {
  if (command === "copy-url") {
    try {
      if (!tab?.url) throw new Error("No active tab URL");
      await navigator.clipboard.writeText(tab.url);
      await browser.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["copy-toast.js"]
      });
    } catch (error) {
      console.error("Could not copy the URL or show confirmation:", error);
    }
    return;
  }
  if (command !== "open-palette") return;

  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tab) throw new Error("No active tab");
    await browser.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["search.js", "palette.js"]
    });
  } catch (error) {
    console.error("Could not open the palette:", error);
  }
});

browser.runtime.onMessage.addListener((message) => {
  if (message.type === "list-tabs") return browser.tabs.query({});
  if (message.type === "list-history") return browser.history.search({ text: message.query, startTime: 0, maxResults: 50 });
  if (message.type === "switch-tab") {
    return browser.tabs.update(message.tabId, { active: true }).then((tab) =>
      browser.windows.update(tab.windowId, { focused: true })
    );
  }
  if (message.type === "new-tab") return browser.tabs.create(message.url ? { url: message.url } : {});
});
