import { ext } from "./ext.js";
import { COLORS, normalizeSettings } from "./lib.js";

const t = (key, ...substitutions) => ext.i18n.getMessage(key, substitutions);

// The row template is translated once here, so every row cloned from it is already translated.
function translate(root) {
  for (const el of root.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll("[data-i18n-placeholder]")) el.placeholder = t(el.dataset.i18nPlaceholder);
}

const rows = document.getElementById("rules");
const template = document.getElementById("row");
const status = document.getElementById("status");

document.documentElement.lang = ext.i18n.getUILanguage();
translate(document);
translate(template.content);

function addRow(rule = { host: "", title: "", color: "auto", ignoreQuery: false }) {
  const row = template.content.firstElementChild.cloneNode(true);
  const color = row.querySelector('[name="color"]');
  color.add(new Option(t("colorAuto"), "auto"));
  for (const name of COLORS) color.add(new Option(t(`color_${name}`), name));
  row.querySelector('[name="host"]').value = rule.host;
  row.querySelector('[name="title"]').value = rule.title;
  color.value = rule.color;
  row.querySelector('[name="ignoreQuery"]').checked = rule.ignoreQuery;
  row.querySelector(".remove").addEventListener("click", () => row.remove());
  rows.append(row);
  return row;
}

async function load() {
  const config = normalizeSettings(await ext.storage.sync.get(["dedupe", "rules"]));
  document.getElementById("dedupe").checked = config.dedupe;
  rows.replaceChildren();
  config.rules.forEach((rule) => addRow(rule));
}

async function save() {
  const rules = [...rows.children].map((row) => ({
    host: row.querySelector('[name="host"]').value,
    title: row.querySelector('[name="title"]').value,
    color: row.querySelector('[name="color"]').value,
    ignoreQuery: row.querySelector('[name="ignoreQuery"]').checked,
  }));
  const config = normalizeSettings({ dedupe: document.getElementById("dedupe").checked, rules });
  try {
    await ext.storage.sync.set(config);
    const dropped = rules.length - config.rules.length;
    status.textContent = dropped ? t("savedDropped", String(dropped)) : t("saved");
    await load();
  } catch (error) {
    status.textContent = t("saveFailed", error.message);
  }
}

document.getElementById("add").addEventListener("click", () => addRow().querySelector("input").focus());
document.getElementById("save").addEventListener("click", save);
load();
