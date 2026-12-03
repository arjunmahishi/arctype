# Arctype

Arctype brings some of Arc browser's best functionality to Firefox: a keyboard-driven command palette and a shortcut to copy the current URL.

## Install temporarily

1. Open `about:debugging` in Firefox and select **This Firefox**.
2. Select **Load Temporary Add-on** and choose `manifest.json` in this directory.

The add-on is removed when Firefox restarts. After changing the files, reload it from `about:debugging`.

## Usage

| Action | macOS | Other platforms |
| --- | --- | --- |
| Open or close the palette | Ctrl+T | Ctrl+Shift+Y |
| Copy the current URL | Ctrl+Shift+C | No default shortcut |

On macOS, Ctrl means the **Control** key, not Command. To change a shortcut, open `about:addons`, click the gear, and select **Manage Extension Shortcuts**.

The palette can:

- **Switch tabs:** search open tab titles and URLs across windows.
- **Search history:** find visited pages by title or URL.
- **Search Google:** enter a query and open the search results in a new tab.
- **Open a URL:** enter an HTTP or HTTPS URL to open it in a new tab. URLs without a scheme use HTTPS and must contain a dot or be `localhost`.
- **Open a new tab:** select **New tab** to open Firefox's default new-tab page.

Use the arrow keys and Enter to select an action, or Escape to close the palette. Copying a URL shows a brief confirmation in the top-right corner of the page.

Firefox prevents the palette and copy confirmation from appearing on restricted pages such as `about:newtab` and `addons.mozilla.org`.

## Search ranking

A tab matches when the query’s characters appear in order in either its title or its full URL; they do not need to be adjacent. Matching is case-insensitive, and the query must match one field on its own.

Results are ranked by the best match in either field. Exact matches, consecutive characters, and matches at word or domain boundaries score higher; gaps score lower. Title matches get a small boost, and an exact domain-label match gets a boost, so a strong URL match can outrank a weaker title match. Equal scores keep Firefox’s tab order; an empty query shows all tabs in that order.

When the query is a valid URL, the Open URL action appears first. For non-empty queries, only strong tab matches appear, above Google search. A strong match starts at word boundaries in a tab title or hostname, or matches its initials.

Below Google search, the palette shows history matches from a Firefox history search, after a short pause in typing. Firefox returns up to 50 matching URLs; the palette then ranks those results and requires the entire query to appear consecutively, ignoring case, in the title or URL. History results already shown as tabs are omitted; selecting any other history result that is open switches to that tab. New tab remains at the bottom. History access requires Firefox’s history permission.

To disable tab, history, or Google results, change the corresponding value in `sources` at the top of `palette.js` and reload the add-on. Disabling history stops history queries but does not remove the extension’s history permission.

To run the tests: `node --test search.test.js background.test.js`.
