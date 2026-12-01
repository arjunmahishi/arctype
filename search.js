(() => {
  function match(query, text, contiguous = false) {
    const lowerQuery = query.toLowerCase();
    const lowerText = text.toLowerCase();
    if (!lowerQuery) return { score: 0, ranges: [] };

    const offsets = [];
    let originalIndex = 0;
    for (const character of text) {
      for (let i = 0; i < character.toLowerCase().length; i++) {
        offsets.push([originalIndex, originalIndex + character.length]);
      }
      originalIndex += character.length;
    }
    const characters = [];
    let offset = 0;
    for (const character of lowerText) {
      characters.push({ character, start: offsets[offset][0], end: offsets[offset + character.length - 1][1] });
      offset += character.length;
    }

    let previous = null;
    for (const character of lowerQuery) {
      const current = new Array(characters.length);
      // Track the best earlier match so gap scoring stays linear in the text length.
      let bestGap = null;
      for (let i = 0; i < characters.length; i++) {
        const gap = previous && previous[i - 2];
        if (gap && (!bestGap || gap.score + gap.index > bestGap.score + bestGap.index)) bestGap = gap;
        if (characters[i].character !== character) continue;
        const boundary = i === 0 || !/[\p{L}\p{N}]/u.test(characters[i - 1].character);
        const bonus = (boundary ? 8 : 0) + (i === 0 ? 4 : 0);
        if (!previous) {
          current[i] = { score: bonus, index: i, previous: null };
          continue;
        }
        const adjacent = previous[i - 1];
        const gapScore = !contiguous && bestGap ? bestGap.score - (i - bestGap.index - 1) : -Infinity;
        const adjacentScore = adjacent ? adjacent.score + 10 : -Infinity;
        if (gapScore === -Infinity && adjacentScore === -Infinity) continue;
        const best = adjacentScore >= gapScore ? adjacent : bestGap;
        current[i] = { score: Math.max(adjacentScore, gapScore) + bonus, index: i, previous: best };
      }
      previous = current;
    }
    let best = null;
    for (const candidate of previous) {
      if (candidate && (!best || candidate.score > best.score)) best = candidate;
    }
    if (!best) return null;
    const score = best.score + (lowerQuery === lowerText ? 100 : 0);
    const ranges = [];
    for (let node = best; node; node = node.previous) {
      const { start, end } = characters[node.index];
      if (ranges.length && end >= ranges[0][0]) ranges[0][0] = Math.min(start, ranges[0][0]);
      else ranges.unshift([start, end]);
    }
    return { score, ranges };
  }

  function matchRanges(query, text, contiguous = false) {
    return match(query, text, contiguous)?.ranges ?? null;
  }

  function matches(query, text) {
    return match(query, text) !== null;
  }

  function rankItems(query, items, contiguous) {
    if (!query) return items;
    const lowerQuery = query.toLowerCase();
    return items.map((item, index) => {
      const title = match(query, item.title || "", contiguous);
      const url = match(query, item.url || "", contiguous);
      const hostname = item.url && URL.canParse(item.url) ? new URL(item.url).hostname.toLowerCase() : "";
      const domainBonus = hostname.split(".").includes(lowerQuery) ? 30 : 0;
      return {
        item, index,
        score: Math.max(title ? title.score + 5 : -Infinity, url ? url.score + domainBonus : -Infinity)
      };
    }).filter((result) => result.score !== -Infinity)
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .map((result) => result.item);
  }

  function rankTabs(query, tabs) {
    return rankItems(query, tabs, false);
  }

  function rankHistory(query, history) {
    return rankItems(query, history, true);
  }

  function isStrongTabMatch(query, tab) {
    if (!query) return false;
    const terms = query.toLowerCase().split(/\s+/);
    const hostname = tab.url && URL.canParse(tab.url) ? new URL(tab.url).hostname : "";
    return [tab.title || "", hostname].some((text) => {
      const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
      const initials = text.replace(/([\p{Ll}\d])(\p{Lu})/gu, "$1 $2").toLowerCase()
        .match(/[\p{L}\p{N}]+/gu)?.map((word) => word[0]).join("") || "";
      return words.some((_, i) => terms.every((term, j) => words[i + j]?.startsWith(term))) ||
        (terms.length === 1 && terms[0].length > 1 && initials.startsWith(terms[0]));
    });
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

  globalThis.arctypeSearch = { matches, matchRanges, rankTabs, rankHistory, isStrongTabMatch, parseUrl };
  if (typeof module !== "undefined") module.exports = globalThis.arctypeSearch;
})();
