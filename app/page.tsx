"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Source = {
  name: string;
  brand: string | null;
  type: string | null;
  level: string | null;
  bank: string | null;
  countryCode: string | null;
};

type BinInfo = {
  found: boolean;
  bin: string;
  sources: Source[];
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

const TYPES: Record<string, string> = {
  DEBIT: "Débit",
  CREDIT: "Crédit",
  PREPAID: "Prépayée",
  "CHARGE CARD": "Carte de paiement différé",
};

const HISTORY_KEY = "bin-history";
const FAV_KEY = "bin-favorites";
const FIELDS = ["bank", "brand", "level", "type", "countryCode"] as const;

function format(d: string) {
  return d.length > 4 ? d.slice(0, 4) + " " + d.slice(4) : d;
}

export default function Home() {
  const [digits, setDigits] = useState("");
  const [info, setInfo] = useState<BinInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<BinInfo[]>([]);
  const [favorites, setFavorites] = useState<BinInfo[]>([]);
  const [copied, setCopied] = useState(false);
  const reqId = useRef(0);

  useEffect(() => {
    try {
      setHistory(JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"));
    } catch {}
    try {
      setFavorites(JSON.parse(localStorage.getItem(FAV_KEY) || "[]"));
    } catch {}
  }, []);

  useEffect(() => {
    setError(null);
    if (digits.length < 6) {
      setInfo(null);
      setLoading(false);
      return;
    }
    const id = ++reqId.current;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/bin/${digits}`);
        const data = await res.json();
        if (id !== reqId.current) return;
        if (!res.ok) throw new Error(data.error || "Erreur");
        data.sources ??= [];
        setInfo(data);
        if (data.found) {
          setHistory((h) => {
            const next = [data, ...h.filter((x: BinInfo) => x.bin !== data.bin)].slice(0, 8);
            localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
            return next;
          });
        }
      } catch (e) {
        if (id !== reqId.current) return;
        setInfo(null);
        setError(e instanceof Error ? e.message : "Erreur");
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [digits]);

  function onChange(v: string) {
    // 8 chiffres maximum : on ne saisit jamais un numéro de carte complet.
    setDigits(v.replace(/\D/g, "").slice(0, 8));
  }

  const isFav = !!info && favorites.some((f) => f.bin === info.bin);

  /** Ajoute ou retire un BIN des favoris (gardés dans le navigateur). */
  function toggleFav(item: BinInfo) {
    setFavorites((list) => {
      const next = list.some((f) => f.bin === item.bin)
        ? list.filter((f) => f.bin !== item.bin)
        : [item, ...list];
      localStorage.setItem(FAV_KEY, JSON.stringify(next));
      return next;
    });
  }

  async function copy() {
    if (!info) return;
    const lines = [
      `BIN : ${info.bin}`,
      `Banque : ${info.bank ?? "—"}`,
      `Réseau : ${info.brand ?? "—"}`,
      `Type : ${info.type ? TYPES[info.type] ?? info.type : "—"}`,
      `Niveau : ${info.level ?? "—"}`,
      `Pays : ${info.countryName ?? "—"}`,
    ];
    await navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  // Les sources sont d'accord si aucune ne contredit la valeur retenue.
  const agree = !info || (info.sources ?? []).every((s) => FIELDS.every((f) => !s[f] || s[f] === info[f]));
  const host = info?.url ? info.url.replace(/^https?:\/\//, "").replace(/\/$/, "") : null;

  return (
    <main>
      <header>
        <Link href="/carte" className="navbtn">
          Ma carte →
        </Link>
        <h1>BIN Checker</h1>
        <p>Les 6 premiers chiffres d'une carte révèlent sa banque, son réseau et son niveau.</p>
      </header>

      <div className="search">
        <input
          autoFocus
          inputMode="numeric"
          autoComplete="off"
          placeholder="4970 10"
          aria-label="BIN (6 à 8 premiers chiffres)"
          value={format(digits)}
          onChange={(e) => onChange(e.target.value)}
        />
        {digits && (
          <button className="clear" onClick={() => setDigits("")} aria-label="Effacer">
            ×
          </button>
        )}
      </div>
      <p className="hint">
        {digits.length < 6
          ? `Saisis 6 à 8 chiffres — encore ${6 - digits.length}. Jamais le numéro complet.`
          : loading
            ? "Recherche…"
            : " "}
      </p>

      {error && <div className="notice">{error}</div>}

      {info && !info.found && (
        <div className="notice">
          BIN <strong>{info.bin}</strong> inconnu de toutes les sources.
          {info.brand && (
            <>
              {" "}
              D'après son préfixe, c'est une carte <strong>{info.brand}</strong>.
            </>
          )}
        </div>
      )}

      {info && info.found && (
        <section className="card">
          <div className="top">
            <div>
              <div className="label">Banque émettrice</div>
              <div className="bank">{info.bank ?? "Banque inconnue"}</div>
            </div>
            <div className="binfav">
              <div className="bin">{format(info.bin)}</div>
              <button
                className={"star" + (isFav ? " on" : "")}
                onClick={() => toggleFav(info)}
                aria-pressed={isFav}
                title={isFav ? "Retirer des favoris" : "Ajouter aux favoris"}
              >
                {isFav ? "★ Favori" : "☆ Favori"}
              </button>
            </div>
          </div>

          <div className="grid">
            <div>
              <div className="label">Réseau</div>
              <div className="value">{info.brand ?? "—"}</div>
            </div>
            <div>
              <div className="label">Niveau</div>
              <div className="value level">{info.level ?? "—"}</div>
            </div>
            <div>
              <div className="label">Type</div>
              <div className="value">{info.type ? TYPES[info.type] ?? info.type : "—"}</div>
            </div>
            <div>
              <div className="label">Pays</div>
              <div className="value">
                {info.countryName ? `${info.flag ?? ""} ${info.countryName}` : "—"}
                {info.currency && <span className="cur"> · {info.currency}</span>}
              </div>
            </div>
            {info.phone && (
              <div>
                <div className="label">Téléphone</div>
                <div className="value small">{info.phone}</div>
              </div>
            )}
            {host && (
              <div>
                <div className="label">Site web</div>
                <div className="value small">
                  <a href={/^https?:\/\//.test(info.url!) ? info.url! : `https://${host}`} target="_blank" rel="noreferrer">
                    {host}
                  </a>
                </div>
              </div>
            )}
          </div>

          <div className="foot">
            <span>
              {(info.sources ?? []).length} source{(info.sources ?? []).length > 1 ? "s" : ""} sur 4 ·{" "}
              {agree ? "toutes d'accord" : "résultats divergents, valeur majoritaire affichée"}
            </span>
            <button onClick={copy}>{copied ? "Copié ✓" : "Copier"}</button>
          </div>

          <details open={!agree}>
            <summary>Détail par source</summary>
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    <th>Source</th>
                    <th>Banque</th>
                    <th>Réseau</th>
                    <th>Niveau</th>
                    <th>Type</th>
                    <th>Pays</th>
                  </tr>
                </thead>
                <tbody>
                  {(info.sources ?? []).map((s) => (
                    <tr key={s.name}>
                      <td>{s.name}</td>
                      {FIELDS.map((f) => (
                        <td key={f} className={s[f] && s[f] !== info[f] ? "diff" : undefined}>
                          {s[f] ?? "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>
      )}

      {favorites.length > 0 && (
        <section className="history">
          <div className="histhead">
            <h2>★ Favoris</h2>
          </div>
          <ul>
            {favorites.map((h) => (
              <li key={h.bin} className="favrow">
                <button onClick={() => setDigits(h.bin)}>
                  <span className="hbin">{format(h.bin)}</span>
                  <span className="hbank">{h.bank ?? "Banque inconnue"}</span>
                  <span className="hmeta">
                    {[h.brand, h.level].filter(Boolean).join(" · ")} {h.flag}
                  </span>
                </button>
                <button className="unfav" onClick={() => toggleFav(h)} aria-label={`Retirer ${h.bin} des favoris`}>
                  ×
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {history.length > 0 && (
        <section className="history">
          <div className="histhead">
            <h2>Recherches récentes</h2>
            <button
              onClick={() => {
                localStorage.removeItem(HISTORY_KEY);
                setHistory([]);
              }}
            >
              Vider
            </button>
          </div>
          <ul>
            {history.map((h) => (
              <li key={h.bin}>
                <button onClick={() => setDigits(h.bin)}>
                  <span className="hbin">{format(h.bin)}</span>
                  <span className="hbank">{h.bank ?? "Banque inconnue"}</span>
                  <span className="hmeta">
                    {[h.brand, h.level].filter(Boolean).join(" · ")} {h.flag}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer>
        4 sources croisées : base locale (458 000 BIN), HandyAPI, binlist.io et binlist.net. Données
        indicatives.
      </footer>
    </main>
  );
}
