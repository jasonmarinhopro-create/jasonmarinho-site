// CORS des routes de la demande inversée, appelées depuis guidhote.fr
const ALLOWED = new Set(['https://guidhote.fr', 'https://guidhote.fr', 'https://app.guidhote.fr', 'http://localhost:3000', 'http://localhost:5500', 'http://localhost:8765'])

export function cors(origin: string | null, methods = 'POST, OPTIONS') {
  return {
    'Access-Control-Allow-Origin': origin && ALLOWED.has(origin) ? origin : 'https://guidhote.fr',
    'Access-Control-Allow-Methods': methods,
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  }
}
