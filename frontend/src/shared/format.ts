// Prikaz vrednosti iz API-ja (vodič, odeljak 9). Vrednosti u API-ju ostaju bez kvačica,
// a ovde se prevode samo za prikaz. Ako vrednost nije na spisku, prikazuje se kakva jeste.

export const difficultyLabels: Record<string, string> = {
  pocetnik: 'Početnik',
  srednji: 'Srednji',
  napredni: 'Napredni',
}

export const waterTypeLabels: Record<string, string> = {
  reka: 'Reka',
  jezero: 'Jezero',
  kanal: 'Kanal',
  more: 'More',
  sljuncara: 'Šljunčara',
  bara: 'Bara',
  akumulacija: 'Akumulacija',
}

export const tagLabels = {
  night_fishing: 'Noćni ribolov',
  is_free: 'Besplatno',
  kid_friendly: 'Za decu',
  permit_required: 'Potrebna dozvola',
} as const

export const requestStatusLabels: Record<string, string> = {
  na_cekanju: 'Na čekanju',
  odobren: 'Odobren',
  odbijen: 'Odbijen',
}

export const roleLabels: Record<string, string> = {
  ribolovac: 'Ribolovac',
  autor: 'Autor',
  admin: 'Administrator',
}

export const genderLabels: Record<string, string> = {
  muski: 'Muški',
  zenski: 'Ženski',
  drugo: 'Drugo',
}

export function label(map: Record<string, string>, value: string | null | undefined): string {
  if (!value) return ''
  return map[value] ?? value.charAt(0).toUpperCase() + value.slice(1)
}

// 4,7 · 12,4 — decimalni zarez, zadat broj decimala
export function formatNumber(value: number, decimals = 1): string {
  return value.toLocaleString('sr-Latn-RS', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

// Backend šalje vreme u UTC bez oznake zone, pa se dodaje 'Z'
function toDate(value: string): Date {
  const hasTime = value.includes('T')
  const hasZone = /([zZ]|[+-]\d\d:?\d\d)$/.test(value)
  return new Date(hasTime && !hasZone ? `${value}Z` : value)
}

const pad = (n: number) => String(n).padStart(2, '0')

// 18. 12. 2026.
export function formatDate(value: string | null | undefined): string {
  if (!value) return ''
  const date = value.includes('T') ? toDate(value) : new Date(`${value}T00:00:00`)
  return `${date.getDate()}. ${date.getMonth() + 1}. ${date.getFullYear()}.`
}

// 18. 12. 2026. u 14:30
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return ''
  const date = toDate(value)
  return `${formatDate(value)} u ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function initials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
}