export interface DiscoveredEsp {
  slug: string;
  name: string;
  website: string;
  topic: string;
  stars: number;
  sourceUpdatedAt: string;
  status: string;
}

const SEARCH_QUERIES = [
  "self hosted newsletter stars:>50 archived:false",
  "email marketing open source stars:>50 archived:false",
  "mailchimp alternative stars:>30 archived:false",
];

const INCLUDE_RE = /\b(newsletter|email\s+marketing|mailing\s+list|mailchimp|campaign|subscriber|listmonk|mautic|keila|sendy)\b/i;
const EXCLUDE_RE = /\b(spam|bomber|phishing|termux|vtuber|crypto|bitcoin|usdt|vcc|scraper|crawler|extractor|disposable|temp-?mail)\b/i;

function toSlug(raw: string) {
  return raw.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64);
}

export async function recentDiscovered(db: D1Database): Promise<DiscoveredEsp[]> {
  try {
    const res = await db
      .prepare(
        `SELECT slug, name, website, topic, stars, source_updated_at
         FROM discovered_esp_tools
         WHERE status = 'auto_indexed'
         ORDER BY discovered_at DESC, stars DESC
         LIMIT 24`,
      )
      .all<{ slug: string; name: string; website: string; topic: string; stars: number; source_updated_at: string }>();
    return (res.results ?? []).map((r) => ({
      slug: r.slug,
      name: r.name,
      website: r.website,
      topic: r.topic,
      stars: r.stars,
      sourceUpdatedAt: r.source_updated_at,
      status: "auto_indexed",
    }));
  } catch {
    return [];
  }
}

export async function discoverOpenSourceEsp(db: D1Database): Promise<number> {
  const day = new Date().toISOString().slice(0, 10);
  const existing = await db
    .prepare(`SELECT day, finished_at, attempts FROM discovery_runs WHERE day = ?`)
    .bind(day)
    .first<{ day: string; finished_at: number | null; attempts: number }>()
    .catch(() => null);
  if (existing?.finished_at) return 0;
  if (existing && existing.attempts >= 3) return 0;

  await db
    .prepare(
      `INSERT INTO discovery_runs (day, started_at, attempts)
       VALUES (?, unixepoch(), 1)
       ON CONFLICT(day) DO UPDATE SET attempts = attempts + 1, started_at = unixepoch()`,
    )
    .bind(day)
    .run();

  const seen = new Set<string>();
  const rows: Array<{ slug: string; name: string; website: string; topic: string; stars: number; updated: string }> = [];

  for (const q of SEARCH_QUERIES) {
    try {
      const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=15`;
      const res = await fetch(url, {
        headers: { "User-Agent": "ListDunlin-Directory/1.0", Accept: "application/vnd.github+json" },
      });
      if (!res.ok) continue;
      const json = (await res.json()) as {
        items?: Array<{
          name?: string; full_name?: string; html_url?: string;
          description?: string | null; stargazers_count?: number; updated_at?: string;
        }>;
      };
      for (const repo of json.items ?? []) {
        const website = String(repo.html_url ?? "").trim();
        if (!website.startsWith("https://github.com/") || seen.has(website)) continue;
        seen.add(website);
        const name = String(repo.name ?? repo.full_name ?? "").trim().slice(0, 80);
        const slug = toSlug(String(repo.full_name ?? name));
        if (!slug || !name) continue;
        const haystack = `${repo.full_name ?? ""} ${repo.description ?? ""}`;
        if (!INCLUDE_RE.test(haystack) || EXCLUDE_RE.test(haystack)) continue;
        rows.push({
          slug, name, website,
          topic: String(repo.description ?? "Open-source newsletter & email marketing tool").slice(0, 140),
          stars: Number(repo.stargazers_count ?? 0),
          updated: String(repo.updated_at ?? day).slice(0, 10),
        });
      }
    } catch {}
  }

  for (const r of rows.slice(0, 30)) {
    await db
      .prepare(
        `INSERT INTO discovered_esp_tools (slug, name, website, topic, stars, source_updated_at, discovered_at, status)
         VALUES (?, ?, ?, ?, ?, ?, unixepoch(), 'auto_indexed')
         ON CONFLICT(slug) DO UPDATE SET stars = excluded.stars, source_updated_at = excluded.source_updated_at, topic = excluded.topic`,
      )
      .bind(r.slug, r.name, r.website, r.topic, r.stars, r.updated)
      .run();
  }

  await db
    .prepare(`UPDATE discovery_runs SET finished_at = unixepoch(), result_count = ? WHERE day = ?`)
    .bind(rows.length, day)
    .run();

  return rows.length;
}
