/** 25000 -> "25 000 F CFA" (espace fine insecable, format senegalais courant). */
export function formatFcfa(montant) {
  return `${new Intl.NumberFormat('fr-FR').format(montant)} F CFA`
}
