import { ext } from "./ext.js";
import { matchRule, normalizeSettings, pageKey, resolveRule, webUrl } from "./lib.js";

// Tabs report several events in quick succession (created, url, status). Handling them
// one at a time keeps two tabs from creating two groups of the same name.
let queue = Promise.resolve();
function serial(task) {
  queue = queue.then(task).catch((error) => console.error("site-tab-groups:", error));
  return queue;
}

async function settings() {
  const config = normalizeSettings(await ext.storage.sync.get(["dedupe", "rules"]));
  return { ...config, rules: config.rules.map(resolveRule) };
}

// A tab is "fresh" from its creation until its first web page. Only fresh tabs are
// closed in favor of an existing one: closing a tab the user navigated in would drop its history.
async function freshTabs() {
  return (await ext.storage.session.get("fresh")).fresh ?? {};
}
async function setFresh(tabId, on) {
  const fresh = await freshTabs();
  if (on) fresh[tabId] = true;
  else delete fresh[tabId];
  await ext.storage.session.set({ fresh });
}

// Restoring a session reopens many tabs at once, duplicates included. Leave those alone.
async function justStarted() {
  const { startedAt = 0 } = await ext.storage.session.get("startedAt");
  return Date.now() - startedAt < 15_000;
}

async function retry(action) {
  // Chrome refuses tab edits while the user is dragging a tab.
  for (let attempt = 0; ; attempt++) {
    try {
      return await action();
    } catch (error) {
      if (attempt >= 4 || !/dragging|cannot be edited/i.test(String(error))) throw error;
      await new Promise((resolve) => setTimeout(resolve, 200 * (attempt + 1)));
    }
  }
}

// A page opened again is the one in use, so it goes first in its group. Moving within
// the group's range keeps the tab in the group.
async function moveToFrontOfGroup(tab) {
  if (tab.groupId === ext.tabGroups.TAB_GROUP_ID_NONE) return;
  const members = await ext.tabs.query({ groupId: tab.groupId });
  const first = Math.min(...members.map((member) => member.index));
  if (tab.index !== first) await retry(() => ext.tabs.move(tab.id, { index: first }));
}

// Returns true when the tab was closed because the page is already open elsewhere.
async function reuseExisting(tab, url, config) {
  if (!config.dedupe || (await justStarted())) return false;
  const key = pageKey(config.rules, url);
  if (!key) return false;

  if (tab.openerTabId !== undefined) {
    // "Duplicate tab" and links to the same page are deliberate copies.
    const opener = await ext.tabs.get(tab.openerTabId).catch(() => null);
    if (opener && pageKey(config.rules, opener.url) === key) return false;
  }

  const others = await ext.tabs.query({});
  const existing = others.find((other) =>
    other.id !== tab.id && other.incognito === tab.incognito && pageKey(config.rules, other.url || other.pendingUrl) === key);
  if (!existing) return false;

  await moveToFrontOfGroup(existing);
  // Follow the user's intent: a tab opened in the foreground brings the existing one forward,
  // one opened in the background just disappears.
  if (tab.active) {
    await retry(() => ext.tabs.update(existing.id, { active: true }));
    await ext.windows.update(existing.windowId, { focused: true });
  }
  await ext.tabs.remove(tab.id);
  await setFresh(tab.id, false);
  return true;
}

async function placeInGroup(tab, url, config) {
  if (tab.pinned) return;
  const rule = matchRule(config.rules, url);

  if (!rule) {
    // Leaving the site takes the tab out of a group this extension manages.
    if (tab.groupId === ext.tabGroups.TAB_GROUP_ID_NONE) return;
    const group = await ext.tabGroups.get(tab.groupId).catch(() => null);
    if (group && config.rules.some((r) => r.title === group.title)) {
      await retry(() => ext.tabs.ungroup(tab.id));
    }
    return;
  }

  const [group] = await ext.tabGroups.query({ windowId: tab.windowId, title: rule.title });
  if (group) {
    if (tab.groupId !== group.id) await retry(() => ext.tabs.group({ tabIds: [tab.id], groupId: group.id }));
    return;
  }
  const groupId = await retry(() => ext.tabs.group({ tabIds: [tab.id], createProperties: { windowId: tab.windowId } }));
  await ext.tabGroups.update(groupId, { title: rule.title, color: rule.color });
}

async function handle(tabId, url) {
  const tab = await ext.tabs.get(tabId).catch(() => null);
  if (!tab || !webUrl(url)) return;
  const config = await settings();
  if ((await freshTabs())[tabId] && (await reuseExisting(tab, url, config))) return;
  await placeInGroup(tab, url, config);
}

ext.tabs.onCreated.addListener((tab) => serial(async () => {
  await setFresh(tab.id, true);
  // A link opened in a new tab already knows its URL; check it before the page loads.
  const url = tab.pendingUrl || tab.url;
  if (webUrl(url)) await handle(tab.id, url);
}));

ext.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url) serial(() => handle(tabId, changeInfo.url));
  // The tab stays fresh through redirects and stops being fresh once its first web page has loaded.
  if (changeInfo.status === "complete" && webUrl(tab.url)) serial(() => setFresh(tabId, false));
});

ext.tabs.onRemoved.addListener((tabId) => serial(() => setFresh(tabId, false)));

// A tab dragged to another window joins that window's group.
ext.tabs.onAttached.addListener((tabId) => serial(async () => {
  const tab = await ext.tabs.get(tabId).catch(() => null);
  if (tab?.url) await placeInGroup(tab, tab.url, await settings());
}));

ext.runtime.onStartup.addListener(() => serial(() => ext.storage.session.set({ startedAt: Date.now(), fresh: {} })));

ext.action.onClicked.addListener(() => ext.runtime.openOptionsPage());

// Sort the tabs that are already open when the extension is installed or its rules change.
async function sweep() {
  const config = await settings();
  for (const tab of await ext.tabs.query({})) {
    if (tab.url) await placeInGroup(tab, tab.url, config).catch((error) => console.warn(error));
  }
}
ext.runtime.onInstalled.addListener(() => serial(sweep));
ext.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes.rules) serial(sweep);
});
