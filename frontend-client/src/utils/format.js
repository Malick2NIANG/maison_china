/** 25000 -> "25 000 F CFA". */
export const formatFcfa = (montant) => `${new Intl.NumberFormat('fr-FR').format(montant)} F CFA`

/** Teinte douce et stable par identifiant (vignettes sans photo). */
const TEINTES = ['#FFE8F3', '#FFF1E0', '#E8F4FF', '#EAF7EE', '#F3EDFF', '#FFF7D6']
export const teinte = (id) => TEINTES[Math.abs(Number(id) || 0) % TEINTES.length]

export const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`
