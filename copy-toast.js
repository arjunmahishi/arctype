(() => {
  document.getElementById("arctype-copy-toast")?.remove();
  const host = document.createElement("div");
  host.id = "arctype-copy-toast";
  host.style.setProperty("all", "initial", "important");
  host.style.setProperty("position", "fixed", "important");
  host.style.setProperty("top", "20px", "important");
  host.style.setProperty("right", "20px", "important");
  host.style.setProperty("z-index", "2147483647", "important");
  host.style.setProperty("pointer-events", "none", "important");
  const shadow = host.attachShadow({ mode: "closed" });
  const stylesheet = new CSSStyleSheet();
  stylesheet.replaceSync(`
    .toast { padding: 10px 14px; color: #f7f5fa; background: #272331eb; border: 1px solid #ffffff30; border-radius: 10px; box-shadow: 0 4px 16px #08051040; font: 13px system-ui, sans-serif; }
  `);
  shadow.adoptedStyleSheets = [stylesheet];
  shadow.innerHTML = '<div class="toast" role="status">URL copied</div>';
  document.documentElement.append(host);
  setTimeout(() => host.remove(), 1800);
})();
