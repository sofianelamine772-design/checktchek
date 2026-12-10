import fs from "node:fs";
import path from "node:path";
import { brandFromPrefix } from "./brand";

export type SourceResult = {
  name: string;
  brand: string | null;
  type: string | null;
  level: string | null;
  bank: string | null;
  countryCode: string | null;
  phone: string | null;
  url: string | null;
  currency: string | null;
};

export type BinInfo = {
  found: boolean;
  bin: string;
  /** Nombre de sources ayant répondu, et détail de chacune. */
  sources: SourceResult[];
  currency: string | null;
  brand: string | null;
  type: string | null;
  level: string | null;
  bank: string | null;
  countryCode: string | null;
  countryName: string | null;
  flag: string | null;
  phone: string | null;
  url: string | null;
};

type Db = {
  dicts: string[][]; // [brand, type, level, bank, country, phone, url]
  rows: Map<string, string>; // bin -> "b,t,l,i,c,p,u" (index dans chaque dictionnaire)
  count: number;
};

let db: Db | null = null;

function load(): Db {
  if (db) return db;
  const file = path.join(process.cwd(), "data", "bins.json");
  const raw = JSON.parse(fs.readFileSync(file, "utf8")) as {
    dicts: string[][];
    rows: string;
  };
  const rows = new Map<string, string>();
  for (const line of raw.rows.split("\n")) {
    const i = line.indexOf(",");
    if (i > 0) rows.set(line.slice(0, i), line.slice(i + 1));
  }
  db = { dicts: raw.dicts, rows, count: rows.size };
  return db;
}

export function dbSize(): number {
  return load().count;
}

const regionNames = new Intl.DisplayNames(["fr"], { type: "region" });

export function countryName(code: string | null): string | null {
  if (!code || !/^[A-Z]{2}$/.test(code)) return null;
  try {
    return regionNames.of(code) ?? null;
  } catch {
    return null;
  }
}

export function flagOf(code: string | null): string | null {
  if (!code || !/^[A-Z]{2}$/.test(code)) return null;
  return String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}

const up = (s: unknown) =>
  typeof s === "string" && s.trim() ? s.trim().toUpperCase().replace(/\s+/g, " ") : null;
const str = (s: unknown) => (typeof s === "string" && s.trim() ? s.trim() : null);

function src(name: string, p: Partial<SourceResult>): SourceResult | null {
  const r: SourceResult = {
    name,
    brand: up(p.brand),
    type: up(p.type),
    level: up(p.level),
    bank: up(p.bank),
    countryCode: up(p.countryCode),
    phone: str(p.phone),
    url: str(p.url),
    currency: up(p.currency),
  };
  // Le niveau répète parfois le réseau ("VISA GOLD") : on ne garde que "GOLD".
  if (r.level && r.brand && r.level.startsWith(r.brand)) {
    r.level = r.level.slice(r.brand.length).trim() || null;
  }
  return r.brand || r.bank || r.countryCode ? r : null;
}

function lookupLocal(digits: string): SourceResult | null {
  const { dicts, rows } = load();
  // Préfixe le plus long d'abord : BIN à 8 chiffres, puis 7, puis 6.
  for (let len = Math.min(8, digits.length); len >= 6; len--) {
    const row = rows.get(digits.slice(0, len));
    if (!row) continue;
    const v = row.split(",").map((x, i) => (x === "" ? "" : dicts[i][Number(x)]));
    return src("Base locale", {
      brand: v[0], type: v[1], level: v[2], bank: v[3], countryCode: v[4], phone: v[5], url: v[6],
    });
  }
  return null;
}

async function getJson(url: string, headers: Record<string, string> = {}): Promise<any> {
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json", ...headers },
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/** Les API en ligne, gratuites et sans clé. Seul le BIN leur est envoyé. */
const REMOTES: { name: string; get: (bin: string) => Promise<SourceResult | null> }[] = [
  {
    name: "HandyAPI",
    get: async (bin) => {
      const key = process.env.HANDYAPI_KEY; // facultatif : relève les quotas
      const j = await getJson(`https://data.handyapi.com/bin/${bin}`, key ? { "x-api-key": key } : {});
      if (!j || j.Status !== "SUCCESS") return null;
      return src("HandyAPI", {
        brand: j.Scheme, type: j.Type, level: j.CardTier, bank: j.Issuer, countryCode: j.Country?.A2,
      });
    },
  },
  {
    name: "binlist.io",
    get: async (bin) => {
      const j = await getJson(`https://binlist.io/lookup/${bin}/`);
      if (!j || j.success === false) return null;
      return src("binlist.io", {
        brand: j.scheme, type: j.type, level: j.category, bank: j.bank?.name,
        countryCode: j.country?.alpha2, phone: j.bank?.phone, url: j.bank?.url,
      });
    },
  },
  {
    name: "binlist.net",
    get: async (bin) => {
      const j = await getJson(`https://lookup.binlist.net/${bin}`, { "Accept-Version": "3" });
      if (!j) return null;
      return src("binlist.net", {
        brand: j.scheme, type: j.type, level: j.brand, bank: j.bank?.name,
        countryCode: j.country?.alpha2, phone: j.bank?.phone, url: j.bank?.url,
        currency: j.country?.currency,
      });
    },
  },
];

/** Valeur majoritaire ; à égalité, la première source (ordre de confiance) l'emporte. */
function vote(values: (string | null)[]): string | null {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best: string | null = null;
  for (const [v, n] of counts) if (best === null || n > counts.get(best)!) best = v;
  return best;
}

const cache = new Map<string, { at: number; info: BinInfo }>();
const TTL = 24 * 3600 * 1000;

/** Interroge toutes les sources en parallèle et fusionne leurs réponses. */
export async function lookup(digits: string): Promise<BinInfo> {
  const hit = cache.get(digits);
  if (hit && Date.now() - hit.at < TTL) return hit.info;

  const remote = await Promise.all(
    REMOTES.map(async (r) => (await r.get(digits)) ?? (digits.length > 6 ? r.get(digits.slice(0, 6)) : null)),
  );
  const sources = [remote[0], remote[1], lookupLocal(digits), remote[2]].filter(
    (x): x is SourceResult => x !== null,
  );
  const pick = (f: keyof SourceResult) => vote(sources.map((s) => s[f]));
  const cc = pick("countryCode");
  const info: BinInfo = {
    found: sources.length > 0,
    bin: digits,
    sources,
    brand: pick("brand") ?? brandFromPrefix(digits),
    type: pick("type"),
    level: pick("level"),
    bank: pick("bank"),
    countryCode: cc,
    countryName: countryName(cc),
    flag: flagOf(cc),
    phone: pick("phone"),
    url: pick("url"),
    currency: pick("currency"),
  };
  // On ne met en cache que les réponses complètes (toutes les API ont répondu).
  if (remote.every(Boolean)) {
    if (cache.size > 5000) cache.clear();
    cache.set(digits, { at: Date.now(), info });
  }
  return info;
}
