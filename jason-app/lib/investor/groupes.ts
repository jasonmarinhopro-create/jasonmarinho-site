// Où ranger les villes du comparatif « Le même logement ailleurs »
export type GroupeVille = 'grandes' | 'mer' | 'autres'
const GRANDES = ['75056', '69123', '13055', '33063', '06088', '31555', '44109', '34172', '59350', '35238', '67482']
const MER = ['14220', '14333', '14715', '64024', '64122', '64125', '64189', '64483', '17300', '06029', '35288', '83119', '06004', '06088', '13055']
export const dansGroupe = (insee: string, g: GroupeVille) => g === 'grandes' ? GRANDES.includes(insee) : g === 'mer' ? MER.includes(insee) : !GRANDES.includes(insee) && !MER.includes(insee)
