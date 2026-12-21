// Pure helpers shared by the service worker, the options page and the tests.

export const COLORS = ["grey", "blue", "red", "yellow", "green", "pink", "purple", "cyan", "orange"];

// A rule's title and color may be left empty and "auto": the group is then named after the
// host, and its color is picked from the host so that it stays the same every time.
export const DEFAULTS = {
  dedupe: true,
  rules: [],
};

function bareHost(host) {
  return host.trim().toLowerCase().replace(/^\*\./, "");
}

// One rule may list several hosts separated by commas, to put them in one group:
// "drive.google.com, docs.google.com".
export function hostsOf(rule) {
  return String(rule.host ?? "").split(",").map(bareHost).filter(Boolean);
}

export function colorFor(host) {
  let hash = 0;
  for (const char of bareHost(host)) hash = (hash * 31 + char.codePointAt(0)) >>> 0;
  return COLORS[hash % COLORS.length];
}

// A rule with several hosts takes its default title and color from the first one.
export function resolveRule(rule) {
  const [first = ""] = hostsOf(rule);
  return {
    ...rule,
    title: rule.title || first,
    color: rule.color === "auto" ? colorFor(first) : rule.color,
  };
}

// Only web pages take part. chrome://, the new tab page and file:// are left alone.
export function webUrl(raw) {
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

// A rule's host also matches its subdomains: "example.com" matches "www.example.com".
export function matchRule(rules, raw) {
  const url = webUrl(raw);
  if (!url) return null;
  const host = url.hostname.toLowerCase();
  // The most specific host wins: drive.google.com before google.com.
  let best = null;
  let bestLength = 0;
  for (const rule of rules) {
    for (const want of hostsOf(rule)) {
      if ((host === want || host.endsWith(`.${want}`)) && want.length > bestLength) {
        best = rule;
        bestLength = want.length;
      }
    }
  }
  return best;
}

// Two URLs are the same page when they differ only in the fragment, or also in the
// query when the matching rule says to ignore it.
export function pageKey(rules, raw) {
  const url = webUrl(raw);
  if (!url) return null;
  const ignoreQuery = matchRule(rules, raw)?.ignoreQuery;
  const path = url.pathname.replace(/\/+$/, "") || "/";
  return `${url.origin}${path}${ignoreQuery ? "" : url.search}`;
}

export function normalizeSettings(stored) {
  const rules = Array.isArray(stored?.rules) ? stored.rules : DEFAULTS.rules;
  return {
    dedupe: stored?.dedupe ?? DEFAULTS.dedupe,
    rules: rules
      .map((r) => ({
        host: hostsOf(r).join(", "),
        title: String(r.title ?? "").trim(),
        color: r.color === "auto" || COLORS.includes(r.color) ? r.color : "auto",
        ignoreQuery: Boolean(r.ignoreQuery),
      }))
      .filter((r) => r.host),
  };
}
