// Fusionne les bases BIN gratuites (open data) en un fichier compact data/bins.json.
// Usage : node scripts/build-data.mjs [dossier contenant les CSV]
// Sans dossier, les CSV sont téléchargés depuis GitHub.
import fs from "node:fs";
import path from "node:path";

const SOURCES = [
  // Le plus complet en premier : il est prioritaire en cas de doublon.
  {
    file: "bin-list-data.csv",
    url: "https://raw.githubusercontent.com/venelinkochev/bin-list-data/master/bin-list-data.csv",
    cols: { bin: "BIN", brand: "Brand", type: "Type", level: "Category", bank: "Issuer", country: "isoCode2", phone: "IssuerPhone", url: "IssuerUrl" },
  },
  {
    file: "binlist-data.csv",
    url: "https://raw.githubusercontent.com/iannuttall/binlist-data/master/binlist-data.csv",
    cols: { bin: "bin", brand: "brand", type: "type", level: "category", bank: "issuer", country: "alpha_2", phone: "bank_phone", url: "bank_url" },
  },
];
const FIELDS = ["brand", "type", "level", "bank", "country", "phone", "url"];

function parseLine(line) {
  const out = [];
  let cur = "", q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

const dir = process.argv[2];
const merged = new Map();

for (const src of SOURCES) {
  let text;
  if (dir) text = fs.readFileSync(path.join(dir, src.file), "utf8");
  else {
    console.log("Téléchargement", src.url);
    text = await (await fetch(src.url)).text();
  }
  const lines = text.split(/\r?\n/);
  const header = parseLine(lines[0]);
  const idx = Object.fromEntries(Object.entries(src.cols).map(([k, name]) => [k, header.indexOf(name)]));
  let n = 0;
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    const r = parseLine(lines[i]);
    let bin = (r[idx.bin] || "").trim();
    if (!/^\d{1,8}$/.test(bin)) continue;
    bin = bin.padStart(6, "0"); // zéros de tête perdus dans certains exports
    const rec = FIELDS.map((f) => (r[idx[f]] || "").trim().replace(/\s+/g, " "));
    rec[0] = rec[0].toUpperCase(); rec[1] = rec[1].toUpperCase();
    rec[2] = rec[2].toUpperCase(); rec[3] = rec[3].toUpperCase(); rec[4] = rec[4].toUpperCase();
    const prev = merged.get(bin);
    if (!prev) { merged.set(bin, rec); n++; }
    else for (let k = 0; k < rec.length; k++) if (!prev[k] && rec[k]) prev[k] = rec[k]; // complète les trous
  }
  console.log(`${src.file} : ${n} nouveaux BIN`);
}

const dicts = FIELDS.map(() => []);
const maps = FIELDS.map(() => new Map());
const rows = [];
for (const bin of [...merged.keys()].sort()) {
  const rec = merged.get(bin);
  const enc = rec.map((v, k) => {
    if (!v) return "";
    let id = maps[k].get(v);
    if (id === undefined) { id = dicts[k].length; dicts[k].push(v); maps[k].set(v, id); }
    return id;
  });
  rows.push(bin + "," + enc.join(","));
}

fs.mkdirSync("data", { recursive: true });
fs.writeFileSync("data/bins.json", JSON.stringify({ dicts, rows: rows.join("\n") }));
console.log(`OK : ${rows.length} BIN -> data/bins.json (${(fs.statSync("data/bins.json").size / 1e6).toFixed(1)} Mo)`);
