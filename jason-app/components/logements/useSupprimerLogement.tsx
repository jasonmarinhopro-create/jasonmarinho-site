'use client'

// Supprimer un logement (25/12/2026) : la même question depuis « Mes logements »
// et depuis la fiche. Elle dit ce qui part et ce qui reste, vérifié dans la base :
// contrats, revenus et séjours sont gardés, les calendriers reliés s'arrêtent.
import { useCallback, useState } from 'react'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { deleteLogement } from '@/app/dashboard/logements/actions'

export function useSupprimerLogement() {
  const { confirm, dialog } = useConfirm()
  const [busy, setBusy] = useState(false)
  /** null = annulé, sinon le résultat de la suppression */
  const supprimer = useCallback(async (l: { id: string; nom: string }, retour = false): Promise<{ error?: string } | null> => {
    const ok = await confirm({
      title: `Supprimer « ${l.nom} » ?`,
      message: 'Sa fiche est effacée pour de bon et ses calendriers Airbnb ou Booking ne se mettent plus à jour.\n\nTes contrats, tes séjours et tes revenus sont gardés. S\'il a déjà eu des séjours, son nom reste dans la liste des logements pour les retrouver.',
      confirmLabel: 'Supprimer', danger: true,
    })
    if (!ok) return null
    setBusy(true)
    try { return await deleteLogement(l.id, retour) }
    catch (e) {
      // La redirection vers « Mes logements » arrive ici comme une erreur
      if (String((e as { digest?: string })?.digest ?? '').startsWith('NEXT_REDIRECT')) return {}
      return { error: 'La suppression n\'a pas marché. Réessaie.' }
    }
    finally { setBusy(false) }
  }, [confirm])
  return { supprimer, busy, dialog }
}
