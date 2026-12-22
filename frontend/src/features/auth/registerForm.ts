// Celina 1: stanje forme za registraciju i provera na klijentu.
// Pravila su ista kao na serveru (backend/app/application/auth/service.py, validate_registration),
// da korisnik grešku vidi odmah, a server je ipak uvek proveri ponovo.

// Vrednosti idu serveru bez kvačica; za prikaz se prevode preko genderLabels (shared/format.ts)
export const GENDER_VALUES = ['muski', 'zenski', 'drugo'] as const

// Polja forme su tekst (tako ih daje TextField)
export interface RegisterFormValues {
  first_name: string
  last_name: string
  email: string
  password: string
  password_confirm: string
  birth_date: string
  gender: string
  country: string
  street: string
  street_number: string
}

export const emptyRegisterForm: RegisterFormValues = {
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  password_confirm: '',
  birth_date: '',
  gender: '',
  country: '',
  street: '',
  street_number: '',
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const MIN_PASSWORD_LENGTH = 8

// Najveća dužina teksta, ista kao u tabeli users u bazi
const MAX_LENGTHS = {
  first_name: 64,
  last_name: 64,
  email: 255,
  country: 64,
  street: 128,
  street_number: 16,
} as const

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

export function validateRegister(form: RegisterFormValues): Record<string, string> {
  const errors: Record<string, string> = {}
  const required = 'Obavezno polje.'

  for (const [field, max] of Object.entries(MAX_LENGTHS) as [keyof typeof MAX_LENGTHS, number][]) {
    const value = form[field].trim()
    if (!value) errors[field] = required
    else if (value.length > max) errors[field] = `Najviše ${max} karaktera.`
  }

  if (!errors.email && !EMAIL_RE.test(form.email.trim())) errors.email = 'Neispravan imejl.'

  if (!form.password) errors.password = required
  else if (form.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Lozinka mora imati bar ${MIN_PASSWORD_LENGTH} karaktera.`
  }

  if (!form.password_confirm) errors.password_confirm = required
  else if (form.password_confirm !== form.password) errors.password_confirm = 'Lozinke se ne poklapaju.'

  if (!form.birth_date) errors.birth_date = required
  else if (form.birth_date < '1900-01-01' || form.birth_date >= todayIso()) {
    errors.birth_date = 'Neispravan datum rođenja.'
  }

  if (!(GENDER_VALUES as readonly string[]).includes(form.gender)) errors.gender = 'Izaberi pol.'

  return errors
}

// Telo zahteva za POST /auth/register (potvrda lozinke se ne šalje serveru)
export function toRegisterPayload(form: RegisterFormValues) {
  return {
    first_name: form.first_name.trim(),
    last_name: form.last_name.trim(),
    email: form.email.trim().toLowerCase(),
    password: form.password,
    birth_date: form.birth_date,
    gender: form.gender,
    country: form.country.trim(),
    street: form.street.trim(),
    street_number: form.street_number.trim(),
  }
}