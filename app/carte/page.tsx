"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { brandFromPrefix } from "@/lib/brand";
import "./carte.css";

type Card = {
  bank: string;
  firstName: string;
  lastName: string;
  number: string;
  expiry: string;
  cvv: string;
  ops: Op[];
  section: string;
  account: string;
  accountNo: string;
  balance: string;
  otherTitle: string;
  otherBalance: string;
  promoTitle: string;
  promoText: string;
  promoLink: string;
};

type Tab = "compte" | "carte" | "ops";
const TABS: [Tab, string][] = [
  ["compte", "Compte"],
  ["carte", "Carte"],
  ["ops", "Opérations"],
];

type Op = {
  label: string;
  date: string;
  amount: string;
  icon?: string; // emoji ou texte court
  color?: string; // couleur du rond
  image?: string; // logo importé (data URL)
};

// Valeurs de démonstration : ce numéro est un numéro de test, pas une vraie carte.
const DEFAULT: Card = {
  bank: "Ma Banque",
  firstName: "Prénom",
  lastName: "Nom",
  number: "4242424242424242",
  expiry: "12/29",
  cvv: "123",
  ops: [
    { icon: "🛒", label: "Courses", date: "Hier à 18:42", amount: "-54,20 €" },
    { icon: "☕", label: "Café", date: "Hier à 09:10", amount: "-3,50 €" },
    { label: "Virement reçu", date: "7 déc. à 08:00", amount: "+1 200,00 €" },
  ],
  section: "Mon compte professionnel",
  account: "Compte Pro",
  accountNo: "N° 00000 000000A",
  balance: "10 579,99 €",
  otherTitle: "Autre compte",
  otherBalance: "30 765,39 €",
  promoTitle: "Simplifiez votre gestion et anticipez la e-facturation",
  promoText: "la solution tout-en-un pour gagner 5h par semaine",
  promoLink: "Découvrir",
};

const KEY = "demo-card";

const OLD_DATES: Record<string, string> = {
  "Exemple · hier, 18:42": "Hier à 18:42",
  "Exemple · hier, 09:10": "Hier à 09:10",
  "Exemple · lundi, 08:00": "7 déc. à 08:00",
};

const COLORS = ["#2fb39a", "#e0a03a", "#4f8fe8", "#d9668a"];

const groups = (n: string) => n.replace(/(.{4})/g, "$1 ").trim();

export default function CartePage() {
  const [card, setCard] = useState<Card>(DEFAULT);
  const [hidden, setHidden] = useState(false);
  const [frozen, setFrozen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("carte");
  const [stuck, setStuck] = useState(false);

  // La barre du haut reste visible : une ombre apparaît dès qu'on fait défiler.
  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) {
        const c: Card = { ...DEFAULT, ...JSON.parse(saved) };
        // Anciennes dates de démonstration ("Exemple · hier, 18:42") → nouveau format.
        c.ops = (c.ops ?? DEFAULT.ops).map((o) => ({ ...o, date: OLD_DATES[o.date] ?? o.date }));
        setCard(c);
      }
    } catch {}
  }, []);

  function update(patch: Partial<Card>) {
    setCard((c) => {
      const next = { ...c, ...patch };
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }

  async function copy(what: string, value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(what);
    setTimeout(() => setCopied(null), 1200);
  }

  function updateOp(i: number, patch: Partial<Op>) {
    update({ ops: ops.map((o, k) => (k === i ? { ...o, ...patch } : o)) });
  }

  /** Importe un logo et le réduit à 96 px pour qu'il tienne dans le navigateur. */
  function onLogo(i: number, file: File | undefined) {
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = 96;
      const k = Math.max(96 / img.width, 96 / img.height);
      const w = img.width * k, h = img.height * k;
      c.getContext("2d")!.drawImage(img, (96 - w) / 2, (96 - h) / 2, w, h);
      updateOp(i, { image: c.toDataURL("image/png") });
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  }

  function onExpiry(v: string) {
    const d = v.replace(/\D/g, "").slice(0, 4);
    update({ expiry: d.length > 2 ? d.slice(0, 2) + "/" + d.slice(2) : d });
  }

  // Une carte enregistrée par une ancienne version peut ne pas avoir d'opérations.
  const ops = card.ops ?? DEFAULT.ops;
  const network = brandFromPrefix(card.number);
  const shownNumber = hidden
    ? "•••• •••• •••• " + card.number.slice(-4)
    : groups(card.number) || "—";

  const opsList = (
    <>
      <h2 className="sectitle">Dernières opérations</h2>
      <section className="panel ops">
        <ul>
          {ops.map((o, i) => (
            <li key={i} onClick={() => setEditing(true)} title="Modifier">
              <span className="ico" style={{ background: o.color ?? COLORS[i % COLORS.length] }}>
                {o.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={o.image} alt="" />
                ) : (
                  o.icon || (o.amount.trim().startsWith("+") ? "↓" : "↑")
                )}
              </span>
              <span className="what">
                {o.label}
                <small>{o.date}</small>
              </span>
              <span className={"amt" + (o.amount.trim().startsWith("+") ? " plus" : "")}>{o.amount}</span>
            </li>
          ))}
          {ops.length === 0 && <li className="empty">Aucune opération</li>}
        </ul>
      </section>
    </>
  );

  return (
    <div className="cartebg">
    <main className="carte">
      <div className={"bar" + (stuck ? " stuck" : "")}>
        <Link href="/" className="round" aria-label="Retour">
          ←
        </Link>
        <span className="bankname">{card.bank}</span>
        <button className="round" onClick={() => setEditing((e) => !e)} aria-label="Modifier">
          ✎
        </button>
      </div>
      <div className={"hero" + (tab === "carte" ? " withcard" : "")}>
        {tab === "carte" ? (
          <section className={"plastic" + (frozen ? " frozen" : "")}>
            <div className="row">
              <span className="chip" />
            </div>
            <div>
              <div className="lbl">Numéro de carte</div>
              <button className="num" onClick={() => copy("num", card.number)} title="Copier">
                {shownNumber}
                <span className="ok">{copied === "num" ? " ✓" : ""}</span>
              </button>
            </div>
            <div className="row bottom">
              <div>
                <div className="lbl">Titulaire</div>
                <div className="val">
                  {card.firstName} {card.lastName.toUpperCase()}
                </div>
              </div>
              <div>
                <div className="lbl">Expire</div>
                <div className="val">{hidden ? "••/••" : card.expiry || "—"}</div>
              </div>
              <div>
                <div className="lbl">CVV</div>
                <button className="val" onClick={() => copy("cvv", card.cvv)} title="Copier">
                  {hidden ? "•••" : card.cvv || "—"}
                  <span className="ok">{copied === "cvv" ? " ✓" : ""}</span>
                </button>
              </div>
              <div className="net">
                {network === "MASTERCARD" ? (
                  <svg viewBox="0 0 64 40" width="58" height="36" role="img" aria-label="Mastercard">
                    <circle cx="22" cy="20" r="18" fill="#eb001b" />
                    <circle cx="42" cy="20" r="18" fill="#f79e1b" />
                    <path d="M32 5.1a18 18 0 0 1 0 29.8a18 18 0 0 1 0-29.8z" fill="#ff5f00" />
                  </svg>
                ) : (
                  network ?? ""
                )}
              </div>
            </div>
            {frozen && <div className="ice">Carte bloquée</div>}
          </section>
        ) : (
          <button className="promo" onClick={() => setEditing(true)} title="Modifier">
            <span className="bubble" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <strong>{card.promoTitle}</strong>
            <span className="sub">{card.promoText}</span>
            <span className="go">{card.promoLink} →</span>
          </button>
        )}
      </div>

      <nav className="tabs">
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? "on" : undefined} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>

      {editing && (
        <section className="panel form">
          <h2 className="sectitle">Modifier ma carte</h2>
          <label>
            Nom de la banque
            <input value={card.bank} maxLength={24} onChange={(e) => update({ bank: e.target.value })} />
          </label>
          <span className="grp">Encart du haut</span>
          <label>
            Titre
            <input value={card.promoTitle} maxLength={80} onChange={(e) => update({ promoTitle: e.target.value })} />
          </label>
          <label>
            Texte
            <input value={card.promoText} maxLength={90} onChange={(e) => update({ promoText: e.target.value })} />
          </label>
          <label>
            Lien
            <input value={card.promoLink} maxLength={30} onChange={(e) => update({ promoLink: e.target.value })} />
          </label>
          <span className="grp">Compte</span>
          <label>
            Titre de la rubrique
            <input value={card.section} maxLength={32} onChange={(e) => update({ section: e.target.value })} />
          </label>
          <div className="two">
            <label>
              Nom du compte
              <input value={card.account} maxLength={20} onChange={(e) => update({ account: e.target.value })} />
            </label>
            <label>
              Solde
              <input value={card.balance} maxLength={16} onChange={(e) => update({ balance: e.target.value })} />
            </label>
          </div>
          <label>
            Numéro de compte
            <input value={card.accountNo} maxLength={24} onChange={(e) => update({ accountNo: e.target.value })} />
          </label>
          <div className="two">
            <label>
              Autre rubrique
              <input value={card.otherTitle} maxLength={24} onChange={(e) => update({ otherTitle: e.target.value })} />
            </label>
            <label>
              Total
              <input value={card.otherBalance} maxLength={16} onChange={(e) => update({ otherBalance: e.target.value })} />
            </label>
          </div>
          <span className="grp">Carte</span>
          <div className="two">
            <label>
              Prénom
              <input value={card.firstName} maxLength={20} onChange={(e) => update({ firstName: e.target.value })} />
            </label>
            <label>
              Nom
              <input value={card.lastName} maxLength={20} onChange={(e) => update({ lastName: e.target.value })} />
            </label>
          </div>
          <label>
            Numéro de carte
            <input
              inputMode="numeric"
              value={groups(card.number)}
              onChange={(e) => update({ number: e.target.value.replace(/\D/g, "").slice(0, 16) })}
            />
          </label>
          <div className="two">
            <label>
              Expiration (MM/AA)
              <input inputMode="numeric" value={card.expiry} onChange={(e) => onExpiry(e.target.value)} />
            </label>
            <label>
              CVV
              <input
                inputMode="numeric"
                value={card.cvv}
                onChange={(e) => update({ cvv: e.target.value.replace(/\D/g, "").slice(0, 4) })}
              />
            </label>
          </div>
          <div className="opsedit">
            <span>Opérations</span>
            {ops.map((o, i) => (
              <div className="opedit" key={i}>
                <div className="oprow">
                  <input value={o.label} placeholder="Libellé" onChange={(e) => updateOp(i, { label: e.target.value })} />
                  <input value={o.amount} placeholder="Montant" onChange={(e) => updateOp(i, { amount: e.target.value })} />
                  <button onClick={() => update({ ops: ops.filter((_, k) => k !== i) })} aria-label="Supprimer">
                    ×
                  </button>
                </div>
                <input value={o.date} placeholder="Date et heure" onChange={(e) => updateOp(i, { date: e.target.value })} />
                <div className="logorow">
                  <input
                    className="emoji"
                    value={o.icon ?? ""}
                    maxLength={4}
                    placeholder="🙂"
                    aria-label="Icône (emoji)"
                    onChange={(e) => updateOp(i, { icon: e.target.value, image: undefined })}
                  />
                  <input
                    type="color"
                    aria-label="Couleur du rond"
                    value={o.color ?? COLORS[i % COLORS.length]}
                    onChange={(e) => updateOp(i, { color: e.target.value })}
                  />
                  <label className="upload">
                    {o.image ? "Changer le logo" : "Importer un logo"}
                    <input type="file" accept="image/*" hidden onChange={(e) => onLogo(i, e.target.files?.[0])} />
                  </label>
                  {o.image && (
                    <button className="add" onClick={() => updateOp(i, { image: undefined })}>
                      Retirer
                    </button>
                  )}
                </div>
              </div>
            ))}
            {ops.length < 8 && (
              <button
                className="add"
                onClick={() => update({ ops: [...ops, { label: "Nouvelle opération", date: "Aujourd'hui à 12:00", amount: "-0,00 €" }] })}
              >
                + Ajouter une opération
              </button>
            )}
          </div>
          <div className="formfoot">
            <button onClick={() => update(DEFAULT)}>Réinitialiser</button>
            <button className="primary" onClick={() => setEditing(false)}>
              Terminé
            </button>
          </div>
          <p className="note">Enregistré uniquement dans ce navigateur. N'y mets pas une vraie carte.</p>
        </section>
      )}

      {tab === "compte" && (
        <div className="view">
          <h2 className="sectitle">{card.section}</h2>
          <p className="total">
            Total : <b>{card.balance}</b>
          </p>
          <button className="vlink" onClick={() => setTab("ops")}>
            Consulter les soldes en valeur
          </button>
          <section className="acct">
            <div>
              <div className="name">
                {card.account}
                <button className="pen" onClick={() => setEditing(true)} aria-label="Modifier le compte">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                    <path d="M3 17.2V21h3.8L17.9 9.9l-3.8-3.8L3 17.2zM20.7 7.1a1 1 0 0 0 0-1.4l-2.4-2.4a1 1 0 0 0-1.4 0l-1.8 1.8 3.8 3.8 1.8-1.8z" />
                    <rect x="12" y="19" width="9" height="2" rx="1" />
                  </svg>
                </button>
              </div>
              <p>
                {card.firstName} {card.lastName}
              </p>
              <p>{card.accountNo}</p>
            </div>
            <div className="bal">{card.balance}</div>
          </section>
          <h2 className="sectitle">{card.otherTitle}</h2>
          <p className="total">
            Total : <b>{card.otherBalance}</b>
          </p>
        </div>
      )}

      {tab === "carte" && (
        <div className="view">
          <div className="actions">
            <button onClick={() => setHidden((h) => !h)}>
              <span className={"dot" + (hidden ? " on" : "")}>{hidden ? "◉" : "◎"}</span>
              {hidden ? "Afficher les informations" : "Masquer les informations"}
            </button>
            <button onClick={() => setFrozen((f) => !f)}>
              <span className={"dot" + (frozen ? " on" : "")}>❄</span>
              {frozen ? "Débloquer" : "Bloquer"}
            </button>
            <button onClick={() => setEditing((e) => !e)}>
              <span className={"dot" + (editing ? " on" : "")}>✎</span>
              Modifier
            </button>
          </div>
          {opsList}
        </div>
      )}

      {tab === "ops" && (
        <div className="view">
          {opsList}
        </div>
      )}

      <button className="fab" onClick={() => setTab(tab === "ops" ? "compte" : "ops")} aria-label="Opérations">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="7" r="1.6" /><circle cx="5" cy="12" r="1.6" /><circle cx="5" cy="17" r="1.6" />
          <rect x="9" y="5.9" width="11" height="2.2" rx="1.1" /><rect x="9" y="10.9" width="11" height="2.2" rx="1.1" /><rect x="9" y="15.9" width="11" height="2.2" rx="1.1" />
        </svg>
      </button>
    </main>
    </div>
  );
}
