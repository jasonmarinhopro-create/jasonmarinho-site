'use server'
// Remplace les actions du pro dans la vue admin : rien n'est écrit.
export async function lectureSeule(): Promise<{ error: string }> {
  return { error: 'Vue admin : lecture seule.' }
}
