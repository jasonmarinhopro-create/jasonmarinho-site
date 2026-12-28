import { describe, it, expect } from 'vitest'
import {
  worst, overallSummary, stripeAccountIssues, isMissingRelation, workflowHealth, prospectionHealth, envHealth,
  serverHealthCheck, parseMeminfo, encryptionKeyValid,
  WATCHED_WORKFLOWS, type HealthCheck, type StripeAccountInfo,
} from './health'

const okAccount: StripeAccountInfo = {
  id: 'acct_123456', mcc: '7011', chargesEnabled: true, payoutsEnabled: true,
  currentlyDue: 0, pastDue: 0, disabledReason: null, feesPayer: 'application', detailsSubmitted: true,
}

describe('worst / overallSummary', () => {
  it('garde le niveau le plus grave', () => {
    expect(worst(['ok', 'warn', 'ok'])).toBe('warn')
    expect(worst(['unknown', 'alert', 'warn'])).toBe('alert')
    expect(worst([])).toBe('ok')
  })
  it('résume en français', () => {
    const c = (level: HealthCheck['level']): HealthCheck => ({ key: level, title: level, level, summary: '', items: [] })
    expect(overallSummary([c('ok'), c('ok')]).text).toBe('Tout va bien')
    expect(overallSummary([c('warn'), c('ok')]).text).toBe('1 point à surveiller')
    expect(overallSummary([c('alert'), c('alert'), c('warn')]).text).toBe('2 points à régler, 1 à surveiller')
  })
})

describe('stripeAccountIssues', () => {
  it('compte prêt : rien à signaler', () => {
    expect(stripeAccountIssues(okAccount)).toEqual({ level: 'ok', issues: [] })
  })
  it('code d\'activité 7392 : simple information, pas une alerte', () => {
    const r = stripeAccountIssues({ ...okAccount, mcc: '7392' })
    expect(r.level).toBe('ok')
    expect(r.issues[0]).toContain('7392')
  })
  it('paiements bloqués et informations en retard : à régler', () => {
    const r = stripeAccountIssues({ ...okAccount, chargesEnabled: false, pastDue: 2 })
    expect(r.level).toBe('alert')
    expect(r.issues).toContain('paiements bloqués par Stripe')
    expect(r.issues.some(i => i.includes('2 informations en retard'))).toBe(true)
  })
  it('inscription pas terminée : à surveiller, pas d\'alerte paiements', () => {
    const r = stripeAccountIssues({ ...okAccount, detailsSubmitted: false, chargesEnabled: false, payoutsEnabled: false })
    expect(r.level).toBe('warn')
    expect(r.issues).toEqual(['inscription Stripe pas terminée'])
  })
})

describe('isMissingRelation', () => {
  it('reconnaît table ou colonne absente', () => {
    for (const c of ['42P01', '42703', 'PGRST204', 'PGRST205']) expect(isMissingRelation(c)).toBe(true)
    expect(isMissingRelation('23505')).toBe(false)
    expect(isMissingRelation(null)).toBe(false)
  })
})

describe('workflowHealth', () => {
  const backup = WATCHED_WORKFLOWS.find(w => w.label === 'Sauvegarde de la base')!
  const now = new Date('2026-10-07T10:00:00Z') // mercredi
  it('un passage annulé par un envoi plus récent ne compte pas comme un échec', () => {
    const r = workflowHealth(backup, [
      { path: backup.path, status: 'completed', conclusion: 'cancelled', createdAt: '2026-10-07T09:30:00Z' },
      { path: backup.path, status: 'completed', conclusion: 'success', createdAt: '2026-10-07T02:17:00Z' },
    ], now)
    expect(r.level).toBe('ok')
  })
  it('réussi récemment : ok', () => {
    const r = workflowHealth(backup, [{ path: backup.path, status: 'completed', conclusion: 'success', createdAt: '2026-10-07T02:17:00Z' }], now)
    expect(r.level).toBe('ok')
    expect(r.detail).toContain('il y a 8 h')
  })
  it('dernier passage en échec : alerte', () => {
    const r = workflowHealth(backup, [{ path: backup.path, status: 'completed', conclusion: 'failure', createdAt: '2026-10-07T02:17:00Z' }], now)
    expect(r.level).toBe('alert')
  })
  it('passage en cours ignoré, on lit le dernier terminé', () => {
    const r = workflowHealth(backup, [
      { path: backup.path, status: 'in_progress', conclusion: null, createdAt: '2026-10-07T09:59:00Z' },
      { path: backup.path, status: 'completed', conclusion: 'success', createdAt: '2026-10-07T02:17:00Z' },
    ], now)
    expect(r.level).toBe('ok')
  })
  it('trop ancien : à surveiller', () => {
    const r = workflowHealth(backup, [{ path: backup.path, status: 'completed', conclusion: 'success', createdAt: '2026-10-04T02:17:00Z' }], now)
    expect(r.level).toBe('warn')
  })
  it('aucun passage : à surveiller', () => {
    expect(workflowHealth(backup, [], now).level).toBe('warn')
  })
})

describe('prospectionHealth', () => {
  const s = (lastRunAt: string | null, pause = false) => ({ lastRunAt, envoyesJour: 0, pause })
  const vendredi = '2026-12-25T07:21:00Z'
  it('week-end et lundi avant le passage : vendredi suffit', () => {
    expect(prospectionHealth(s(vendredi), new Date('2026-12-27T15:00:00Z')).level).toBe('ok')
    expect(prospectionHealth(s(vendredi), new Date('2026-12-28T07:40:00Z')).level).toBe('ok')
  })
  it('lundi après le passage : à surveiller s’il manque, ok sinon', () => {
    const lundi = new Date('2026-12-28T15:00:00Z')
    expect(prospectionHealth(s(vendredi), lundi)).toMatchObject({ level: 'warn', detail: expect.stringContaining('lundi 28 décembre') })
    expect(prospectionHealth({ ...s('2026-12-28T07:21:00Z'), envoyesJour: 50 }, lundi)).toMatchObject({ level: 'ok', detail: expect.stringContaining('50 e-mails partis') })
  })
  it('en pause : pas d’alerte ; jamais passé : à surveiller', () => {
    expect(prospectionHealth(s(null, true), new Date(vendredi)).level).toBe('ok')
    expect(prospectionHealth(s(null), new Date(vendredi)).level).toBe('warn')
  })
})

describe('envHealth', () => {
  it('signale les clés absentes, critiques en alerte', () => {
    const items = envHealth({ RESEND_API_KEY: 'x', STRIPE_SECRET_KEY: 'x', STRIPE_WEBHOOK_SECRET: 'x' })
    const connect = items.find(i => i.label.includes('Comptes connectés'))!
    expect(connect.level).toBe('alert')
    expect(connect.detail).toContain('STRIPE_CONNECT_WEBHOOK_SECRET')
    expect(items.find(i => i.label.startsWith('E-mails'))!.level).toBe('ok')
    expect(items.find(i => i.label.startsWith('Notifications'))!.level).toBe('warn')
  })
  it('ne renvoie jamais la valeur d\'une clé', () => {
    const items = envHealth({ RESEND_API_KEY: 'secret-value-123' })
    expect(JSON.stringify(items)).not.toContain('secret-value-123')
  })
})

describe('offres gratuites', () => {
  const MB = 1024 ** 2
  it('stockage et sortie des photos', async () => {
    const { freeQuotaCheck } = await import('./health')
    const ok = freeQuotaCheck([{ bucket_id: 'menage-photos', bytes: 120 * MB, objects: 40 }, { bucket_id: 'pro-portfolio', bytes: 8 * MB }], 300)
    expect(ok.level).toBe('ok')
    expect(ok.summary).toContain('128 Mo de photos')
    expect(freeQuotaCheck([{ bucket_id: 'menage-photos', bytes: 700 * MB }], 0).level).toBe('warn')
    expect(freeQuotaCheck([{ bucket_id: 'menage-photos', bytes: 800 * MB }], 0).level).toBe('alert')
    expect(freeQuotaCheck([], 10_000).level).toBe('warn')
    expect(freeQuotaCheck(null, null).level).toBe('unknown')
  })
})

describe('serveur', () => {
  const GB = 1024 ** 3
  const base = { memTotal: 4 * GB, memAvailable: 3 * GB, diskTotal: 40 * GB, diskFree: 32 * GB, load1: 0.2, cpus: 2, uptimeSec: 7200, certDays: 80, version: '20261213-1532-abc1234' }
  it('à l\'aise', () => {
    const c = serverHealthCheck(base)
    expect(c.level).toBe('ok')
    expect(c.summary).toContain('75 %')
  })
  it('mémoire juste puis disque plein', () => {
    expect(serverHealthCheck({ ...base, memAvailable: 0.6 * GB }).level).toBe('warn')
    expect(serverHealthCheck({ ...base, memAvailable: 0.2 * GB }).level).toBe('alert')
    expect(serverHealthCheck({ ...base, diskFree: 2 * GB }).level).toBe('alert')
    expect(serverHealthCheck({ ...base, certDays: 5 }).level).toBe('alert')
  })
  it('lit /proc/meminfo', () => {
    expect(parseMeminfo('MemTotal:        3905536 kB\nMemFree:  100 kB\nMemAvailable:    3040000 kB\n')).toEqual({ total: 3905536 * 1024, available: 3040000 * 1024 })
    expect(parseMeminfo('rien')).toBeNull()
  })
  it('clé de chiffrement', () => {
    expect(encryptionKeyValid(Buffer.alloc(32, 1).toString('base64'))).toBe(true)
    expect(encryptionKeyValid('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMN')).toBe(false)
    expect(encryptionKeyValid(undefined)).toBe(false)
  })
  it('fiches pros : le workflow GitHub remplace le hook Vercel', () => {
    const items = envHealth({ SITE_REBUILD_WORKFLOW: 'x', GITHUB_DISPATCH_TOKEN: 'y' })
    expect(items.find(i => i.label === 'Mise en ligne des fiches pros')?.level).toBe('ok')
  })
})

describe('lecture en clair', () => {
  const c = (key: string, level: 'ok' | 'warn' | 'alert' | 'unknown', items: import('./health').HealthItem[] = []) => ({ key, title: key, level, summary: `résumé ${key}`, items })
  const copieKo = c('taches', 'alert', [{ label: 'Sauvegarde de la base', detail: 'dernier passage en échec', level: 'alert', href: 'https://github.com/x' }, { label: 'Indexation Google', detail: 'réussi', level: 'ok' }])
  it('la sauvegarde en échec concerne les données, pas les e-mails', async () => {
    const { quatreQuestions, aFaireSante } = await import('./health')
    const q = quatreQuestions([c('serveur', 'ok'), c('loyers', 'warn'), c('emails', 'ok'), copieKo, c('migrations', 'ok')])
    expect(q.map(x => x.level)).toEqual(['ok', 'warn', 'ok', 'alert'])
    const f = aFaireSante([c('loyers', 'warn'), copieKo])
    expect(f.map(x => x.titre)).toEqual(['Sauvegarde de la base', 'loyers'])
    expect(f[0].action?.label).toBe('Relancer la sauvegarde')
    expect(aFaireSante([c('serveur', 'ok'), c('stripe', 'unknown')])).toEqual([])
  })
  it('sept derniers jours de sauvegarde', async () => {
    const { nuitsSauvegarde } = await import('./health')
    const run = (createdAt: string, conclusion: string) => ({ path: 'x', status: 'completed', conclusion, createdAt })
    const n = nuitsSauvegarde([run('2026-12-26T13:20:00Z', 'failure'), run('2026-12-25T13:20:00Z', 'failure'), run('2026-12-25T20:50:00Z', 'success')], new Date('2026-12-27T08:00:00Z'))
    expect(n.map(x => x.etat)).toEqual(['rien', 'rien', 'rien', 'rien', 'ok', 'echec', 'attente'])
    expect(n[6].jour).toBe('dim')
  })
})
