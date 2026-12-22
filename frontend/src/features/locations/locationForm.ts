// Celina 3: stanje forme za lokaciju i validacija na klijentu.
// Pravila su ista kao na serveru (backend/app/domain/location_validators.py),
// da korisnik grešku vidi odmah, a server je ipak uvek proveri ponovo.
import type { Location } from '../../shared/api/types'
import { difficultyLabels, label, tagLabels, waterTypeLabels } from '../../shared/format'

// Vrednosti koje idu u API ostaju bez kvačica; za prikaz se koriste nazivi iz shared/format.ts
export const WATER_TYPES = ['reka', 'jezero', 'kanal', 'more', 'sljuncara', 'bara', 'akumulacija']
export const DIFFICULTIES = (['pocetnik', 'srednji', 'napredni'] as const).map((value) => ({
  value,
  label: difficultyLabels[value],
}))
export const TAGS = (Object.keys(tagLabels) as (keyof typeof tagLabels)[]).map((key) => ({
  key,
  label: tagLabels[key],
}))
// Ribe se čuvaju onako kako su upisane (slobodan tekst), pa mogu da imaju kvačice
export const COMMON_FISH = ['som', 'šaran', 'smuđ', 'štuka', 'grgeč', 'deverika', 'amur', 'pastrmka', 'klen', 'mrena']

export type TagKey = keyof typeof tagLabels
export type Difficulty = Location['difficulty']

// Naziv tipa vode za prikaz („Šljunčara”) i nazad u vrednost za API („sljuncara”)
export const waterTypeLabel = (value: string) => label(waterTypeLabels, value)
export function waterTypeValue(text: string): string {
  const typed = text.trim().toLowerCase()
  const known = WATER_TYPES.find((value) => waterTypeLabels[value].toLowerCase() === typed)
  return known ?? typed
}

// Polja forme su tekst (tako ih daje TextField); u brojeve se pretvaraju tek pri slanju.
export interface LocationFormValues {
  name: string
  latitude: string
  longitude: string
  water_type: string
  target_fish: string[]
  season: string
  time_of_day: string
  trip_duration: string
  difficulty: Difficulty | ''
  recommended_anglers: string
  equipment: string
  technique: string
  image_url: string
  tags: Record<TagKey, boolean>
}

export const emptyForm: LocationFormValues = {
  name: '',
  latitude: '',
  longitude: '',
  water_type: '',
  target_fish: [],
  season: '',
  time_of_day: '',
  trip_duration: '',
  difficulty: '',
  recommended_anglers: '',
  equipment: '',
  technique: '',
  image_url: '',
  tags: { night_fishing: false, is_free: false, kid_friendly: false, permit_required: false },
}

export function formFromLocation(location: Location): LocationFormValues {
  return {
    name: location.name,
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    water_type: location.water_type,
    target_fish: location.target_fish,
    season: location.season ?? '',
    time_of_day: location.time_of_day ?? '',
    trip_duration: location.trip_duration ?? '',
    difficulty: location.difficulty,
    recommended_anglers: location.recommended_anglers?.toString() ?? '',
    equipment: location.equipment ?? '',
    technique: location.technique ?? '',
    image_url: location.image_url ?? '',
    tags: { ...location.tags },
  }
}

function toNumber(value: string): number | null {
  if (!value.trim()) return null
  const number = Number(value.trim().replace(',', '.'))
  return Number.isFinite(number) ? number : null
}

export function validateLocation(form: LocationFormValues): Record<string, string> {
  const errors: Record<string, string> = {}
  const required = 'Obavezno polje.'

  if (!form.name.trim()) errors.name = required
  else if (form.name.trim().length > 128) errors.name = 'Najviše 128 karaktera.'

  const coordinates = [
    ['latitude', 90],
    ['longitude', 180],
  ] as const
  for (const [field, limit] of coordinates) {
    const number = toNumber(form[field])
    if (!form[field].trim()) errors[field] = required
    else if (number === null) errors[field] = 'Mora biti broj.'
    else if (number < -limit || number > limit) errors[field] = `Mora biti između −${limit} i ${limit}.`
  }

  if (!form.water_type.trim()) errors.water_type = required
  else if (form.water_type.trim().length > 32) errors.water_type = 'Najviše 32 karaktera.'
  if (form.target_fish.length === 0) errors.target_fish = 'Unesi bar jednu vrstu ribe.'
  if (!form.difficulty) errors.difficulty = required

  if (form.recommended_anglers.trim()) {
    const anglers = toNumber(form.recommended_anglers)
    if (anglers === null || !Number.isInteger(anglers) || anglers < 1 || anglers > 100) {
      errors.recommended_anglers = 'Ceo broj od 1 do 100.'
    }
  }

  const limits = { season: 64, time_of_day: 64, trip_duration: 64, image_url: 512 } as const
  for (const [field, limit] of Object.entries(limits) as [keyof typeof limits, number][]) {
    if (form[field].trim().length > limit) errors[field] = `Najviše ${limit} karaktera.`
  }
  return errors
}

// Telo zahteva za POST /locations i PUT /locations/:id
export function toPayload(form: LocationFormValues) {
  const text = (value: string) => value.trim() || null
  return {
    name: form.name.trim(),
    latitude: toNumber(form.latitude),
    longitude: toNumber(form.longitude),
    water_type: form.water_type.trim().toLowerCase(),
    target_fish: form.target_fish,
    season: text(form.season),
    time_of_day: text(form.time_of_day),
    trip_duration: text(form.trip_duration),
    difficulty: form.difficulty,
    recommended_anglers: toNumber(form.recommended_anglers),
    equipment: text(form.equipment),
    technique: text(form.technique),
    image_url: text(form.image_url),
    tags: form.tags,
  }
}
