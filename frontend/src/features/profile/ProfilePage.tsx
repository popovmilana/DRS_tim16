// Celina 4: Moj profil (vodič, odeljak 8). Levo slika, desno podaci u istim grupama kao
// registracija, a promena lozinke je u zasebnoj kartici.
import { Alert, Box, Button, MenuItem, Snackbar, Stack, TextField, Typography } from '@mui/material'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import api, { errorMessage, fieldErrors } from '../../shared/api/client'
import type { UserProfile } from '../../shared/api/types'
import ImageUpload from '../../shared/components/ImageUpload'
import PageHeader from '../../shared/components/PageHeader'
import PageState from '../../shared/components/PageState'
import SectionCard from '../../shared/components/SectionCard'
import { formatDate, genderLabels, label, roleLabels } from '../../shared/format'
import {
  emptyPasswordForm,
  formFromProfile,
  toPayload,
  validatePassword,
  validateProfile,
  type PasswordFormValues,
  type ProfileFormValues,
} from './profileForm'
import AuthorRequestCard from '../users/AuthorRequestCard'

const twoColumns = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }
const streetRow = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '3fr 1fr' } }
const actions = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: 1,
  flexDirection: { xs: 'column-reverse', sm: 'row' },
  '& .MuiButton-root': { width: { xs: '100%', sm: 'auto' } },
  pt: 1,
} as const

function GroupTitle({ children }: { children: string }) {
  return (
    <Typography variant="subtitle2" color="text.secondary" sx={{ fontWeight: 600 }}>
      {children}
    </Typography>
  )
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [success, setSuccess] = useState('')

  const [form, setForm] = useState<ProfileFormValues | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [passwords, setPasswords] = useState<PasswordFormValues>(emptyPasswordForm)
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({})
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [changingPassword, setChangingPassword] = useState(false)

  const [imageError, setImageError] = useState<string | undefined>()

  const fetchProfile = useCallback(() => {
    return api
      .get<UserProfile>('/profile')
      .then(({ data }) => {
        setProfile(data)
        setForm(formFromProfile(data))
      })
      .catch((err) => setLoadError(errorMessage(err)))
  }, [])

  useEffect(() => {
    void fetchProfile()
  }, [fetchProfile])

  function retry() {
    setLoadError(null)
    void fetchProfile()
  }

  if (loadError || !profile || !form) {
    return (
      <>
        <PageHeader title="Moj profil" />
        <PageState loading={!loadError} error={loadError} onRetry={retry} variant="rows" />
      </>
    )
  }

  function setField<K extends keyof ProfileFormValues>(field: K, value: ProfileFormValues[K]) {
    setForm((current) => current && { ...current, [field]: value })
    setErrors((current) => ({ ...current, [field]: '' }))
  }

  function setPasswordField(field: keyof PasswordFormValues, value: string) {
    setPasswords((current) => ({ ...current, [field]: value }))
    setPasswordErrors((current) => ({ ...current, [field]: '' }))
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault()
    if (!form) return
    const clientErrors = validateProfile(form)
    setErrors(clientErrors)
    if (Object.keys(clientErrors).length > 0) return

    setSaving(true)
    setFormError(null)
    try {
      const { data } = await api.patch<UserProfile>('/profile', toPayload(form))
      setProfile(data)
      setForm(formFromProfile(data))
      setSuccess('Profil je sačuvan.')
    } catch (err) {
      setFormError(errorMessage(err))
      setErrors(fieldErrors(err))
    } finally {
      setSaving(false)
    }
  }

  async function saveImage(url: string | null) {
    setImageError(undefined)
    try {
      const { data } = await api.patch<UserProfile>('/profile', { profile_image_url: url })
      setProfile(data)
      setSuccess(url ? 'Profilna slika je sačuvana.' : 'Profilna slika je uklonjena.')
    } catch (err) {
      setImageError(fieldErrors(err).profile_image_url ?? errorMessage(err))
    }
  }

  async function changePassword(event: FormEvent) {
    event.preventDefault()
    const clientErrors = validatePassword(passwords)
    setPasswordErrors(clientErrors)
    if (Object.keys(clientErrors).length > 0) return

    setChangingPassword(true)
    setPasswordError(null)
    try {
      await api.put('/profile/password', {
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      })
      setPasswords(emptyPasswordForm)
      setSuccess('Lozinka je promenjena.')
    } catch (err) {
      setPasswordError(errorMessage(err))
      setPasswordErrors(fieldErrors(err))
    } finally {
      setChangingPassword(false)
    }
  }

  const field = (name: keyof ProfileFormValues, fieldLabel: string) => ({
    label: `${fieldLabel} *`,
    value: form[name],
    onChange: (event: { target: { value: string } }) => setField(name, event.target.value as never),
    error: Boolean(errors[name]),
    helperText: errors[name] || undefined,
    disabled: saving,
  })

  const passwordField = (name: keyof PasswordFormValues, fieldLabel: string, autoComplete: string) => ({
    label: `${fieldLabel} *`,
    type: 'password',
    autoComplete,
    value: passwords[name],
    onChange: (event: { target: { value: string } }) => setPasswordField(name, event.target.value),
    error: Boolean(passwordErrors[name]),
    helperText: passwordErrors[name] || undefined,
    disabled: changingPassword,
  })

  return (
    <>
      <PageHeader
        title="Moj profil"
        subtitle={[label(roleLabels, profile.role), profile.joined_at && `Član od ${formatDate(profile.joined_at)}`]
          .filter(Boolean)
          .join(' · ')}
      />

      <Box
        sx={{
          display: 'grid',
          gap: { xs: 2, sm: 3 },
          gridTemplateColumns: { xs: '1fr', md: '1fr 2fr' },
          alignItems: 'start',
        }}
      >
        <SectionCard title="Profilna slika">
          <ImageUpload
            label="Slika"
            value={profile.profile_image_url}
            onChange={(url) => void saveImage(url)}
            error={imageError}
          />
        </SectionCard>

        <Stack spacing={{ xs: 2, sm: 3 }} sx={{ minWidth: 0 }}>
          {(profile.role === 'ribolovac' || profile.role === 'autor') && (
            <AuthorRequestCard />
          )}
          <SectionCard title="Podaci">
            <Box component="form" noValidate onSubmit={saveProfile}>
              <Stack spacing={2}>
                {formError && <Alert severity="error">{formError}</Alert>}

                <GroupTitle>Lični podaci</GroupTitle>
                <Box sx={twoColumns}>
                  <TextField {...field('first_name', 'Ime')} autoComplete="given-name" />
                  <TextField {...field('last_name', 'Prezime')} autoComplete="family-name" />
                </Box>
                <Box sx={twoColumns}>
                  <TextField
                    {...field('birth_date', 'Datum rođenja')}
                    type="date"
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                  <TextField {...field('gender', 'Pol')} select>
                    {Object.entries(genderLabels).map(([value, text]) => (
                      <MenuItem key={value} value={value}>
                        {text}
                      </MenuItem>
                    ))}
                  </TextField>
                </Box>

                <GroupTitle>Adresa</GroupTitle>
                <TextField {...field('country', 'Država')} autoComplete="country-name" />
                <Box sx={streetRow}>
                  <TextField {...field('street', 'Ulica')} autoComplete="address-line1" />
                  <TextField {...field('street_number', 'Broj')} />
                </Box>

                <GroupTitle>Nalog</GroupTitle>
                <TextField {...field('email', 'Imejl')} type="email" autoComplete="email" />

                <Box sx={actions}>
                  <Button
                    disabled={saving}
                    onClick={() => {
                      setForm(formFromProfile(profile))
                      setErrors({})
                      setFormError(null)
                    }}
                  >
                    Odustani
                  </Button>
                  <Button type="submit" variant="contained" disabled={saving}>
                    {saving ? 'Čuvanje…' : 'Sačuvaj izmene'}
                  </Button>
                </Box>
              </Stack>
            </Box>
          </SectionCard>

          <SectionCard title="Promena lozinke">
            <Box component="form" noValidate onSubmit={changePassword}>
              <Stack spacing={2}>
                {passwordError && <Alert severity="error">{passwordError}</Alert>}
                <TextField {...passwordField('current_password', 'Trenutna lozinka', 'current-password')} />
                <Box sx={twoColumns}>
                  <TextField {...passwordField('new_password', 'Nova lozinka', 'new-password')} />
                  <TextField {...passwordField('confirm_password', 'Ponovi novu lozinku', 'new-password')} />
                </Box>
                <Box sx={actions}>
                  <Button type="submit" variant="outlined" disabled={changingPassword}>
                    {changingPassword ? 'Čuvanje…' : 'Promeni lozinku'}
                  </Button>
                </Box>
              </Stack>
            </Box>
          </SectionCard>
        </Stack>
      </Box>

      <Snackbar
        open={Boolean(success)}
        autoHideDuration={4000}
        onClose={() => setSuccess('')}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setSuccess('')} sx={{ width: '100%' }}>
          {success}
        </Alert>
      </Snackbar>
    </>
  )
}