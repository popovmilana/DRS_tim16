// Celina 1: stanje forme za ulov i provera na klijentu.
// Pravila su ista kao na serveru (backend/app/domain/catch_validators.py).

export interface Catch {
  id: number
  user_id: number
  location_id: number
  location_name: string
  species: string
  weight_kg: number
  length_cm: number
  caught_on: string
  image_url: string | null
  user: { id: number; first_name: string; last_name: string }
}

export interface CatchFormValues {
  location_id: string
  species: string
  weight_kg: string
  length_cm: string
  caught_on: string
  image_url: string | null
}

export const emptyCatchForm: CatchFormValues = {
  location_id: '',
  species: '',
  weight_kg: '',
  length_cm: '',
  caught_on: '',
  image_url: null,
}

// Postojeći ulov -> popunjena forma za izmenu
export function toCatchForm(item: Catch): CatchFormValues {
  return {
    location_id: String(item.location_id),
    species: item.species,
    weight_kg: String(item.weight_kg).replace('.', ','),
    length_cm: String(item.length_cm).replace('.', ','),
    caught_on: item.caught_on,
    image_url: item.image_url,
  }
}

// „8,5” i „8.5” su isti broj
function toNumber(value: string): number {
  return Number(value.trim().replace(',', '.'))
}

// Današnji datum po lokalnom vremenu, u obliku GGGG-MM-DD
export function todayIso(): string {
  return new Date().toLocaleDateString('sv-SE')
}

export function validateCatch(form: CatchFormValues): Record<string, string> {
  const errors: Record<string, string> = {}
  const required = 'Obavezno polje.'
  const weight = toNumber(form.weight_kg)
  const length = toNumber(form.length_cm)

  if (!form.location_id) errors.location_id = required

  if (!form.species.trim()) errors.species = required
  else if (form.species.trim().length > 64) errors.species = 'Najviše 64 karaktera.'

  if (!form.weight_kg.trim()) errors.weight_kg = required
  else if (!(weight >= 0.001 && weight <= 500)) errors.weight_kg = 'Težina mora biti od 0,001 do 500 kg.'

  if (!form.length_cm.trim()) errors.length_cm = required
  else if (!(length >= 0.1 && length <= 500)) errors.length_cm = 'Dužina mora biti od 0,1 do 500 cm.'

  if (!form.caught_on) errors.caught_on = required
  else if (form.caught_on < '1900-01-01' || form.caught_on > todayIso()) errors.caught_on = 'Neispravan datum.'

  return errors
}

// Telo zahteva za POST i PUT /catches
export function toCatchPayload(form: CatchFormValues) {
  return {
    location_id: Number(form.location_id),
    species: form.species.trim(),
    weight_kg: toNumber(form.weight_kg),
    length_cm: toNumber(form.length_cm),
    caught_on: form.caught_on,
    image_url: form.image_url,
  }
}