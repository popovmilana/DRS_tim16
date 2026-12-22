// Celina 4: stanje forme profila i provera na klijentu.
// Pravila su ista kao na serveru (backend/app/domain/profile_validators.py).
import type { Gender, UserProfile } from '../../shared/api/types'

export interface ProfileFormValues {
  first_name: string
  last_name: string
  birth_date: string
  gender: Gender | ''
  country: string
  street: string
  street_number: string
  email: string
}

export interface PasswordFormValues {
  current_password: string
  new_password: string
  confirm_password: string
}

export const emptyPasswordForm: PasswordFormValues = { current_password: '', new_password: '', confirm_password: '' }

const LIMITS: Record<keyof Omit<ProfileFormValues, 'birth_date' | 'gender'>, number> = {
  first_name: 64,
  last_name: 64,
  email: 255,
  country: 64,
  street: 128,
  street_number: 16,
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export function formFromProfile(profile: UserProfile): ProfileFormValues {
  return {
    first_name: profile.first_name,
    last_name: profile.last_name,
    birth_date: profile.birth_date,
    gender: profile.gender,
    country: profile.country,
    street: profile.street,
    street_number: profile.street_number,
    email: profile.email,
  }
}

export function validateProfile(form: ProfileFormValues): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const [field, limit] of Object.entries(LIMITS) as [keyof typeof LIMITS, number][]) {
    const value = form[field].trim()
    if (!value) errors[field] = 'Obavezno polje.'
    else if (value.length > limit) errors[field] = `Najviše ${limit} znakova.`
  }
  if (!errors.email && !EMAIL_RE.test(form.email.trim())) errors.email = 'Neispravan imejl.'

  if (!form.birth_date) errors.birth_date = 'Obavezno polje.'
  else {
    const birth = new Date(`${form.birth_date}T00:00:00`)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (Number.isNaN(birth.getTime()) || birth.getFullYear() < 1900 || birth >= today) {
      errors.birth_date = 'Neispravan datum rođenja.'
    }
  }
  if (!form.gender) errors.gender = 'Obavezno polje.'
  return errors
}

export function validatePassword(form: PasswordFormValues): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!form.current_password) errors.current_password = 'Obavezno polje.'
  if (!form.new_password) errors.new_password = 'Obavezno polje.'
  else if (form.new_password.length < 8) errors.new_password = 'Lozinka mora imati bar 8 znakova.'
  else if (form.new_password === form.current_password) errors.new_password = 'Nova lozinka mora biti drugačija od trenutne.'
  if (!form.confirm_password) errors.confirm_password = 'Obavezno polje.'
  else if (form.confirm_password !== form.new_password) errors.confirm_password = 'Lozinke se ne poklapaju.'
  return errors
}

export function toPayload(form: ProfileFormValues) {
  return {
    first_name: form.first_name.trim(),
    last_name: form.last_name.trim(),
    birth_date: form.birth_date,
    gender: form.gender,
    country: form.country.trim(),
    street: form.street.trim(),
    street_number: form.street_number.trim(),
    email: form.email.trim().toLowerCase(),
  }
}