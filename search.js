(() => {
  function matches(query, text) {
    query = query.toLowerCase();
    text = text.toLowerCase();
    let index = 0;
    for (const character of query) {
      index = text.indexOf(character, index);
      if (index === -1) return false;
      index += character.length;
    }
    return true;
  }

  function parseUrl(input) {
    const value = input.trim();
    if (!value || /\s/.test(value)) return null;
    const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(value);
    try {
      const url = new URL(hasScheme ? value : `https://${value}`);
      if (!["http:", "https:"].includes(url.protocol)) return null;
      if (!hasScheme && !url.hostname.includes(".") && url.hostname !== "localhost") return null;
      return url.href;
    } catch {
      return null;
    }
  }

  globalThis.arctypeSearch = { matches, parseUrl };
  if (typeof module !== "undefined") module.exports = globalThis.arctypeSearch;
})();
