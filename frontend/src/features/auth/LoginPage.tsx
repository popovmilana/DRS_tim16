import { Alert, Box, Button, Snackbar, Stack, TextField } from '@mui/material'
import { isAxiosError } from 'axios'
import { useState, type FormEvent } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom'
import api, { errorMessage, fieldErrors } from '../../shared/api/client'
import { useAuth } from '../../shared/auth/useAuth'
import PageHeader from '../../shared/components/PageHeader'
import SectionCard from '../../shared/components/SectionCard'

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { saveToken } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [blocked, setBlocked] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  // Ekran registracije nas ovde šalje sa state.registered = true
  const [registeredNotice, setRegisteredNotice] = useState(
    Boolean((location.state as { registered?: boolean } | null)?.registered),
  )

  // Ista pravila kao na serveru (backend/app/application/auth/service.py, login)
  function validate(): Record<string, string> {
    const found: Record<string, string> = {}
    if (!email.trim()) found.email = 'Obavezno polje.'
    else if (!EMAIL_RE.test(email.trim())) found.email = 'Neispravan imejl.'
    if (!password) found.password = 'Obavezno polje.'
    return found
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError('')
    setBlocked(false)

    // 1. provera na ekranu, pre slanja
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) return

    // 2. slanje serveru
    setSubmitting(true)
    try {
      const response = await api.post<{ token: string }>('/auth/login', {
        email: email.trim().toLowerCase(),
        password,
      })
      saveToken(response.data.token)
      navigate('/locations', { replace: true })
    } catch (error) {
      setErrors(fieldErrors(error))
      setBlocked(isAxiosError(error) && error.response?.status === 429)
      setFormError(errorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Box sx={{ maxWidth: 480, mx: 'auto' }}>
      <PageHeader title="Prijava" subtitle="Prijavi se imejlom i lozinkom." />
      <SectionCard>
        <form noValidate onSubmit={(event) => void handleSubmit(event)}>
          <Stack spacing={2}>
            {formError && <Alert severity={blocked ? 'warning' : 'error'}>{formError}</Alert>}

            <TextField
              required
              label="Imejl"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                setErrors((current) => ({ ...current, email: '' }))
              }}
              error={Boolean(errors.email)}
              helperText={errors.email || ' '}
            />
            <TextField
              required
              label="Lozinka"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                setErrors((current) => ({ ...current, password: '' }))
              }}
              error={Boolean(errors.password)}
              helperText={errors.password || ' '}
            />

            <Button type="submit" variant="contained" size="large" disabled={submitting}>
              {submitting ? 'Prijava…' : 'Prijavi se'}
            </Button>
            <Button component={RouterLink} to="/register">
              Nemaš nalog? Registruj se
            </Button>
          </Stack>
        </form>
      </SectionCard>

      <Snackbar
        open={registeredNotice}
        autoHideDuration={4000}
        onClose={() => setRegisteredNotice(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" onClose={() => setRegisteredNotice(false)}>
          Nalog je napravljen. Prijavi se.
        </Alert>
      </Snackbar>
    </Box>
  )
}