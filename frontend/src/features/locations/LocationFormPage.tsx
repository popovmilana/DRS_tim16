// Celina 3: jedna forma za novu lokaciju (/locations/new) i izmenu (/locations/:id/edit).
// Raspored po vodiču (odeljak 8): četiri kartice – osnovno, položaj, preporuke, slika i oznake.
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  FormGroup,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api, { errorMessage, fieldErrors } from '../../shared/api/client'
import type { LocationDetails } from '../../shared/api/types'
import { useAuth } from '../../shared/auth/useAuth'
import ImageUpload from '../../shared/components/ImageUpload'
import PageHeader from '../../shared/components/PageHeader'
import PageState from '../../shared/components/PageState'
import SectionCard from '../../shared/components/SectionCard'
import {
  COMMON_FISH,
  DIFFICULTIES,
  emptyForm,
  formFromLocation,
  TAGS,
  toPayload,
  validateLocation,
  WATER_TYPES,
  waterTypeLabel,
  waterTypeValue,
  type LocationFormValues,
} from './locationForm'

const twoColumns = { display: 'grid', columnGap: 2, rowGap: 1.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }
// Razmak između redova polja, da oznaka polja ne pređe preko pomoćnog teksta iznad
const fields = { spacing: 1.5 } as const
const actions = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: 1,
  flexDirection: { xs: 'column-reverse', sm: 'row' },
  '& .MuiButton-root': { width: { xs: '100%', sm: 'auto' } },
} as const

export default function LocationFormPage() {
  const { id } = useParams()
  const isEdit = id !== undefined
  const navigate = useNavigate()
  const { user } = useAuth()

  const [form, setForm] = useState<LocationFormValues>(emptyForm)
  // Tekst u polju za tip vode („Šljunčara”); u formu ide vrednost za API („sljuncara”)
  const [waterInput, setWaterInput] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(isEdit)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Izmena: popuni formu postojećom lokacijom
  useEffect(() => {
    if (!isEdit) return
    api
      .get<LocationDetails>(`/locations/${id}`)
      .then(({ data }) => {
        if (data.author_id !== user?.id) {
          setLoadError('Samo autor lokacije može da je izmeni.')
          return
        }
        setForm(formFromLocation(data))
        setWaterInput(waterTypeLabel(data.water_type))
      })
      .catch((err) => setLoadError(errorMessage(err)))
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
    if (Object.keys(clientErrors).length > 0) {
      setError('Proveri označena polja.')
      return
    }

    setSaving(true)
    setError(null)
    try {
      const payload = toPayload(form)
      const { data } = isEdit
        ? await api.put<LocationDetails>(`/locations/${id}`, payload)
        : await api.post<LocationDetails>('/locations', payload)
      navigate(`/locations/${data.id}`, { state: { message: 'Lokacija je sačuvana.' } })
    } catch (err) {
      setError(errorMessage(err))
      setErrors(fieldErrors(err)) // greške po poljima koje je vratio server
    } finally {
      setSaving(false)
    }
  }

  const title = isEdit ? 'Izmena lokacije' : 'Nova lokacija'

  if (loading || loadError) {
    return (
      <Box sx={{ maxWidth: 760 }}>
        <PageHeader title={title} />
        <PageState loading={loading} error={loadError} variant="rows" />
      </Box>
    )
  }

  // Zajednička podešavanja za svako tekstualno polje
  const field = (name: keyof LocationFormValues, label: string, hint = ' ') => ({
    label,
    value: form[name] as string,
    onChange: (event: { target: { value: string } }) => set(name, event.target.value as never),
    error: Boolean(errors[name]),
    helperText: errors[name] || hint,
  })

  return (
    <Box component="form" noValidate onSubmit={handleSubmit} sx={{ maxWidth: 760 }}>
      <PageHeader title={title} subtitle="Polja označena zvezdicom su obavezna." />

      <Stack spacing={3}>
        {error && <Alert severity="error">{error}</Alert>}

        <SectionCard title="Osnovno">
          <Stack {...fields}>
          <TextField {...field('name', 'Naziv lokacije')} required placeholder="npr. Dunav kod Banatske Palanke" />
          <Box sx={twoColumns}>
            <Autocomplete
              freeSolo
              options={WATER_TYPES}
              getOptionLabel={waterTypeLabel}
              value={form.water_type}
              inputValue={waterInput}
              onInputChange={(_, text) => {
                setWaterInput(text)
                set('water_type', waterTypeValue(text))
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Tip vode"
                  required
                  error={Boolean(errors.water_type)}
                  helperText={errors.water_type || 'Izaberi ili upiši.'}
                />
              )}
            />
            <TextField {...field('difficulty', 'Težina ribolova')} required select>
              {DIFFICULTIES.map((item) => (
                <MenuItem key={item.value} value={item.value}>
                  {item.label}
                </MenuItem>
              ))}
            </TextField>
          </Box>
          <Autocomplete
            multiple
            freeSolo
            options={COMMON_FISH}
            value={form.target_fish}
            onChange={(_, value) =>
              set('target_fish', [...new Set(value.map((fish) => fish.trim().toLowerCase()).filter(Boolean))])
            }
            renderInput={(params) => (
              <TextField
                {...params}
                label="Ciljna riba"
                required
                error={Boolean(errors.target_fish)}
                helperText={errors.target_fish || 'Izaberi ili upiši, pa pritisni Enter.'}
              />
            )}
          />
          </Stack>
        </SectionCard>

        <SectionCard title="Položaj" subtitle="Stvarni položaj lokacije; koristi se i za vremensku prognozu.">
          <Box sx={twoColumns}>
            <TextField
              {...field('latitude', 'Geografska širina', 'Od −90 do 90, npr. 44.8217')}
              required
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            />
            <TextField
              {...field('longitude', 'Geografska dužina', 'Od −180 do 180, npr. 21.3389')}
              required
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            />
          </Box>
        </SectionCard>

        <SectionCard title="Preporuke">
          <Stack {...fields}>
          <Box sx={twoColumns}>
            <TextField {...field('season', 'Sezona')} placeholder="npr. proleće i jesen" />
            <TextField {...field('time_of_day', 'Doba dana')} placeholder="npr. rano jutro" />
            <TextField {...field('trip_duration', 'Trajanje izleta')} placeholder="npr. ceo dan" />
            <TextField {...field('recommended_anglers', 'Broj ribolovaca')} type="number" />
          </Box>
          <TextField {...field('equipment', 'Oprema i mamci')} multiline minRows={2} />
          <TextField {...field('technique', 'Koraci i tehnika ribolova')} multiline minRows={3} />
          </Stack>
        </SectionCard>

        <SectionCard title="Slika i oznake">
          <Stack spacing={3}>
            <ImageUpload
              label="Slika lokacije (opciono)"
              value={form.image_url || null}
              onChange={(url) => set('image_url', url ?? '')}
              error={errors.image_url}
              disabled={saving}
            />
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
          </Stack>
        </SectionCard>

        <Box sx={actions}>
          <Button onClick={() => navigate(-1)} disabled={saving}>
            Odustani
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Čuvanje…' : isEdit ? 'Sačuvaj izmene' : 'Objavi lokaciju'}
          </Button>
        </Box>
      </Stack>
    </Box>
  )
}
