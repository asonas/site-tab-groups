# Site Tab Groups

[日本語](README.ja.md)

Site Tab Groups is a Chrome and Firefox extension that puts the tabs of the sites you choose into one tab group per site.
When you open a page that is already open in another tab, the extension switches to that tab instead of keeping a second copy.

[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/site-tab-groups/gcnmdngggcopkcmcmocpfjaomjhhheji) | [Install from Firefox Add-ons](https://addons.mozilla.org/firefox/addon/site-tab-groups/)

![Vertical tabs grouped by site. A "Docs" group holds two hosts, followed by a "wiki.example.org" group and a "Board" group.](docs/images/tabs.png)

## Tabs join a group for their site

A rule tells the extension which tabs to group.
Each rule is one row in the table on the settings page, with four fields: host, group name, color, and "ignore query".
When the host of a tab's URL is the rule's host or a subdomain of it, the extension moves the tab into that rule's group in the same window.
If the window has no such group yet, the extension creates it.
For example, a rule for `example.com` also matches `www.example.com`.

One rule can list several hosts, separated by commas.
A rule for `drive.google.com, docs.google.com` puts Google Drive tabs and Google Docs tabs into the same group.

If you leave the group name empty, the extension names the group after the host.
For a rule with several hosts, it uses the first host.
The "auto" color is computed from the host name, so a group gets the same color every time the extension creates it.

When a URL matches more than one rule, the rule with the longest host wins.
With rules for both `google.com` and `drive.google.com`, a Google Drive tab joins the `drive.google.com` group and a Gmail tab joins the `google.com` group.

When a tab moves to a page that no rule matches, the extension takes the tab out of its group.
It does this only for groups whose name equals the group name of a rule, so tabs in groups that you made yourself stay where they are.
The extension never groups or ungroups a pinned tab.

The extension starts with no rules. Add the sites you use on the settings page.

## Opening a page that is already open

When a new tab shows a page that another tab already shows, the extension closes the new tab.
If the existing tab is in a group, the extension moves it to the front of that group.
If you opened the new tab in the foreground, the extension also switches to the existing tab.
If you opened it in the background, for example with Command-click on a Mac, the new tab closes and the tab you are looking at stays in front.
This applies to tabs on every site, including sites that no rule matches.

The extension keeps the new tab when you probably wanted a second copy of the page:

- You followed a link inside a tab and arrived at the same page. Closing that tab would lose its back history.
- You duplicated a tab, or you opened a link from a tab that shows the same page.
- The browser started less than 15 seconds ago. Tabs restored from your last session stay open.

To decide whether two URLs show the same page, the extension ignores everything after `#` and any trailing slash.
URLs that differ only after `?` count as different pages, except on sites whose rule has "ignore query" turned on.
Turn it on for sites like Google Docs, where a shared link adds `?usp=sharing` to the same document.

You can turn this behavior off with the checkbox at the top of the settings page.

## Settings

Click the extension's toolbar icon to open the settings page.
The extension saves your settings in the browser's sync storage, so your rules reach your other computers when browser sync is on.
When you save the rules, the extension regroups the tabs that are already open.

![The settings page, with a table of rules that has columns for host, group name, color, and ignore query.](docs/images/options.png)

The settings page is in English and Japanese. It follows the language of the browser, and any language other than Japanese shows English.

## Install from source

The extension runs in Chrome and in Firefox 140 or later.
Firefox added the tab group API for extensions in versions 138 and 139.
Firefox 140 added the data collection declaration that add-on review requires.

The build needs Node.js and the `zip` command.

```sh
node scripts/build.mjs
```

The build writes the files for each browser to `dist/chrome/` and `dist/firefox/`, and a ZIP of each to `dist/`.

### Chrome

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and select `dist/chrome`. The repository root also works.

If your organization's policy blocks the file picker, drag the folder onto the `chrome://extensions` page.

### Firefox

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on** and select `dist/firefox/manifest.json`.

Firefox removes a temporary add-on when it quits.
To keep the extension installed, submit the ZIP to addons.mozilla.org so that Mozilla signs it.

## Development

```sh
node --test lib.test.mjs   # run the tests
sh scripts/package.sh      # run the tests, then build the Chrome and Firefox ZIPs in dist/
```

The `manifest.json` in the repository is the Chrome manifest.
Firefox does not run a service worker as the background script of a Manifest V3 extension.
For Firefox, `scripts/build.mjs` writes a manifest that loads the same script as an event page and adds Firefox settings such as the add-on ID.

`scripts/build-assets.sh` renders the PNG icons and the store promo tile from their SVG sources. It needs `rsvg-convert`.
`CHROMEWEBSTORE.md` holds the Chrome Web Store listing, in Japanese.

## Privacy

The extension makes no network requests.
It reads tab URLs inside the browser only to compare them with your rules, and it never stores or sends them.
For details, read [PRIVACY.md](PRIVACY.md).

## License

[MIT License](LICENSE)
