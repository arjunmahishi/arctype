(() => {
  const existing = document.getElementById("arctype-palette");
  if (existing) {
    existing.remove();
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
      .backdrop { position: fixed; inset: 0; display: grid; place-items: center; background: #0009; font: 14px system-ui, sans-serif; }
      .palette { width: min(600px, calc(100vw - 32px)); max-height: min(70vh, 600px); display: flex; flex-direction: column; overflow: hidden; color: #f6f4fa; background: #24212b; border: 1px solid #ffffff26; border-radius: 14px; box-shadow: 0 20px 80px #0009; }
      input { width: 100%; padding: 20px; border: 0; border-bottom: 1px solid #ffffff1a; outline: 0; color: inherit; background: transparent; font: inherit; font-size: 17px; }
      input::placeholder { color: #aaa5b4; }
      .results { overflow-y: auto; padding: 8px; }
      .result { display: block; width: 100%; padding: 10px 12px; border: 0; border-radius: 8px; color: inherit; background: transparent; text-align: left; font: inherit; cursor: pointer; }
      .result[aria-selected="true"] { background: #6f5b9e; }
      .title, .detail { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .detail { margin-top: 3px; color: #ccc5d8; font-size: 12px; }
      .status { padding: 0 20px; color: #ffb4b4; }
      .status:not(:empty) { padding: 10px 20px; }
  `);
  shadow.adoptedStyleSheets = [stylesheet];
  shadow.innerHTML = `
    <div class="backdrop">
      <div class="palette" role="dialog" aria-label="Tab palette" aria-modal="true">
        <input type="text" role="combobox" aria-label="Search tabs or enter a URL" aria-autocomplete="list" aria-expanded="true" aria-controls="results" placeholder="Search tabs or enter a URL" autocomplete="off" spellcheck="false">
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
  let actions = [];
  let selected = 0;

  function close() {
    host.remove();
    if (previousFocus instanceof HTMLElement) previousFocus.focus();
  }

  async function run(action) {
    try {
      await browser.runtime.sendMessage(action.message);
      close();
    } catch (error) {
      status.textContent = `Could not complete action: ${error.message}`;
    }
  }

  function render() {
    const query = input.value.trim();
    const url = arctypeSearch.parseUrl(query);
    actions = [];
    if (url) actions.push({ title: "Open URL in new tab", detail: url, message: { type: "new-tab", url } });
    for (const tab of tabs) {
      if (arctypeSearch.matches(query, tab.title || "") || arctypeSearch.matches(query, tab.url || "")) {
        actions.push({ title: tab.title || tab.url || "Untitled tab", detail: tab.url || "", message: { type: "switch-tab", tabId: tab.id } });
      }
    }
    actions.push({ title: "New tab", detail: "Open a blank tab", message: { type: "new-tab" } });
    selected = Math.min(selected, actions.length - 1);
    results.replaceChildren();
    actions.forEach((action, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.tabIndex = -1;
      button.id = `result-${index}`;
      button.className = "result";
      button.setAttribute("role", "option");
      button.setAttribute("aria-selected", String(index === selected));
      const title = document.createElement("span");
      title.className = "title";
      title.textContent = action.title;
      const detail = document.createElement("span");
      detail.className = "detail";
      detail.textContent = action.detail;
      button.append(title, detail);
      button.addEventListener("mousedown", (event) => event.preventDefault());
      button.addEventListener("click", () => run(action));
      results.append(button);
    });
    input.setAttribute("aria-activedescendant", `result-${selected}`);
  }

  input.addEventListener("input", () => {
    selected = 0;
    status.textContent = "";
    render();
  });
  shadow.addEventListener("keydown", (event) => {
    event.stopPropagation();
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "Tab") {
      event.preventDefault();
      input.focus();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      selected = (selected + (event.key === "ArrowDown" ? 1 : -1) + actions.length) % actions.length;
      render();
      results.children[selected].scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && event.target === input && actions[selected]) {
      event.preventDefault();
      run(actions[selected]);
    }
  });
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) close();
  });
  input.focus();
  render();
  browser.runtime.sendMessage({ type: "list-tabs" }).then((openTabs) => {
    tabs = openTabs;
    render();
  }).catch((error) => {
    status.textContent = `Could not load tabs: ${error.message}`;
  });
})();
