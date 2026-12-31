import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
// Reads the show's SoundCloud feed and saves the newest episodes to public/episodes.json, with the newest
// "Revisit:" titles split out as `featured` (empty until the first one is public).
const FEED = "https://feeds.soundcloud.com/users/soundcloud:users:527336478/sounds.rss";
const text = (s = "") =>
  s.replace(/^<!\[CDATA\[|\]\]>$/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, "&").trim();
const tag = (x, t) => text(x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1]);

// Whole sentences only, up to about 260 characters.
const short = (s) => {
  const [out = "", ...rest] = s.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) ?? [];
  let t = out;
  for (const r of rest) { if (t.length + r.length > 260) break; t += r; }
  return t.trim();
};

export function parse(xml, limit = 6, maxFeatured = 3) {
  const all = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, x]) => ({
    title: tag(x, "title"),
    date: new Date(tag(x, "pubDate")).toISOString(),
    length: tag(x, "itunes:duration"),
    link: tag(x, "link"),
    blurb: short(tag(x, "itunes:summary").split(/\n\s*\n/)[0]),
    audio: text(x.match(/<enclosure[^>]*\burl="([^"]+)"/)?.[1]),
  })).filter((e) => e.title && /^https:\/\//.test(e.audio) && /^https:\/\//.test(e.link))
    .sort((a, b) => b.date.localeCompare(a.date));
  const featured = all.filter((e) => /^revisit\b/i.test(e.title)).slice(0, maxFeatured);
  const episodes = all.filter((e) => !featured.includes(e)).slice(0, limit).map(({ blurb, ...e }) => e);
  // Every Revisit, by the number of the episode it goes back to, so that episode's page can show it.
  const revisits = {};
  for (const e of all) {
    const n = /^revisit\b/i.test(e.title) && e.title.match(/\(Ep\.?\s*(\d{1,3})\)/i)?.[1];
    if (n) revisits[n.padStart(3, "0")] ??= e;
  }
  return { episodes, featured, revisits };
}

// If the feed is down or empty this fails, and the last good episodes.json stays in place.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = new URL("../public/episodes.json", import.meta.url);
  const r = await fetch(FEED, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`feed ${r.status}`);
  const data = parse(await r.text());
  if (!data.episodes.length) throw new Error("no episodes in the feed");
  const next = JSON.stringify(data, null, 1) + "\n";
  const before = await readFile(out, "utf8").catch(() => "");
  if (next === before) console.log("No change");
  else { await writeFile(out, next); console.log("Updated:", (data.featured[0] ?? data.episodes[0]).title); }
}
