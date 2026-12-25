import { describe, it, expect } from 'vitest'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { crc32, zipper } from './zip'

const enc = (s: string) => new TextEncoder().encode(s)
describe('dossier .zip', () => {
  it('somme de contrôle connue', () => expect(crc32(enc('123456789'))).toBe(0xcbf43926))
  it('se relit avec un vrai lecteur, accents compris', async () => {
    const parts: Uint8Array[] = []
    for await (const p of zipper([{ nom: 'Résumé.txt', data: enc('bonjour') }, { nom: 'factures/a.txt', data: enc('é'.repeat(5000)) }])) parts.push(p)
    const f = join(mkdtempSync(join(tmpdir(), 'zip-')), 'd.zip')
    writeFileSync(f, Buffer.concat(parts))
    let out: string
    try { out = execFileSync('python3', ['-I', '-c', 'import sys,zipfile\nz=zipfile.ZipFile(sys.argv[1])\nassert z.testzip() is None\nprint([(i.filename,i.file_size) for i in z.infolist()])', f], { encoding: 'utf8' }) }
    catch (e) { if ((e as { code?: string }).code === 'ENOENT') return; throw e }
    expect(out.trim()).toBe("[('Résumé.txt', 7), ('factures/a.txt', 10000)]")
  })
})
