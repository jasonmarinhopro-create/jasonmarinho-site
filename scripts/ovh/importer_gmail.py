"""Recopie dans le dossier « Envoyés » de jason@jasonmarinho.com (Hostinger) les
réponses que Jason a écrites depuis Gmail sous cette adresse (22/12/2026).

- Lit seulement les messages ENVOYÉS dont l'expéditeur est jason@ ou contact@jasonmarinho.com :
  le reste du Gmail personnel n'est jamais ouvert.
- N'envoie aucun e-mail : copie de dossier à dossier, date d'origine gardée.
- Rejouable : un message déjà présent (même Message-ID) est sauté.
- Journal public : des nombres seulement.

Usage : importer_gmail.py essai | copier
"""
import email, email.utils, imaplib, os, re, ssl, sys

EXPEDITEURS = ("jason@jasonmarinho.com", "contact@jasonmarinho.com")
DEPUIS = "01-Sep-2026"


def dossier_envoyes(m):
    """Nom du dossier « Envoyés » (drapeau \\Sent, sinon nom courant)."""
    _, lignes = m.list()
    noms = []
    for l in lignes or []:
        t = l.decode("utf-8", "replace") if isinstance(l, bytes) else str(l)
        r = re.match(r'\((?P<f>[^)]*)\) (?:"[^"]*"|NIL) (?P<n>.+)$', t)
        if r:
            noms.append((r["f"], r["n"].strip().strip('"')))
    for f, n in noms:
        if "\\sent" in f.lower():
            return n
    for _, n in noms:
        if re.fullmatch(r"(inbox\.)?(sent|sent items|sent messages)", n, re.I):
            return n
    return None


def ident(entete):
    v = email.message_from_bytes(entete).get("Message-ID", "")
    return re.sub(r"\s+", "", str(v))


def ouvrir(m, nom, lecture):
    typ, _ = m.select(f'"{nom}"', readonly=lecture)
    if typ != "OK":
        raise RuntimeError("dossier Envoyés illisible")


def chercher(m, *criteres):
    typ, d = m.uid("SEARCH", *criteres)
    if typ != "OK":
        raise RuntimeError("recherche refusée")
    return d[0].split() if d and d[0] else []


def lire(m, uid, quoi):
    typ, d = m.uid("FETCH", uid, quoi)
    if typ != "OK":
        raise RuntimeError("lecture refusée")
    for x in d:
        if isinstance(x, tuple):
            return x[0], x[1]
    return None, None


def importer(source, cible, copier):
    r = {"trouves": 0, "deja_la": 0, "copies": 0, "ignores": 0, "echecs": 0}
    sg, sh = dossier_envoyes(source), dossier_envoyes(cible)
    if not sg or not sh:
        raise RuntimeError("dossier Envoyés introuvable")
    ouvrir(cible, sh, True)
    connus = set()
    for uid in chercher(cible, "SINCE", DEPUIS):
        _, h = lire(cible, uid, "(BODY.PEEK[HEADER.FIELDS (MESSAGE-ID)])")
        if h:
            connus.add(ident(h))
    ouvrir(source, sg, True)
    uids = []
    for exp in EXPEDITEURS:
        uids += [u for u in chercher(source, "SINCE", DEPUIS, "FROM", f'"{exp}"') if u not in uids]
    for uid in sorted(uids, key=int):
        r["trouves"] += 1
        try:
            _, h = lire(source, uid, "(BODY.PEEK[HEADER.FIELDS (MESSAGE-ID FROM)])")
            mid = ident(h or b"")
            de = email.utils.parseaddr(str(email.message_from_bytes(h or b"").get("From", "")))[1].lower()
            if not mid or de not in EXPEDITEURS:
                r["ignores"] += 1
                continue
            if mid in connus:
                r["deja_la"] += 1
                continue
            if not copier:
                continue
            meta, brut = lire(source, uid, "(INTERNALDATE BODY.PEEK[])")
            quand = imaplib.Internaldate2tuple(meta)
            typ, _ = cible.append(f'"{sh}"', r"(\Seen)", imaplib.Time2Internaldate(quand), brut)
            if typ != "OK":
                raise RuntimeError("copie refusée")
            connus.add(mid)
            r["copies"] += 1
        except Exception as e:  # un message en échec n'arrête pas les autres
            r["echecs"] += 1
            print(f"un message en échec ({type(e).__name__})")
    return r


def principal():
    copier = (sys.argv[1:] or ["essai"])[0] == "copier"
    env = {k: os.environ.get(k, "").strip() for k in ("GMAIL_USER", "GMAIL_APP_PASS", "MAIL_JASON_PASS")}
    manque = [k for k, v in env.items() if not v]
    if manque:
        sys.exit("Secrets absents : " + ", ".join(manque))
    ctx = ssl.create_default_context()
    source = imaplib.IMAP4_SSL("imap.gmail.com", 993, ssl_context=ctx, timeout=60)
    cible = imaplib.IMAP4_SSL("imap.hostinger.com", 993, ssl_context=ctx, timeout=60)
    for nom, m, u, p in (("Gmail", source, env["GMAIL_USER"], env["GMAIL_APP_PASS"].replace(" ", "")), ("Hostinger", cible, EXPEDITEURS[0], env["MAIL_JASON_PASS"])):
        try:
            m.login(u, p)
        except imaplib.IMAP4.error:
            sys.exit(f"{nom} : connexion refusée")
    r = importer(source, cible, copier)
    for m in (source, cible):
        try:
            m.logout()
        except Exception:
            pass
    txt = ", ".join(f"{k} {v}" for k, v in r.items())
    print(f"::notice title=Réponses Gmail ({'copie' if copier else 'essai, rien copié'})::{txt}")
    if r["echecs"]:
        sys.exit(1)


if __name__ == "__main__":
    principal()
