// Celina 3: komentari na lokaciji (naslov, tekst, opciona slika).
import { Alert, Box, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage, fieldErrors } from '../../shared/api/client'
import type { LocationComment } from '../../shared/api/types'
import { useAuth } from '../../shared/auth/useAuth'

const empty = { title: '', text: '', image_url: '' }

export default function CommentsSection({ locationId }: { locationId: number }) {
  const { isAuthenticated } = useAuth()
  const [comments, setComments] = useState<LocationComment[]>([])
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api
      .get<LocationComment[]>(`/locations/${locationId}/comments`)
      .then(({ data }) => setComments(data))
      .catch((err) => setError(errorMessage(err)))
  }, [locationId])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const clientErrors: Record<string, string> = {}
    if (!form.title.trim()) clientErrors.title = 'Obavezno polje.'
    else if (form.title.trim().length > 128) clientErrors.title = 'Najvise 128 karaktera.'
    if (!form.text.trim()) clientErrors.text = 'Obavezno polje.'
    else if (form.text.trim().length > 2000) clientErrors.text = 'Najvise 2000 karaktera.'
    setErrors(clientErrors)
    if (Object.keys(clientErrors).length > 0) return

    setSaving(true)
    setError(null)
    try {
      const { data } = await api.post<LocationComment>(`/locations/${locationId}/comments`, {
        title: form.title.trim(),
        text: form.text.trim(),
        image_url: form.image_url.trim() || null,
      })
      setComments((current) => [data, ...current])
      setForm(empty)
    } catch (err) {
      setError(errorMessage(err))
      setErrors(fieldErrors(err))
    } finally {
      setSaving(false)
    }
  }

  const field = (name: keyof typeof empty, label: string) => ({
    label,
    value: form[name],
    onChange: (event: { target: { value: string } }) => {
      setForm({ ...form, [name]: event.target.value })
      setErrors({ ...errors, [name]: '' })
    },
    error: Boolean(errors[name]),
    helperText: errors[name] || ' ',
    fullWidth: true,
    size: 'small' as const,
  })

  return (
    <Stack spacing={2}>
      <Typography variant="h5">Komentari ({comments.length})</Typography>
      {error && <Alert severity="error">{error}</Alert>}

      {isAuthenticated ? (
        <Box component="form" noValidate onSubmit={handleSubmit}>
          <TextField {...field('title', 'Naslov *')} />
          <TextField {...field('text', 'Tekst *')} multiline minRows={3} />
          {/* Kad Celina 4 zavrsi zajednicki upload, ovde ide izbor slike */}
          <TextField {...field('image_url', 'Slika ulova (URL, opciono)')} />
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Saljem...' : 'Ostavi komentar'}
          </Button>
        </Box>
      ) : (
        <Typography color="text.secondary">
          <Link to="/login">Prijavi se</Link> da ostavis komentar.
        </Typography>
      )}

      {comments.length === 0 && <Typography color="text.secondary">Jos nema komentara.</Typography>}
      {comments.map((comment) => (
        <Card key={comment.id} variant="outlined">
          <CardContent>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{comment.title}</Typography>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              {comment.user ? `${comment.user.first_name} ${comment.user.last_name}` : 'Obrisan korisnik'}
              {' · '}
              {new Date(comment.created_at).toLocaleString('sr-RS')}
            </Typography>
            <Typography sx={{ whiteSpace: 'pre-line' }}>{comment.text}</Typography>
            {comment.image_url && (
              <Box component="img" src={comment.image_url} alt={comment.title} sx={{ mt: 1, maxWidth: '100%', maxHeight: 240, borderRadius: 1 }} />
            )}
          </CardContent>
        </Card>
      ))}
    </Stack>
  )
}
