import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  type TextFieldProps,
} from '@mui/material'
import { useState, type FormEvent } from 'react'
import api, { errorMessage, fieldErrors } from '../../shared/api/client'
import ImageUpload from '../../shared/components/ImageUpload'
import {
  emptyCatchForm,
  todayIso,
  toCatchForm,
  toCatchPayload,
  validateCatch,
  type Catch,
  type CatchFormValues,
} from './catchForm'

interface Props {
  /** Ulov koji se menja, ili null za novi */
  item: Catch | null
  locations: { id: number; name: string }[]
  onClose: () => void
  onSaved: (message: string) => void
}

type TextFieldName = Exclude<keyof CatchFormValues, 'image_url'>

export default function CatchFormDialog({ item, locations, onClose, onSaved }: Props) {
  const [form, setForm] = useState<CatchFormValues>(item ? toCatchForm(item) : emptyCatchForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError('')

    const found = validateCatch(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSaving(true)
    try {
      if (item) await api.put(`/catches/${item.id}`, toCatchPayload(form))
      else await api.post('/catches', toCatchPayload(form))
      onSaved('Ulov je sačuvan.')
    } catch (error) {
      setErrors(fieldErrors(error))
      setFormError(errorMessage(error))
      setSaving(false)
    }
  }

  function field(name: TextFieldName, text: string, extra: Partial<TextFieldProps> = {}) {
    return (
      <TextField
        required
        label={text}
        value={form[name]}
        onChange={(event) => {
          setForm((current) => ({ ...current, [name]: event.target.value }))
          setErrors((current) => ({ ...current, [name]: '' }))
        }}
        error={Boolean(errors[name])}
        helperText={errors[name] || ' '}
        {...extra}
      />
    )
  }

  return (
    <Dialog open onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <form noValidate onSubmit={(event) => void handleSubmit(event)}>
        <DialogTitle>{item ? 'Izmeni ulov' : 'Zabeleži ulov'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {formError && <Alert severity="error">{formError}</Alert>}

            {field('location_id', 'Lokacija', {
              select: true,
              children: locations.map((location) => (
                <MenuItem key={location.id} value={String(location.id)}>
                  {location.name}
                </MenuItem>
              )),
            })}
            {field('species', 'Vrsta ribe')}
            {field('weight_kg', 'Težina (kg)', { slotProps: { htmlInput: { inputMode: 'decimal' } } })}
            {field('length_cm', 'Dužina (cm)', { slotProps: { htmlInput: { inputMode: 'decimal' } } })}
            {field('caught_on', 'Datum ulova', {
              type: 'date',
              slotProps: { inputLabel: { shrink: true }, htmlInput: { max: todayIso() } },
            })}
            <ImageUpload
              label="Slika (nije obavezna)"
              value={form.image_url}
              onChange={(url) => setForm((current) => ({ ...current, image_url: url }))}
              error={errors.image_url}
              disabled={saving}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={onClose} disabled={saving}>
            Odustani
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Čuvanje…' : 'Sačuvaj'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
