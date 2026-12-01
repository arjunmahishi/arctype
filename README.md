# Arctype

A simple Firefox command palette for switching tabs and opening new ones.

## Install temporarily

1. Open `about:debugging` in Firefox and select **This Firefox**.
2. Select **Load Temporary Add-on** and choose `manifest.json` in this directory.
3. On a regular web page, press **Ctrl+T** on macOS or **Ctrl+Shift+Y** elsewhere.

Type to fuzzy-search tab titles and URLs. Use the arrow keys and Enter to select an action, or Escape to close the palette. Enter an HTTP or HTTPS URL to open it in a new tab; URLs without a scheme use HTTPS and must contain a dot or be `localhost`. The **New tab** action opens Firefox's default new-tab page.

The palette cannot open on restricted pages such as `about:newtab` or `addons.mozilla.org`. A temporary add-on is removed when Firefox restarts. You can change the shortcut in Firefox's add-on settings.

To run the search tests: `node --test search.test.js`.
