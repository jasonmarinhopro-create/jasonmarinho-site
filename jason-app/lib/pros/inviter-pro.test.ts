import { describe, it, expect, vi, beforeEach } from 'vitest'
vi.mock('server-only', () => ({}))
vi.mock('@/lib/logger', () => ({ logger: () => ({ info() {}, warn() {}, error() {} }) }))
vi.mock('@/lib/pros/admin-fiche', () => ({ requireAdmin: vi.fn(async () => ({ userId: 'admin' })) }))
const send = vi.fn(async (_m: unknown) => ({ error: null }))
vi.mock('resend', () => ({ Resend: class { emails = { send } } }))

// Base simulée : une fiche, les appels d'auth admin, les mises à jour reçues
type Fiche = { id: string; user_id: string | null; email: string | null; full_name: string; pseudo: string | null }
let fiche: Fiche | null
let raceAvantRattachement = false
const calls: string[] = []
const auth = {
  createUser: vi.fn(async (o: { email: string }) => { calls.push(`create:${o.email}`); return { data: { user: { id: 'u1' } }, error: null } }),
  deleteUser: vi.fn(async (id: string) => { calls.push(`delete:${id}`); return {} }),
  generateLink: vi.fn(async () => ({ data: { properties: { hashed_token: 'jeton_de_test_assez_long_123' } }, error: null })),
}
function table(name: string) {
  const q: Record<string, unknown> = {}
  let mode = 'select'
  let patch: Record<string, unknown> = {}
  const chain = () => q
  Object.assign(q, {
    select: () => q, eq: chain, is: chain,
    maybeSingle: async () => ({ data: name === 'cleaners' ? fiche : null }),
    upsert: async () => ({ error: null }),
    update: (p: Record<string, unknown>) => { mode = 'update'; patch = p; return q },
    then: (res: (v: unknown) => void) => {
      if (mode === 'update' && name === 'cleaners') {
        if (raceAvantRattachement || !fiche || fiche.user_id) return res({ data: [], error: null })
        fiche = { ...fiche, ...(patch as Partial<Fiche>) }
        calls.push('rattache')
        return res({ data: [{ id: fiche.id }], error: null })
      }
      if (mode === 'update') calls.push(`maj:${name}`)
      return res({ data: null, error: null })
    },
  })
  return q
}
vi.mock('@/lib/supabase/service', () => ({ getServiceClient: () => ({ from: table, auth: { admin: auth } }) }))

import { inviterProSansCompte, lienInvitation } from './inviter-pro'

beforeEach(() => {
  fiche = { id: 'f1', user_id: null, email: 'Equipe@Exemple.fr', full_name: 'Nadia Petit', pseudo: 'Net Clair' }
  raceAvantRattachement = false
  calls.length = 0
  send.mockClear()
  process.env.RESEND_API_KEY = 'test'
})

describe('inviterProSansCompte', () => {
  it('crée le compte, rattache la fiche et le registre, puis envoie l’invitation', async () => {
    const r = await inviterProSansCompte('cleaner', 'f1')
    expect(r).toEqual({ success: true })
    expect(calls).toEqual(['create:equipe@exemple.fr', 'rattache', 'maj:pro_identifiants'])
    expect(fiche?.user_id).toBe('u1')
    const mail = send.mock.calls[0][0] as { to: string; subject: string; html: string }
    expect(mail.to).toBe('equipe@exemple.fr')
    expect(mail.html).toContain(lienInvitation('jeton_de_test_assez_long_123'))
    expect(mail.html).toContain('Net Clair')
  })
  it('ne touche pas une fiche qui a déjà un compte', async () => {
    fiche = { ...fiche!, user_id: 'quelquun' }
    expect(await inviterProSansCompte('cleaner', 'f1')).toEqual({ error: 'Cette fiche a déjà un compte.' })
    expect(calls).toEqual([])
  })
  it('fiche rattachée entre-temps : le compte créé est supprimé, rien d’autre', async () => {
    raceAvantRattachement = true
    const r = await inviterProSansCompte('cleaner', 'f1')
    expect(r.error).toMatch(/changé/)
    expect(calls).toEqual(['create:equipe@exemple.fr', 'delete:u1'])
    expect(send).not.toHaveBeenCalled()
  })
  it('compte déjà existant à cet e-mail : refus, aucun rattachement', async () => {
    auth.createUser.mockResolvedValueOnce({ data: { user: null }, error: { message: 'A user with this email address has already been registered' } } as never)
    const r = await inviterProSansCompte('cleaner', 'f1')
    expect(r.error).toMatch(/existe déjà/)
    expect(fiche?.user_id).toBeNull()
  })
  it('e-mail en échec : compte et rattachement gardés, avertissement', async () => {
    send.mockResolvedValueOnce({ error: { message: 'quota' } } as never)
    const r = await inviterProSansCompte('cleaner', 'f1')
    expect(r.success).toBe(true)
    expect(r.avertissement).toMatch(/Mot de passe oublié/)
  })
})
