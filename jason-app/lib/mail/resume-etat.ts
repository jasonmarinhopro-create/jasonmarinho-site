// Dernier résumé connu, en mémoire du serveur. À part de resume.ts : le cadre du
// dashboard le lit à chaque page, sans charger les outils de messagerie.
import 'server-only'
import type { ResumeMails } from './resume-pure'

// globalThis : chaque route a sa propre copie des modules
const G = globalThis as typeof globalThis & { __mailsResume?: ResumeMails }
export const resumeConnu = (): ResumeMails | null => G.__mailsResume ?? null
export const poserResume = (r: ResumeMails) => { G.__mailsResume = r }
