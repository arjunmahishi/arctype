(() => {
  const sources = { tabs: true, history: true, google: true };
  const existing = document.getElementById("arctype-palette");
  if (existing) {
    existing.dispatchEvent(new Event("arctype-close"));
    return;
  }

  const previousFocus = document.activeElement;
  const host = document.createElement("div");
  host.id = "arctype-palette";
  host.style.setProperty("all", "initial", "important");
  host.style.setProperty("position", "fixed", "important");
  host.style.setProperty("inset", "0", "important");
  host.style.setProperty("z-index", "2147483647", "important");
  const shadow = host.attachShadow({ mode: "closed" });
  const stylesheet = new CSSStyleSheet();
  stylesheet.replaceSync(`
      * { box-sizing: border-box; }
      .backdrop { position: fixed; inset: 0; display: grid; place-items: center; background: #0b081477; font: 14px system-ui, sans-serif; animation: fade-in 140ms ease-out; }
      .palette { width: min(600px, calc(100vw - 32px)); max-height: min(70vh, 600px); display: flex; flex-direction: column; overflow: hidden; color: #f7f5fa; background: #272331eb; backdrop-filter: blur(24px); border: 1px solid #ffffff30; border-radius: 18px; box-shadow: 0 24px 80px #08051080, 0 2px 12px #08051040; }
      .search { display: flex; align-items: center; gap: 14px; padding: 0 22px; border-bottom: 1px solid #ffffff18; }
      .search svg { width: 20px; height: 20px; flex: none; color: #bdb4cb; }
      input { width: 100%; min-width: 0; padding: 23px 0; border: 0; outline: 0; color: inherit; background: transparent; font: inherit; font-size: 18px; }
      input::placeholder { color: #aaa2b5; }
      .results { overflow-y: auto; padding: 8px; }
      .group { padding: 11px 12px 6px; color: #aaa1b7; font-size: 10px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; }
      .result { display: flex; align-items: center; gap: 12px; width: 100%; padding: 10px 12px; border: 0; border-radius: 10px; color: inherit; background: transparent; text-align: left; font: inherit; cursor: pointer; }
      .result[aria-selected="true"] { background: #bda6e42e; }
      .icon { display: grid; place-items: center; flex: none; width: 32px; height: 32px; border-radius: 9px; color: #d3c3ec; background: #ffffff12; font-size: 17px; }
      .icon img, .icon svg { width: 18px; height: 18px; object-fit: contain; }
      .copy { min-width: 0; flex: 1; }
      .title, .detail { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .title { font-weight: 550; }
      .detail { margin-top: 3px; color: #b6adbf; font-size: 12px; }
      mark { color: #e3caff; background: transparent; font-weight: 700; }
      .hint { display: none; flex: none; color: #d1c5df; font-size: 16px; }
      .result[aria-selected="true"] .hint { display: block; }
      .status { padding: 0 20px; color: #ffb4b4; }
      .status:not(:empty) { padding: 10px 20px; }
      @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
      @media (prefers-reduced-motion: reduce) { .backdrop { animation: none; } }
  `);
  shadow.adoptedStyleSheets = [stylesheet];
  shadow.innerHTML = `
    <div class="backdrop">
      <div class="palette" role="dialog" aria-label="Tab palette" aria-modal="true">
        <div class="search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m16 16 4 4"></path></svg>
          <input type="text" role="combobox" aria-label="Search or enter a URL" aria-autocomplete="list" aria-expanded="true" aria-controls="results" placeholder="Search or enter a URL" autocomplete="off" spellcheck="false">
        </div>
        <div id="results" class="results" role="listbox" aria-label="Actions"></div>
        <div class="status" role="status"></div>
      </div>
    </div>`;
  document.documentElement.append(host);

  const backdrop = shadow.querySelector(".backdrop");
  const input = shadow.querySelector("input");
  const results = shadow.querySelector(".results");
  const status = shadow.querySelector(".status");
  let tabs = [];
  let tabsLoaded = false;
  let history = [];
  let historyTimer;
  let historyRequest = 0;
  const tabIcons = new Map();
  let actions = [];
  let selected = 0;

  function close() {
    clearTimeout(historyTimer);
    historyRequest++;
    for (const type of ["keydown", "keypress", "keyup"]) window.removeEventListener(type, handleKey, true);
    host.remove();
    if (previousFocus instanceof HTMLElement) previousFocus.focus();
  }
  host.addEventListener("arctype-close", close);

  async function run(action) {
    try {
      await browser.runtime.sendMessage(action.message);
      close();
    } catch (error) {
      status.textContent = `Could not complete action: ${error.message}`;
    }
  }

  function highlight(element, text, query, contiguous = false) {
    const ranges = arctypeSearch.matchRanges(query, text, contiguous);
    if (!ranges || ranges.length === 0) {
      element.textContent = text;
      return;
    }
    let index = 0;
    for (const [start, end] of ranges) {
      element.append(document.createTextNode(text.slice(index, start)));
      const mark = document.createElement("mark");
      mark.textContent = text.slice(start, end);
      element.append(mark);
      index = end;
    }
    element.append(document.createTextNode(text.slice(index)));
  }

  function tabActions(tabs) {
    return tabs.map((tab) => ({ group: "Tabs", title: tab.title || tab.url || "Untitled tab", detail: tab.url || "", icon: tab.favIconUrl, message: { type: "switch-tab", tabId: tab.id } }));
  }

  function historyActions(query, shownTabs) {
    if (!tabsLoaded) return [];
    return arctypeSearch.rankHistory(query, history)
      .filter((item) => item.url && !shownTabs.some((tab) => tab.url === item.url))
      .map((item) => {
        const openTab = tabs.find((tab) => tab.url === item.url);
        return { group: "History", title: item.title || item.url, detail: item.url, message: openTab ? { type: "switch-tab", tabId: openTab.id } : { type: "new-tab", url: item.url } };
      });
  }

  function render(preserveSelection = false) {
    const previousMessage = preserveSelection && JSON.stringify(actions[selected]?.message);
    const query = input.value.trim();
    const url = arctypeSearch.parseUrl(query);
    actions = [];
    if (url) actions.push({ group: "Open URL", title: "Open URL in new tab", detail: url, message: { type: "new-tab", url } });
    const rankedTabs = sources.tabs ? arctypeSearch.rankTabs(query, tabs) : [];
    if (query) {
      const strongTabs = rankedTabs.filter((tab) => arctypeSearch.isStrongTabMatch(query, tab));
      actions.push(...tabActions(strongTabs));
      if (sources.google) {
        const searchUrl = `https://www.google.com/search?${new URLSearchParams({ q: query })}`;
        actions.push({ group: "Search", title: "Search Google", detail: query, message: { type: "new-tab", url: searchUrl } });
      }
      if (sources.history) actions.push(...historyActions(query, strongTabs));
    } else {
      actions.push(...tabActions(rankedTabs));
    }
    actions.push({ group: "Actions", title: "New tab", detail: "Open a blank tab", message: { type: "new-tab" } });
    if (previousMessage) {
      const previousIndex = actions.findIndex((action) => JSON.stringify(action.message) === previousMessage);
      selected = previousIndex === -1 ? 0 : previousIndex;
    }
    selected = Math.min(selected, actions.length - 1);
    results.replaceChildren();
    let group;
    actions.forEach((action, index) => {
      if (action.group !== group) {
        group = action.group;
        const heading = document.createElement("div");
        heading.className = "group";
        heading.setAttribute("role", "presentation");
        heading.textContent = group;
        results.append(heading);
      }
      const button = document.createElement("button");
      button.type = "button";
      button.tabIndex = -1;
      button.id = `result-${index}`;
      button.className = "result";
      button.setAttribute("role", "option");
      button.setAttribute("aria-selected", String(index === selected));
      let icon = action.group === "Tabs" && tabIcons.get(action.message.tabId);
      if (!icon) {
        icon = document.createElement("span");
        icon.className = "icon";
        icon.setAttribute("aria-hidden", "true");
        if (action.group === "Search") {
          icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"></path></svg>';
        } else {
          icon.textContent = action.group === "Tabs" ? "◈" : action.group === "History" ? "◷" : "+";
        }
        if (action.icon) {
          const image = document.createElement("img");
          image.alt = "";
          image.referrerPolicy = "no-referrer";
          image.addEventListener("error", () => image.remove());
          image.addEventListener("load", () => { icon.firstChild.remove(); }, { once: true });
          image.src = action.icon;
          icon.append(image);
        }
        if (action.group === "Tabs") tabIcons.set(action.message.tabId, icon);
      }
      const copy = document.createElement("span");
      copy.className = "copy";
      const title = document.createElement("span");
      title.className = "title";
      const detail = document.createElement("span");
      detail.className = "detail";
      if (action.group === "Tabs" || action.group === "History") {
        highlight(title, action.title, query, action.group === "History");
        highlight(detail, action.detail, query, action.group === "History");
      } else {
        title.textContent = action.title;
        detail.textContent = action.detail;
      }
      copy.append(title, detail);
      const hint = document.createElement("span");
      hint.className = "hint";
      hint.setAttribute("aria-hidden", "true");
      hint.textContent = "↵";
      button.append(icon, copy, hint);
      button.addEventListener("mousedown", (event) => event.preventDefault());
      button.addEventListener("click", () => run(action));
      results.append(button);
    });
    input.setAttribute("aria-activedescendant", `result-${selected}`);
  }

  input.addEventListener("input", () => {
    selected = 0;
    status.textContent = "";
    history = [];
    clearTimeout(historyTimer);
    const request = ++historyRequest;
    const query = input.value.trim();
    render();
    if (sources.history && query) {
      historyTimer = setTimeout(() => {
        browser.runtime.sendMessage({ type: "list-history", query }).then((matches) => {
          if (request !== historyRequest) return;
          history = matches;
          render(true);
        }).catch((error) => {
          if (request !== historyRequest) return;
          status.textContent = `Could not load history: ${error.message}`;
        });
      }, 200);
    }
  });
  function handleKey(event) {
    if (event.target !== host) return;
    event.stopImmediatePropagation();
    if (event.type !== "keydown") return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "Tab") {
      event.preventDefault();
      input.focus();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      shadow.getElementById(`result-${selected}`).setAttribute("aria-selected", "false");
      selected = (selected + (event.key === "ArrowDown" ? 1 : -1) + actions.length) % actions.length;
      const result = shadow.getElementById(`result-${selected}`);
      result.setAttribute("aria-selected", "true");
      input.setAttribute("aria-activedescendant", result.id);
      result.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && shadow.activeElement === input && actions[selected]) {
      event.preventDefault();
      run(actions[selected]);
    }
  }
  for (const type of ["keydown", "keypress", "keyup"]) window.addEventListener(type, handleKey, true);
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) close();
  });
  input.focus();
  render();
  if (sources.tabs || sources.history) {
    browser.runtime.sendMessage({ type: "list-tabs" }).then((openTabs) => {
      tabs = openTabs;
      tabsLoaded = true;
      render(true);
    }).catch((error) => {
      status.textContent = `Could not load tabs: ${error.message}`;
    });
  }
})();
