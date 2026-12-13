// Une ligne KEY="valeur" lisible par docker compose (env_file), quelle que soit
// la valeur : guillemets, $, barres obliques inverses et retours à la ligne.
export const ligneEnv = (k, v) =>
  `${k}="${String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\$/g, '$$$$').replace(/\r?\n/g, '\\n')}"`

// En ligne de commande : écrit les variables nommées présentes et non vides.
//   node env-ligne.mjs NOM1 NOM2 ... > fichier
if (import.meta.url === `file://${process.argv[1]}`) {
  const noms = process.argv.slice(2)
  const lignes = noms.filter(n => process.env[n]).map(n => ligneEnv(n, process.env[n]))
  process.stdout.write(lignes.join('\n') + '\n')
  console.error(`Variables écrites : ${lignes.length} sur ${noms.length}.`)
}
