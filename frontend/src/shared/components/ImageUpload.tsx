import { AddPhotoAlternateOutlined, DeleteOutlined } from '@mui/icons-material'
import { Box, Button, FormHelperText, FormLabel, Stack } from '@mui/material'
import { useId, useRef, useState, type ChangeEvent } from 'react'
import { tokens } from '../../app/theme'
import api, { errorMessage, fieldErrors } from '../api/client'

const MAX_BYTES = 5 * 1024 * 1024
const ACCEPT = 'image/jpeg,image/png,image/webp'

interface ImageUploadProps {
  /** Adresa slike koju je vratio POST /api/uploads, ili null */
  value: string | null
  /** Dobija novu adresu posle otpremanja, ili null kad se slika ukloni */
  onChange: (url: string | null) => void
  label: string
  /** Greška servera za ovo polje, npr. iz fieldErrors() forme */
  error?: string
  disabled?: boolean
}

// Izbor slike sa pregledom (vodič, odeljak 6). Slika se odmah šalje na POST /api/uploads,
// a forma čuva samo adresu koju server vrati (image_url, profile_image_url).
export default function ImageUpload({ value, onChange, label, error, disabled = false }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = useId()
  const [uploading, setUploading] = useState(false)
  const [localError, setLocalError] = useState('')
  const shownError = localError || error

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // da isti fajl može ponovo da se izabere
    if (!file) return

    if (!ACCEPT.split(',').includes(file.type)) {
      setLocalError('Dozvoljeno: JPG, PNG ili WEBP.')
      return
    }
    if (file.size > MAX_BYTES) {
      setLocalError('Najviše 5 MB.')
      return
    }

    const form = new FormData()
    form.append('file', file)
    setUploading(true)
    setLocalError('')
    try {
      const { data } = await api.post<{ url: string }>('/uploads', form)
      onChange(data.url)
    } catch (err) {
      setLocalError(fieldErrors(err).file ?? errorMessage(err))
    } finally {
      setUploading(false)
    }
  }

  return (
    <Box>
      <FormLabel htmlFor={inputId} sx={{ display: 'block', mb: 1 }}>
        {label}
      </FormLabel>

      {value && (
        <Box
          component="img"
          src={value}
          alt={label}
          sx={{
            display: 'block',
            width: '100%',
            maxWidth: 360,
            height: 200,
            objectFit: 'cover',
            borderRadius: '12px',
            border: 1,
            borderColor: tokens.border,
            mb: 1.5,
          }}
        />
      )}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={ACCEPT}
        hidden
        onChange={(event) => void handleFile(event)}
      />

      <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
        <Button
          variant="outlined"
          startIcon={<AddPhotoAlternateOutlined />}
          onClick={() => inputRef.current?.click()}
          disabled={disabled || uploading}
        >
          {uploading ? 'Otpremanje…' : value ? 'Promeni sliku' : 'Izaberi sliku'}
        </Button>
        {value && (
          <Button
            color="error"
            startIcon={<DeleteOutlined />}
            onClick={() => onChange(null)}
            disabled={disabled || uploading}
          >
            Ukloni sliku
          </Button>
        )}
      </Stack>

      <FormHelperText error={Boolean(shownError)}>
        {shownError || 'JPG, PNG ili WEBP, najviše 5 MB.'}
      </FormHelperText>
    </Box>
  )
}