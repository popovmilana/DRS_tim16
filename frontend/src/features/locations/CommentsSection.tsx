// Celina 3: komentari na lokaciji (naslov, tekst, opciona slika).
import { Alert, Box, Button, Divider, Snackbar, Stack, TextField, Typography } from '@mui/material'
import { Fragment, useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage, fieldErrors } from '../../shared/api/client'
import type { LocationComment } from '../../shared/api/types'
import { useAuth } from '../../shared/auth/useAuth'
import ImageUpload from '../../shared/components/ImageUpload'
import PageState from '../../shared/components/PageState'
import PersonRow from '../../shared/components/PersonRow'
import SectionCard from '../../shared/components/SectionCard'
import { formatDateTime } from '../../shared/format'

const empty = { title: '', text: '', image_url: '' }
const deletedUser = { first_name: 'Obrisan', last_name: 'korisnik' }

function validate(form: typeof empty): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!form.title.trim()) errors.title = 'Obavezno polje.'
  else if (form.title.trim().length > 128) errors.title = 'Najviše 128 karaktera.'
  if (!form.text.trim()) errors.text = 'Obavezno polje.'
  else if (form.text.trim().length > 2000) errors.text = 'Najviše 2000 karaktera.'
  return errors
}

export default function CommentsSection({ locationId }: { locationId: number }) {
  const { isAuthenticated } = useAuth()
  const [comments, setComments] = useState<LocationComment[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState('')

  const fetchComments = useCallback(() => {
    return api
      .get<LocationComment[]>(`/locations/${locationId}/comments`)
      .then(({ data }) => setComments(data))
      .catch((err) => setLoadError(errorMessage(err)))
  }, [locationId])

  useEffect(() => {
    void fetchComments()
  }, [fetchComments])

  function retry() {
    setLoadError(null)
    void fetchComments()
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const clientErrors = validate(form)
    setErrors(clientErrors)
    if (Object.keys(clientErrors).length > 0) return

    setSaving(true)
    setError(null)
    try {
      const { data } = await api.post<LocationComment>(`/locations/${locationId}/comments`, {
        title: form.title.trim(),
        text: form.text.trim(),
        image_url: form.image_url || null,
      })
      setComments((current) => [data, ...(current ?? [])])
      setForm(empty)
      setSuccess('Komentar je objavljen.')
    } catch (err) {
      setError(errorMessage(err))
      setErrors(fieldErrors(err))
    } finally {
      setSaving(false)
    }
  }

  const field = (name: 'title' | 'text', label: string) => ({
    label,
    value: form[name],
    onChange: (event: { target: { value: string } }) => {
      setForm({ ...form, [name]: event.target.value })
      setErrors({ ...errors, [name]: '' })
    },
    error: Boolean(errors[name]),
    helperText: errors[name] || ' ',
    required: true,
  })

  const count = comments?.length ?? 0
  const subtitle = comments === null ? undefined : count === 0 ? 'Još nema komentara.' : `Ukupno: ${count}`

  return (
    <SectionCard title="Komentari" subtitle={subtitle}>
      <Stack spacing={3}>
        {isAuthenticated ? (
          <Box component="form" noValidate onSubmit={handleSubmit}>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            <Stack spacing={1.5}>
              <TextField {...field('title', 'Naslov')} />
              <TextField {...field('text', 'Tekst')} multiline minRows={3} />
            </Stack>
            <ImageUpload
              label="Slika (opciono)"
              value={form.image_url || null}
              onChange={(url) => setForm({ ...form, image_url: url ?? '' })}
              error={errors.image_url}
              disabled={saving}
            />
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
              <Button type="submit" variant="contained" disabled={saving} sx={{ width: { xs: '100%', sm: 'auto' } }}>
                {saving ? 'Objavljivanje…' : 'Objavi komentar'}
              </Button>
            </Box>
          </Box>
        ) : (
          <Typography color="text.secondary">
            <Box component={Link} to="/login" sx={{ color: 'primary.main', fontWeight: 600, textDecoration: 'none' }}>
              Prijavi se
            </Box>{' '}
            da ostaviš komentar.
          </Typography>
        )}

        <PageState loading={comments === null && !loadError} error={loadError} onRetry={retry} variant="rows">
          {comments?.map((comment, index) => (
            <Fragment key={comment.id}>
              {(index > 0 || isAuthenticated) && <Divider />}
              <Box>
                <PersonRow person={comment.user ?? deletedUser} secondary={formatDateTime(comment.created_at)} />
                <Typography sx={{ fontWeight: 600, mt: 1 }}>{comment.title}</Typography>
                <Typography sx={{ whiteSpace: 'pre-line' }}>{comment.text}</Typography>
                {comment.image_url && (
                  <Box
                    component="img"
                    src={comment.image_url}
                    alt={comment.title}
                    sx={{ display: 'block', mt: 1.5, maxWidth: '100%', maxHeight: 280, borderRadius: '12px' }}
                  />
                )}
              </Box>
            </Fragment>
          ))}
        </PageState>
      </Stack>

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
    </SectionCard>
  )
}
