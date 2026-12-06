// FICHIER GÉNÉRÉ depuis jason-app/lib/pros/identite.ts par jason-app/scripts/gen-pro-identite.mjs.
// Ne pas modifier à la main.
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var stdin_exports = {};
__export(stdin_exports, {
  MESSAGES_SIRET: () => MESSAGES_SIRET,
  activiteCoherente: () => activiteCoherente,
  interrogerSirene: () => interrogerSirene,
  jugerSiret: () => jugerSiret,
  lireSirene: () => lireSirene,
  nettoyerSiret: () => nettoyerSiret,
  nomSimple: () => nomSimple,
  nomsCorrespondent: () => nomsCorrespondent,
  normaliserTelephone: () => normaliserTelephone,
  siretCleValide: () => siretCleValide,
  verifierSiret: () => verifierSiret
});
module.exports = __toCommonJS(stdin_exports);
function normaliserTelephone(raw) {
  let s = String(raw ?? "").trim().replace(/[\s.\-()/]/g, "");
  if (!s) return null;
  if (s.startsWith("00")) s = "+" + s.slice(2);
  if (s.startsWith("+")) {
    let d = s.slice(1);
    if (!/^[0-9]+$/.test(d)) return null;
    if (d.startsWith("33")) {
      d = "33" + d.slice(2).replace(/^0/, "");
      return /^33[1-9][0-9]{8}$/.test(d) ? "+" + d : null;
    }
    return /^[1-9][0-9]{6,14}$/.test(d) ? "+" + d : null;
  }
  if (!/^[0-9]+$/.test(s)) return null;
  if (/^0[1-9][0-9]{8}$/.test(s)) return "+33" + s.slice(1);
  if (/^33[1-9][0-9]{8}$/.test(s)) return "+" + s;
  return null;
}
function nettoyerSiret(raw) {
  const s = String(raw ?? "").replace(/[\s.]/g, "");
  return /^[0-9]{14}$/.test(s) ? s : null;
}
function siretCleValide(siret) {
  if (!/^[0-9]{14}$/.test(siret)) return false;
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    let n = Number(siret[13 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  if (sum % 10 === 0) return true;
  return siret.startsWith("356000000") && siret.split("").reduce((n, c) => n + Number(c), 0) % 5 === 0;
}
function nomSimple(s) {
  return String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]+/g, " ").trim();
}
const diffuse = (s) => !!s && !/\[ND\]/i.test(s);
function nomsCorrespondent(declare, registre) {
  const nom = nomSimple(declare.nom);
  const prenom = nomSimple(declare.prenom).split(" ")[0];
  if (!nom || !prenom) return false;
  const noms = [registre.nom, registre.nomUsage].filter(diffuse).map(nomSimple).filter(Boolean);
  const prenoms = (registre.prenoms ?? []).filter(diffuse).map((p) => nomSimple(p).split(" ")[0]).filter(Boolean);
  return noms.includes(nom) && prenoms.includes(prenom);
}
const NAF_METIER = {
  // Photo, vidéo, création artistique, design, communication
  photographer: /^(74\.20|74\.10|59\.1[1-4]|90\.0[1-3]|73\.1[1-2]|18\.1[1-4]|63\.12)/,
  // Nettoyage, blanchisserie, services aux ménages, conciergerie, gestion de biens
  cleaner: /^(81\.[1-3]|96\.0[1-9]|97\.00|68\.3[1-2]|82\.99|55\.[1-9]|88\.10|88\.99)/,
  // Bâtiment, réparation, installation, entretien des espaces verts
  depannage: /^(43\.|42\.|41\.20|33\.|95\.|81\.30|81\.10|80\.20)/
};
function activiteCoherente(metier, naf) {
  if (!naf || !/^[0-9]{2}\.[0-9]{2}[A-Z]$/.test(naf)) return null;
  return NAF_METIER[metier].test(naf);
}
const str = (v) => typeof v === "string" && v.trim() ? v.trim() : null;
function lireSirene(json) {
  const e = json?.etablissement;
  if (!e || typeof e.siret !== "string") return null;
  const ul = e.uniteLegale ?? {};
  const periodes = Array.isArray(e.periodesEtablissement) ? e.periodesEtablissement : [];
  const courante = periodes.find((p) => p.dateFin == null) ?? periodes[0] ?? {};
  const adr = e.adresseEtablissement ?? {};
  const prenoms = ["prenomUsuelUniteLegale", "prenom1UniteLegale", "prenom2UniteLegale", "prenom3UniteLegale", "prenom4UniteLegale"].map((k) => str(ul[k])).filter((p) => !!p);
  const etatEtab = str(courante.etatAdministratifEtablissement);
  const etatUl = str(ul.etatAdministratifUniteLegale);
  const valeurs = [ul.nomUniteLegale, ul.prenom1UniteLegale, ul.denominationUniteLegale, adr.libelleCommuneEtablissement];
  return {
    siret: e.siret,
    actif: etatEtab === "A" && etatUl !== "C",
    entrepreneurIndividuel: str(ul.categorieJuridiqueUniteLegale) === "1000",
    diffusionPartielle: str(ul.statutDiffusionUniteLegale) === "P" || str(e.statutDiffusionEtablissement) === "P" || valeurs.some((v) => typeof v === "string" && /\[ND\]/i.test(v)),
    denomination: str(ul.denominationUniteLegale),
    nom: str(ul.nomUniteLegale),
    nomUsage: str(ul.nomUsageUniteLegale),
    prenoms,
    naf: str(courante.activitePrincipaleEtablissement) ?? str(ul.activitePrincipaleUniteLegale),
    commune: str(adr.libelleCommuneEtablissement),
    codePostal: str(adr.codePostalEtablissement)
  };
}
function jugerSiret(metier, declare, infos) {
  if (!infos.actif) return { ok: false, refus: "ferme" };
  const aRevoir = [];
  if (infos.entrepreneurIndividuel) {
    const nomsLisibles = diffuse(infos.nom) && infos.prenoms.some(diffuse);
    if (nomsLisibles) {
      if (!nomsCorrespondent(declare, { nom: infos.nom, nomUsage: infos.nomUsage, prenoms: infos.prenoms })) return { ok: false, refus: "nom" };
    } else {
      aRevoir.push("noms non diffus\xE9s par l\u2019INSEE");
    }
  }
  const coherente = activiteCoherente(metier, infos.naf);
  if (coherente === false) aRevoir.push(`activit\xE9 ${infos.naf}`);
  return { ok: true, infos, activiteCoherente: coherente, aRevoir };
}
const MESSAGES_SIRET = {
  format: "Le SIRET doit faire 14 chiffres.",
  cle: "Ce SIRET n\u2019existe pas : v\xE9rifie les 14 chiffres (ils figurent sur ton avis de situation INSEE ou sur l\u2019annuaire des entreprises).",
  introuvable: "Ce SIRET est introuvable dans le r\xE9pertoire de l\u2019INSEE. V\xE9rifie les 14 chiffres.",
  ferme: "Ce SIRET correspond \xE0 un \xE9tablissement ferm\xE9. Indique le SIRET de ton \xE9tablissement en activit\xE9.",
  nom: "Le nom et le pr\xE9nom ne correspondent pas \xE0 ceux enregistr\xE9s pour ce SIRET \xE0 l\u2019INSEE. Pour une entreprise individuelle, indique les tiens tels qu\u2019ils figurent au r\xE9pertoire.",
  indisponible: "Le r\xE9pertoire de l\u2019INSEE ne r\xE9pond pas pour le moment. R\xE9essaie dans quelques minutes."
};
const SIRENE_URL = "https://api.insee.fr/api-sirene/3.11/siret/";
async function interrogerSirene(siret, apiKey, fetchFn = fetch) {
  for (let essai = 0; essai < 3; essai++) {
    if (essai) await new Promise((r) => setTimeout(r, 700 * essai));
    try {
      const res = await fetchFn(SIRENE_URL + siret, {
        headers: { "X-INSEE-Api-Key-Integration": apiKey, Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(6e3)
      });
      if (res.status === 404) return { statut: "introuvable" };
      if (res.status === 403) return { statut: "non_diffusible" };
      if (res.status === 429 || res.status >= 500) continue;
      if (!res.ok) return { statut: "indisponible" };
      const infos = lireSirene(await res.json());
      return infos ? { statut: "ok", infos } : { statut: "indisponible" };
    } catch {
    }
  }
  return { statut: "indisponible" };
}
async function verifierSiret(metier, rawSiret, declare, apiKey, fetchFn = fetch) {
  const siret = nettoyerSiret(rawSiret);
  if (!siret) return { ok: false, refus: "format" };
  if (!siretCleValide(siret)) return { ok: false, refus: "cle" };
  if (!apiKey) return { ok: false, refus: "indisponible" };
  const r = await interrogerSirene(siret, apiKey, fetchFn);
  if (r.statut === "introuvable") return { ok: false, refus: "introuvable" };
  if (r.statut === "indisponible") return { ok: false, refus: "indisponible" };
  if (r.statut === "non_diffusible") {
    const infos = { siret, actif: true, entrepreneurIndividuel: false, diffusionPartielle: true, denomination: null, nom: null, nomUsage: null, prenoms: [], naf: null, commune: null, codePostal: null };
    return { ok: true, infos, activiteCoherente: null, aRevoir: ["\xE9tablissement non diffusible (INSEE)"] };
  }
  if (r.statut !== "ok") return { ok: false, refus: "indisponible" };
  return jugerSiret(metier, declare, r.infos);
}
