import fs from "node:fs/promises";

const DATA_FILE = new URL("../data/plugins.json", import.meta.url);
const BASE = "https://plugins.jetbrains.com/api";

async function getJson(path) {
  const response = await fetch(`${BASE}${path}`, {
    headers: { accept: "application/json", "user-agent": "eltonsandre.github.io marketplace sync" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${path}`);
  return response.json();
}

function nonEmpty(value) {
  return typeof value === "string" ? value.trim().length > 0 : value !== null && value !== undefined;
}

function iconUrl(value, id) {
  if (typeof value !== "string" || !value.trim()) return `https://plugins.jetbrains.com/api/icon?pluginId=${id}`;
  if (value.startsWith("//")) return `https:${value}`;
  if (value.startsWith("/")) return `https://plugins.jetbrains.com${value}`;
  return value;
}

async function syncPlugin(plugin) {
  const { lastSyncedAt: _ignoredTimestamp, ...stablePlugin } = plugin;
  const updated = { ...stablePlugin };

  try {
    const details = await getJson(`/plugins/${plugin.id}`);
    for (const field of ["name", "description", "downloads"]) {
      if (nonEmpty(details[field])) updated[field] = details[field];
    }
    if (nonEmpty(details.icon)) updated.icon = iconUrl(details.icon, plugin.id);
    else updated.icon = iconUrl(plugin.icon, plugin.id);
  } catch (error) {
    console.warn(`[plugin ${plugin.id}] metadata unavailable; retaining fallback:`, error.message);
  }

  try {
    const updates = await getJson(`/plugins/${plugin.id}/updates?size=1&page=0`);
    const latest = Array.isArray(updates) ? updates[0] : updates?.content?.[0] ?? updates?.updates?.[0] ?? updates?.[0];
    if (latest && nonEmpty(latest.version)) updated.version = latest.version;
  } catch (error) {
    console.warn(`[plugin ${plugin.id}] version unavailable; retaining fallback:`, error.message);
  }

  try {
    const rating = await getJson(`/plugins/${plugin.id}/rating`);
    const mean = rating?.meanRating ?? rating?.rating ?? rating?.averageRating;
    if (nonEmpty(mean)) updated.rating = mean;
  } catch (error) {
    console.warn(`[plugin ${plugin.id}] rating unavailable; retaining fallback:`, error.message);
  }

  return updated;
}

const plugins = JSON.parse(await fs.readFile(DATA_FILE, "utf8"));
const synced = [];
for (const plugin of plugins) synced.push(await syncPlugin(plugin));
await fs.writeFile(DATA_FILE, JSON.stringify(synced, null, 2) + "\n");
console.log(`Marketplace sync finished: ${synced.length} plugins processed.`);
