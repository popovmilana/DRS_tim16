import { Alert, Box, Button, MenuItem, Stack, TextField, Typography, type TextFieldProps } from '@mui/material'
import { useState, type FormEvent } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import api, { errorMessage, fieldErrors } from '../../shared/api/client'
import PageHeader from '../../shared/components/PageHeader'
import SectionCard from '../../shared/components/SectionCard'
import { genderLabels } from '../../shared/format'
import {
  emptyRegisterForm,
  GENDER_VALUES,
  toRegisterPayload,
  validateRegister,
  type RegisterFormValues,
} from './registerForm'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState<RegisterFormValues>(emptyRegisterForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function setField(name: keyof RegisterFormValues, value: string) {
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError('')

    // 1. provera na ekranu, pre slanja
    const found = validateRegister(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    // 2. slanje serveru; unete vrednosti se ne brišu ako server vrati grešku
    setSubmitting(true)
    try {
      await api.post('/auth/register', toRegisterPayload(form))
      navigate('/login', { state: { registered: true } })
    } catch (error) {
      setErrors(fieldErrors(error))
      setFormError(errorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  // Jedno polje forme: oznaka u polju, poruka o grešci ispod njega
  function field(name: keyof RegisterFormValues, text: string, extra: Partial<TextFieldProps> = {}) {
    return (
      <TextField
        required
        label={text}
        value={form[name]}
        onChange={(event) => setField(name, event.target.value)}
        error={Boolean(errors[name])}
        helperText={errors[name] || ' '}
        {...extra}
      />
    )
  }

  return (
    <Box sx={{ maxWidth: 480, mx: 'auto' }}>
      <PageHeader title="Registracija" subtitle="Napravi nalog za beleženje ulova i ocenjivanje lokacija." />
      <SectionCard>
        <form noValidate onSubmit={(event) => void handleSubmit(event)}>
          <Stack spacing={2}>
            {formError && <Alert severity="error">{formError}</Alert>}

            <Typography variant="h6" component="h2">
              Lični podaci
            </Typography>
            <Box sx={{ display: 'grid', columnGap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
              {field('first_name', 'Ime')}
              {field('last_name', 'Prezime')}
              {field('birth_date', 'Datum rođenja', {
                type: 'date',
                slotProps: { inputLabel: { shrink: true } },
              })}
              {field('gender', 'Pol', {
                select: true,
                children: GENDER_VALUES.map((value) => (
                  <MenuItem key={value} value={value}>
                    {genderLabels[value]}
                  </MenuItem>
                )),
              })}
            </Box>

            <Typography variant="h6" component="h2" sx={{ pt: 1 }}>
              Adresa
            </Typography>
            <Box sx={{ display: 'grid', columnGap: 2, gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr' } }}>
              {field('country', 'Država', { sx: { gridColumn: '1 / -1' } })}
              {field('street', 'Ulica')}
              {field('street_number', 'Broj')}
            </Box>

            <Typography variant="h6" component="h2" sx={{ pt: 1 }}>
              Nalog
            </Typography>
            <Box>
              {field('email', 'Imejl', { type: 'email', autoComplete: 'email' })}
              {field('password', 'Lozinka', { type: 'password', autoComplete: 'new-password' })}
              {field('password_confirm', 'Ponovi lozinku', { type: 'password', autoComplete: 'new-password' })}
            </Box>

            <Button type="submit" variant="contained" size="large" disabled={submitting}>
              {submitting ? 'Registracija…' : 'Registruj se'}
            </Button>
            <Button component={RouterLink} to="/login">
              Već imaš nalog? Prijavi se
            </Button>
          </Stack>
        </form>
      </SectionCard>
    </Box>
  )
}