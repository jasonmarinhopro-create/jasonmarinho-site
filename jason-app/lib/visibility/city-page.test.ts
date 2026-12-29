import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { CITY_ALIASES, CITY_PAGE_SLUGS, INTL_CITY_PAGES, anyCitySlugOf, intlCitySlugOf, citySlugOf, cityPagePath, cityLabel, internalReferrerPath, slugifyCity } from './city-page'

const SITE = path.resolve(__dirname, '../../..')

describe('page de ville des pros', () => {
  it('la liste correspond aux pages du site statique', () => {
    for (const prefix of ['photographe-lcd-', 'menage-lcd-']) {
      const dirs = fs.readdirSync(SITE).filter(d => d.startsWith(prefix)).map(d => d.slice(prefix.length)).sort()
      // Québec (Canada) : page photographe seule, hors de la liste française
      const intl = prefix === 'photographe-lcd-' ? Object.keys(INTL_CITY_PAGES) : []
      expect(dirs.filter(d => !intl.includes(d))).toEqual([...CITY_PAGE_SLUGS].sort())
    }
  })

  it('chaque autre nom mène à une page existante', () => {
    for (const target of Object.values(CITY_ALIASES)) expect(CITY_PAGE_SLUGS).toContain(target)
  })

  it('retrouve la page depuis la ville saisie', () => {
    expect(slugifyCity('Saint-Malo')).toBe('saint-malo')
    expect(citySlugOf('Lyon 6e')).toBe('lyon')
    expect(citySlugOf('LYON')).toBe('lyon')
    expect(citySlugOf('Paris 15')).toBe('paris')
    expect(citySlugOf('St Malo')).toBe('saint-malo')
    expect(citySlugOf('Clermont Ferrand')).toBe('clermont-ferrand')
    expect(citySlugOf('La Rochelle')).toBe('la-rochelle')
    expect(citySlugOf('Nîmes')).toBe('nimes')
    expect(citySlugOf('Villeurbanne')).toBe('villeurbanne')
    expect(citySlugOf('Vénissieux')).toBeNull()
    expect(citySlugOf('Lyonnais')).toBeNull()
    expect(citySlugOf(null)).toBeNull()
    expect(citySlugOf('75015 Paris')).toBe('paris')
    expect(citySlugOf("Les Sables-d'Olonne")).toBe('les-sables-d-olonne')
    expect(citySlugOf("Sables d'Olonne")).toBe('les-sables-d-olonne')
    expect(citySlugOf('Vendée')).toBe('les-sables-d-olonne')
    expect(citySlugOf("Vendée et Sables d'Olonne")).toBe('les-sables-d-olonne')
    expect(citySlugOf('La Roche-sur-Yon', "Vendée, Les Sables-d'Olonne")).toBe('les-sables-d-olonne')
    expect(citySlugOf('Lyon', 'Vendée')).toBe('lyon')
    expect(citySlugOf('Villeneuve-Loubet près de Nice')).toBe('villeneuve-loubet')
    // Homonymes des villes ajoutées le 28/12/2026
    expect(citySlugOf('Arras')).toBe('arras')
    expect(citySlugOf('Pas-de-Calais')).toBeNull()
    expect(citySlugOf('Calais')).toBe('calais')
    expect(citySlugOf('Saint-Denis')).toBe('saint-denis')
    expect(citySlugOf('Seine-Saint-Denis')).toBeNull()
    expect(citySlugOf('97400 Saint-Denis')).toBeNull()
    expect(citySlugOf('Saint-Denis de La Réunion')).toBeNull()
    expect(citySlugOf('Saint-Quentin')).toBe('saint-quentin')
    expect(citySlugOf('Saint-Quentin-en-Yvelines')).toBeNull()
    expect(citySlugOf('Saintes')).toBe('saintes')
    expect(citySlugOf('Saintes-Maries-de-la-Mer')).toBeNull()
    expect(citySlugOf('Colomiers')).toBe('colomiers')
    expect(citySlugOf('La Teste')).toBe('la-teste-de-buch')
    expect(citySlugOf('Huez')).toBe('alpe-d-huez')
    expect(citySlugOf("L'Île-Rousse")).toBe('ile-rousse')
    expect(citySlugOf('Port-Barcarès')).toBe('le-barcares')
    expect(citySlugOf('Valfréjus')).toBe('modane')
    expect(citySlugOf('Saint-Florent')).toBe('saint-florent')
    expect(citySlugOf('Châtel')).toBe('chatel')
    expect(citySlugOf('Châtel (74)')).toBe('chatel')
    expect(citySlugOf('Châtel-Guyon')).toBeNull()
    expect(citySlugOf('Châtel-Saint-Germain')).toBeNull()
    expect(citySlugOf('Saint-Bon-Tarentaise')).toBe('courchevel')
    expect(citySlugOf('La Plagne Tarentaise')).toBe('la-plagne')
    expect(citySlugOf('Pinarello')).toBe('zonza')
    expect(citySlugOf('Saint-Florent-sur-Cher')).toBeNull()
    expect(citySlugOf('Saint-Florent-le-Vieil')).toBeNull()
    expect(citySlugOf('Cagnes-sur-Mer près de Nice')).toBe('cagnes-sur-mer')
    // « valence » est Valence en Espagne dans le registre : la ville de la Drôme a son adresse
    expect(citySlugOf('Valence')).toBe('valence-drome')
    expect(citySlugOf('Les 2 Alpes')).toBe('les-deux-alpes')
    expect(citySlugOf('Trouville')).toBe('trouville-sur-mer')
    expect(citySlugOf('Castres-Gironde')).toBeNull()
    expect(citySlugOf('Luchon')).toBe('bagneres-de-luchon')
    // Montreuil-sur-Mer (Pas-de-Calais) n'est pas Montreuil (Seine-Saint-Denis)
    expect(citySlugOf('Montreuil')).toBe('montreuil')
    expect(citySlugOf('93100 Montreuil')).toBe('montreuil')
    expect(citySlugOf('Montreuil-sur-Mer')).toBeNull()
    expect(citySlugOf('Montreuil-sur-Mer', 'Boulogne-sur-Mer')).toBe('boulogne-sur-mer')
    expect(citySlugOf('Région parisienne')).toBeNull()
  })

  it('chemins, noms et référents', () => {
    expect(cityPagePath('photographe', 'lyon')).toBe('/photographe-lcd-lyon')
    expect(cityPagePath('menage', 'saint-malo')).toBe('/menage-lcd-saint-malo')
    expect(cityLabel('saint-malo')).toBe('Saint-Malo')
    expect(cityLabel('la-rochelle')).toBe('La Rochelle')
    expect(cityLabel('lyon')).toBe('Lyon')
    expect(cityLabel('les-sables-d-olonne')).toBe("Les Sables-d'Olonne")
    expect(internalReferrerPath('https://guidhote.fr/photographe-lcd-lyon?x=1')).toBe('/photographe-lcd-lyon')
    expect(internalReferrerPath('https://www.google.fr/')).toBeNull()
    expect(internalReferrerPath(null)).toBeNull()
  })

  it('villes hors de France', () => {
    expect(intlCitySlugOf('Québec')).toBe('quebec')
    expect(intlCitySlugOf('Ville de Québec')).toBe('quebec')
    expect(intlCitySlugOf('Quebec, QC')).toBe('quebec')
    expect(intlCitySlugOf('Lyon')).toBeNull()
    expect(anyCitySlugOf('Lyon')).toBe('lyon')
    expect(anyCitySlugOf('Québec')).toBe('quebec')
    expect(cityLabel('quebec')).toBe('Québec')
  })
})
