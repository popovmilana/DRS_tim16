// Celina 3: jedna forma za novu lokaciju (/locations/new) i izmenu (/locations/:id/edit).
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  FormGroup,
  FormHelperText,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api, { errorMessage, fieldErrors } from '../../shared/api/client'
import type { LocationDetails } from '../../shared/api/types'
import { useAuth } from '../../shared/auth/useAuth'
import {
  DIFFICULTIES,
  emptyForm,
  formFromLocation,
  TAGS,
  toPayload,
  validateLocation,
  WATER_TYPES,
  type LocationFormValues,
} from './locationForm'

const COMMON_FISH = ['som', 'saran', 'smudj', 'stuka', 'grgec', 'deverika', 'amur', 'pastrmka', 'klen', 'mrena']
const twoColumns = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }

export default function LocationFormPage() {
  const { id } = useParams()
  const isEdit = id !== undefined
  const navigate = useNavigate()
  const { user } = useAuth()

  const [form, setForm] = useState<LocationFormValues>(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Izmena: popuni formu postojecom lokacijom
  useEffect(() => {
    if (!isEdit) return
    api
      .get<LocationDetails>(`/locations/${id}`)
      .then(({ data }) => {
        if (data.author_id !== user?.id) setError('Samo autor lokacije moze da je izmeni.')
        else setForm(formFromLocation(data))
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false))
  }, [id, isEdit, user?.id])

  function set<K extends keyof LocationFormValues>(field: K, value: LocationFormValues[K]) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const clientErrors = validateLocation(form)
    setErrors(clientErrors)
    if (Object.keys(clientErrors).length > 0) return

    setSaving(true)
    setError(null)
    try {
      const payload = toPayload(form)
      const { data } = isEdit
        ? await api.put<LocationDetails>(`/locations/${id}`, payload)
        : await api.post<LocationDetails>('/locations', payload)
      navigate(`/locations/${data.id}`)
    } catch (err) {
      setError(errorMessage(err))
      setErrors(fieldErrors(err)) // greske po poljima koje je vratio server
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <CircularProgress />
  if (isEdit && error && form === emptyForm) return <Alert severity="error">{error}</Alert>

  // Zajednicka podesavanja za svako tekstualno polje
  const field = (name: keyof LocationFormValues, label: string) => ({
    label,
    value: form[name] as string,
    onChange: (event: { target: { value: string } }) => set(name, event.target.value as never),
    error: Boolean(errors[name]),
    helperText: errors[name] || ' ',
    fullWidth: true,
  })

  return (
    <Box component="form" noValidate onSubmit={handleSubmit} sx={{ maxWidth: 800 }}>
      <Typography variant="h4" gutterBottom>{isEdit ? 'Izmena lokacije' : 'Nova lokacija'}</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Stack spacing={1}>
        <TextField {...field('name', 'Naziv lokacije *')} placeholder="npr. Dunav kod Banatske Palanke" />

        <Box sx={twoColumns}>
          <TextField {...field('latitude', 'Geografska sirina (latitude) *')} placeholder="-90 do 90" inputMode="decimal" />
          <TextField {...field('longitude', 'Geografska duzina (longitude) *')} placeholder="-180 do 180" inputMode="decimal" />
        </Box>

        <Box sx={twoColumns}>
          <Autocomplete
            freeSolo
            options={WATER_TYPES}
            value={form.water_type}
            onInputChange={(_, value) => set('water_type', value)}
            renderInput={(params) => (
              <TextField {...params} label="Tip vode *" error={Boolean(errors.water_type)} helperText={errors.water_type || ' '} />
            )}
          />
          <TextField {...field('difficulty', 'Tezina ribolova *')} select>
            {DIFFICULTIES.map((item) => <MenuItem key={item.value} value={item.value}>{item.label}</MenuItem>)}
          </TextField>
        </Box>

        <Autocomplete
          multiple
          freeSolo
          options={COMMON_FISH}
          value={form.target_fish}
          onChange={(_, value) => set('target_fish', [...new Set(value.map((fish) => fish.trim().toLowerCase()).filter(Boolean))])}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Ciljna riba *"
              placeholder="izaberi ili upisi pa Enter"
              error={Boolean(errors.target_fish)}
              helperText={errors.target_fish || ' '}
            />
          )}
        />

        <Box sx={twoColumns}>
          <TextField {...field('season', 'Preporucena sezona')} placeholder="npr. prolece i jesen" />
          <TextField {...field('time_of_day', 'Preporuceno doba dana')} placeholder="npr. rano jutro" />
          <TextField {...field('trip_duration', 'Preporuceno trajanje izleta')} placeholder="npr. ceo dan" />
          <TextField {...field('recommended_anglers', 'Preporuceni broj ribolovaca')} type="number" />
        </Box>

        <TextField {...field('equipment', 'Oprema i mamci')} multiline minRows={2} />
        <TextField {...field('technique', 'Koraci / tehnika ribolova')} multiline minRows={3} />
        {/* Kad Celina 4 zavrsi zajednicki upload, ovde ide komponenta za izbor slike */}
        <TextField {...field('image_url', 'Slika lokacije (URL)')} placeholder="https://..." />

        <div>
          <Typography variant="subtitle2">Dodatne oznake</Typography>
          <FormGroup row>
            {TAGS.map((tag) => (
              <FormControlLabel
                key={tag.key}
                label={tag.label}
                control={
                  <Checkbox
                    checked={form.tags[tag.key]}
                    onChange={(event) => set('tags', { ...form.tags, [tag.key]: event.target.checked })}
                  />
                }
              />
            ))}
          </FormGroup>
          <FormHelperText>* obavezna polja</FormHelperText>
        </div>

        <Stack direction="row" spacing={2} sx={{ pt: 2 }}>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Cuvam...' : isEdit ? 'Sacuvaj izmene' : 'Objavi lokaciju'}
          </Button>
          <Button onClick={() => navigate(-1)} disabled={saving}>Odustani</Button>
        </Stack>
      </Stack>
    </Box>
  )
}
