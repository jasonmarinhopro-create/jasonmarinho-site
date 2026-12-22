#!/usr/bin/env python3
"""E-mails Guidhôte chez OVH, pilotés par l'API (22/12/2026, Jason : « prends la main »).

Lancé par le workflow « OVH : e-mails » (.github/workflows/ovh-mails.yml), clés
OVH_APPLICATION_KEY / _SECRET / OVH_CONSUMER_KEY (droits limités à /email/* et /domain/*).
Dépôt public : le journal n'affiche jamais de mot de passe ni d'adresse extérieure
(Gmail perso…) : seules les adresses de nos domaines apparaissent en clair.

  python scripts/ovh/mails.py etat        lecture seule : boîtes, alias, redirections, DNS
  python scripts/ovh/mails.py appel       un appel précis (METHODE, CHEMIN, DONNEES en variables) :
                                          sert à explorer puis à appliquer, réponse masquée
"""
import json, os, re, sys, time
import ovh

NOS_DOMAINES = ('guidhote.fr', 'guidehote.fr', 'jasonmarinho.com')
DOMAINES_OVH = ('guidhote.fr', 'guidehote.fr')


def masque(v):
    """Adresse de nos domaines en clair, toute autre adresse masquée."""
    if not isinstance(v, str):
        return v
    def rep(m):
        a = m.group(0)
        return a if a.lower().split('@')[-1] in NOS_DOMAINES else '(adresse extérieure)'
    return re.sub(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', rep, v)


def client():
    return ovh.Client(endpoint='ovh-eu', application_key=os.environ['OVH_APPLICATION_KEY'],
                      application_secret=os.environ['OVH_APPLICATION_SECRET'], consumer_key=os.environ['OVH_CONSUMER_KEY'])


def get(c, path, **kw):
    for essai in range(3):
        try:
            return c.get(path, **kw)
        except ovh.exceptions.ResourceNotFoundError:
            return None
        except (ovh.exceptions.HTTPError, ovh.exceptions.NetworkError) as e:
            if essai == 2:
                print(f'  ! {path} : {type(e).__name__}')
                return None
            time.sleep(2 + essai * 3)
        except ovh.exceptions.APIError as e:
            print(f'  ! {path} : {type(e).__name__} {masque(str(e))[:160]}')
            return None


def etat(c):
    print('== Zimbra')
    for s in get(c, '/email/zimbra') or []:
        print(f'service {s}')
        for p in ('', '/domain', '/account', '/alias', '/redirection'):
            r = get(c, f'/email/zimbra/{s}{p}')
            if p == '':
                print('  infos :', masque(json.dumps({k: r.get(k) for k in ('state', 'offer', 'organizationLabel', 'displayName')} if isinstance(r, dict) else r, ensure_ascii=False)))
                continue
            print(f'  {p[1:]} : {len(r) if isinstance(r, list) else r}')
            for i in (r or [])[:20]:
                d = get(c, f'/email/zimbra/{s}{p}/{i}')
                keep = {k: d.get(k) for k in d if k in ('email', 'name', 'alias', 'from', 'to', 'source', 'destination', 'domainName', 'expectedDNSConfig', 'dnsDiagnostic', 'offer', 'quota', 'currentUsage', 'status', 'state', 'slotId', 'isBlocked', 'lastLogonDate')} if isinstance(d, dict) else d
                print('   -', masque(json.dumps(keep, ensure_ascii=False, default=str))[:600])
    print('== MX Plan / redirections par domaine')
    for d in DOMAINES_OVH:
        info = get(c, f'/email/domain/{d}')
        print(f'{d} : offre e-mail {masque(json.dumps({k: info.get(k) for k in ("offer", "status", "domain")}, ensure_ascii=False)) if isinstance(info, dict) else "aucune"}')
        reds = get(c, f'/email/domain/{d}/redirection') or []
        print(f'  redirections : {len(reds)}')
        for rid in reds:
            r = get(c, f'/email/domain/{d}/redirection/{rid}') or {}
            print('   -', masque(f"{r.get('from')} -> {r.get('to')} (copie locale : {r.get('localCopy')})"))
        accs = get(c, f'/email/domain/{d}/account') or []
        print(f'  comptes MX Plan : {len(accs)}')
    print('== DNS (zones OVH)')
    for d in DOMAINES_OVH:
        recs = get(c, f'/domain/zone/{d}/record') or []
        print(f'{d} : {len(recs)} enregistrements')
        for rid in recs:
            r = get(c, f'/domain/zone/{d}/record/{rid}') or {}
            t = r.get('fieldType')
            if t in ('MX', 'TXT', 'SPF', 'CNAME', 'SRV', 'A', 'AAAA', 'NS'):
                print(f"   {t:5} {r.get('subDomain') or '@':28} {masque(str(r.get('target')))[:150]}")


if __name__ == '__main__':
    op = sys.argv[1] if len(sys.argv) > 1 else 'etat'
    c = client()
    if op == 'etat':
        etat(c)
    elif op == 'appel':
        # Lu dans l'événement et non en variables : GitHub affiche les variables d'une étape dans le journal public.
        ev = json.load(open(os.environ['GITHUB_EVENT_PATH'])).get('inputs') or {} if os.environ.get('GITHUB_EVENT_PATH') else {}
        m = (ev.get('methode') or os.environ.get('METHODE') or 'GET').upper()
        chemin = ev.get('chemin') or os.environ['CHEMIN']
        brut = ev.get('donnees') or os.environ.get('DONNEES')
        donnees = json.loads(brut) if brut else None
        if m != 'GET' and not chemin.startswith(('/email/', '/domain/', '/v2/zimbra/')):
            sys.exit('écriture refusée hors e-mails et domaines')
        try:
            r = c.call(m, chemin, donnees) if m != 'GET' else c.get(chemin)
            print(masque(json.dumps(r, ensure_ascii=False, default=str, indent=1))[:20000])
        except ovh.exceptions.APIError as e:
            print(f'ERREUR {type(e).__name__} : {masque(str(e))[:400]}')
            sys.exit(1)
    else:
        sys.exit(f'opération inconnue : {op}')
