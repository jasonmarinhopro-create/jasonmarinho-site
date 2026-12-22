"""Teste la connexion IMAP et SMTP des boîtes de l'onglet Mails (22/12/2026).
Journal public : adresses de nos domaines et nombres seulement, jamais de mot de passe."""
import imaplib, os, smtplib, ssl

BOITES = [
    ("contact@guidhote.fr", os.environ.get("MAIL_GUIDHOTE_USER") or "contact@guidhote.fr", "MAIL_GUIDHOTE_PASS", "imap.mail.ovh.net", "smtp.mail.ovh.net"),
    ("contact@jasonmarinho.com", os.environ.get("OUTREACH_SMTP_USER") or "contact@jasonmarinho.com", "OUTREACH_SMTP_PASS", "imap.hostinger.com", "smtp.hostinger.com"),
    ("jason@jasonmarinho.com", os.environ.get("MAIL_JASON_USER") or "jason@jasonmarinho.com", "MAIL_JASON_PASS", "imap.hostinger.com", "smtp.hostinger.com"),
]
ctx = ssl.create_default_context()
echecs = 0
for nom, user, secret, imap_h, smtp_h in BOITES:
    pw = os.environ.get(secret, "")
    if not pw:
        print(f"{nom} : secret {secret} absent"); echecs += 1; continue
    try:
        m = imaplib.IMAP4_SSL(imap_h, 993, ssl_context=ctx, timeout=20)
        m.login(user, pw)
        typ, dossiers = m.list()
        typ, data = m.select("INBOX", readonly=True)
        n = int(data[0]) if typ == "OK" else -1
        print(f"{nom} : IMAP ok, {n} e-mails dans la boîte de réception, {len(dossiers or [])} dossiers")
        m.logout()
    except Exception as e:
        echecs += 1; print(f"{nom} : IMAP refusé ({type(e).__name__} {str(e)[:80]})")
    try:
        s = smtplib.SMTP_SSL(smtp_h, 465, context=ctx, timeout=20)
        s.login(user, pw); s.quit()
        print(f"{nom} : SMTP ok (connexion seulement, aucun envoi)")
    except Exception as e:
        echecs += 1; print(f"{nom} : SMTP refusé ({type(e).__name__})")
# Diagnostic sans rien révéler : à quelle adresse correspondent les variables de la prospection ?
u = os.environ.get("OUTREACH_SMTP_USER", "").strip().lower()
f = os.environ.get("OUTREACH_FROM_EMAIL", "").strip().lower()
for nom, v in (("OUTREACH_SMTP_USER", u), ("OUTREACH_FROM_EMAIL", f)):
    print(f"{nom} : " + ("jason@" if v == "jason@jasonmarinho.com" else "contact@" if v == "contact@jasonmarinho.com" else "vide" if not v else "autre"))
print("OUTREACH_SMTP_PASS identique à MAIL_JASON_PASS : " + str(os.environ.get("OUTREACH_SMTP_PASS") == os.environ.get("MAIL_JASON_PASS")))
g = os.environ.get("MAIL_GUIDHOTE_PASS", "")
print(f"MAIL_GUIDHOTE_PASS : {len(g)} caractères, espaces au bord : {g != g.strip()}")
for h in ("ssl0.ovh.net", "pro1.mail.ovh.net", "zimbra1.mail.ovh.net"):
    try:
        m = imaplib.IMAP4_SSL(h, 993, ssl_context=ctx, timeout=15); m.login("contact@guidhote.fr", g.strip()); print(f"guidhote via {h} : ok"); m.logout()
    except Exception as e:
        print(f"guidhote via {h} : {type(e).__name__} {str(e)[:60] if 'auth' in str(e).lower() or 'login' in str(e).lower() else ''}")
print(f"Échecs : {echecs}")
