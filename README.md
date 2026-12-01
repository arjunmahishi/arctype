# Arctype

A simple Firefox command palette for switching tabs, searching Google, and opening new tabs.

## Install temporarily

1. Open `about:debugging` in Firefox and select **This Firefox**.
2. Select **Load Temporary Add-on** and choose `manifest.json` in this directory.
3. On a regular web page, press **Ctrl+T** on macOS or **Ctrl+Shift+Y** elsewhere.

Type to fuzzy-search tab titles and URLs or search Google. Use the arrow keys and Enter to select an action, or Escape to close the palette. Enter an HTTP or HTTPS URL to open it in a new tab; URLs without a scheme use HTTPS and must contain a dot or be `localhost`. The **New tab** action opens Firefox's default new-tab page.

The palette cannot open on restricted pages such as `about:newtab` or `addons.mozilla.org`. A temporary add-on is removed when Firefox restarts. You can change the shortcut in Firefox's add-on settings.

## Search ranking

A tab matches when the query’s characters appear in order in either its title or its full URL; they do not need to be adjacent. Matching is case-insensitive, and the query must match one field on its own.

Results are ranked by the best match in either field. Exact matches, consecutive characters, and matches at word or domain boundaries score higher; gaps score lower. Title matches get a small boost, and an exact domain-label match gets a boost, so a strong URL match can outrank a weaker title match. Equal scores keep Firefox’s tab order; an empty query shows all tabs in that order.

When the query is a valid URL, the Open URL action appears first. For other non-empty queries, strong tab matches appear above the Google search action, with weaker tab matches below it. A strong match starts at word boundaries in a tab title or hostname, or matches its initials. New tab remains at the bottom.

To run the search tests: `node --test search.test.js`.
