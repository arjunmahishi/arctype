(() => {
  function matchRanges(query, text) {
    const lowerText = text.toLowerCase();
    const offsets = [];
    let originalIndex = 0;
    for (const character of text) {
      for (let i = 0; i < character.toLowerCase().length; i++) {
        offsets.push([originalIndex, originalIndex + character.length]);
      }
      originalIndex += character.length;
    }
    const ranges = [];
    let index = 0;
    for (const character of query.toLowerCase()) {
      index = lowerText.indexOf(character, index);
      if (index === -1) return null;
      const start = offsets[index][0];
      const end = offsets[index + character.length - 1][1];
      const previous = ranges[ranges.length - 1];
      if (previous && previous[1] >= start) previous[1] = Math.max(previous[1], end);
      else ranges.push([start, end]);
      index += character.length;
    }
    return ranges;
  }

  function matches(query, text) {
    return matchRanges(query, text) !== null;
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

  globalThis.arctypeSearch = { matches, matchRanges, parseUrl };
  if (typeof module !== "undefined") module.exports = globalThis.arctypeSearch;
})();
