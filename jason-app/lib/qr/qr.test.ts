import { describe, expect, it } from 'vitest'
import { contenuQr } from './contenu'
import { dessinerQr, svgQr } from './dessin'

describe('contenu du QR code', () => {
  it('Wi-Fi, caractères spéciaux protégés', () => {
    expect(contenuQr('wifi', { ssid: 'Mon;Wifi', mdp: 'a:b"c' })).toBe('WIFI:T:WPA;S:Mon\\;Wifi;P:a\\:b\\"c;;')
    expect(contenuQr('wifi', { ssid: 'Libre', ouvert: true })).toBe('WIFI:T:nopass;S:Libre;;')
    expect(contenuQr('wifi', { ssid: 'X' })).toBeNull()
  })
  it('liens, appels, itinéraire', () => {
    expect(contenuQr('lien', { url: 'guidhote.fr' })).toBe('https://guidhote.fr')
    expect(contenuQr('lien', { url: 'bonjour' })).toBeNull()
    expect(contenuQr('appel', { tel: '+33 6 12 34' })).toBe('tel:+3361234')
    expect(contenuQr('itineraire', { adresse: '1 rue A, Lyon' })).toContain('destination=1%20rue%20A')
    expect(contenuQr('mail', { mail: 'a@b' })).toBeNull()
  })
})
it('dessine un QR code foncé sur fond blanc', () => {
  const q = dessinerQr('WIFI:T:WPA;S:Été à Sète;P:x;;')
  expect(q.taille).toBeGreaterThan(20)
  const s = svgQr(q, '#0B1D16', '#FFFFFF')
  expect(s).toContain('fill="#FFFFFF"')
  expect(s).toContain('evenodd')
  expect(svgQr(q, '#000000', null, 'javascript:alert(1)')).not.toContain('<image')
  expect(svgQr(dessinerQr('x', true, true), '#000000', null, 'data:image/png;base64,AAAA')).toContain('<image')
})
