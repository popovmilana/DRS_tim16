import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Alert,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material'
import api, { errorMessage } from '../../shared/api/client'
import type {
  AuthorRequest, RequestStatus,
} from '../../shared/api/types'
import { useAuth } from '../../shared/auth/useAuth'

const statusLabels: Record<RequestStatus, string> = {
  na_cekanju: 'Na čekanju',
  odobren: 'Odobren',
  odbijen: 'Odbijen',
}

export default function AuthorRequestPage() {
  const { hasRole } = useAuth()

  const [item, setItem] = useState<AuthorRequest | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [notice, setNotice] = useState('')

  const loadId = useRef(0)

  const loadData = useCallback(async () => {
    const id = ++loadId.current

    try {
      const response = await api.get<AuthorRequest | null>(
        '/users/author-requests/me',
      )

      if (id !== loadId.current) return

      setItem(response.data)
      setLoadError('')
    } catch (err) {
      if (id === loadId.current) {
        setLoadError(errorMessage(err))
      }
    } finally {
      if (id === loadId.current) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const initialLoad = window.setTimeout(() => {
      void loadData()
    }, 0)

    return () => {
      window.clearTimeout(initialLoad)
      loadId.current += 1
    }
  }, [loadData])

  function refresh() {
    setLoading(true)
    void loadData()
  }

  const canSubmit =
    hasRole('ribolovac') &&
    !loading &&
    !loadError &&
    (!item || item.status === 'odbijen')

  async function submitRequest() {
    if (!canSubmit || submitting) return

    setSubmitting(true)
    setSubmitError('')
    setNotice('')

    try {
      const response = await api.post<AuthorRequest>(
        '/users/author-requests',
      )

      setItem(response.data)
      setNotice('Zahtev je uspešno podnet.')
    } catch (err) {
      setSubmitError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Stack spacing={3}>
      <Typography variant="h4">
        Zahtev za ulogu autora
      </Typography>

      <Paper variant="outlined" sx={{ p: 3, maxWidth: 700 }}>
        <Stack spacing={3}>
          <Typography color="text.secondary">
            Kao autor možete dodavati i uređivati
            sopstvene ribolovne lokacije.
          </Typography>

          {loading && <CircularProgress size={28} />}

          {loadError && (
            <Alert severity="error">{loadError}</Alert>
          )}

          {submitError && (
            <Alert severity="error">{submitError}</Alert>
          )}

          {notice && (
            <Alert severity="success">{notice}</Alert>
          )}

          {!loading && !loadError && (
            <>
              {item && (
                <Stack
                  direction="row"
                  spacing={2}
                  sx={{ alignItems: 'center' }}
                >
                  <Typography>Status zahteva:</Typography>

                  <Chip
                    label={statusLabels[item.status]}
                    color={
                      item.status === 'odobren'
                        ? 'success'
                        : item.status === 'odbijen'
                          ? 'error'
                          : 'warning'
                    }
                  />
                </Stack>
              )}

              {!item && hasRole('ribolovac') && (
                <Typography>
                  Još niste podneli zahtev za ulogu autora.
                </Typography>
              )}

              {item?.status === 'na_cekanju' && (
                <Alert severity="info">
                  Vaš zahtev je poslat administratoru.
                  Sačekajte odluku.
                </Alert>
              )}

              {item?.status === 'odbijen' && (
                <Alert severity="warning">
                  Razlog odbijanja: {item.rejection_reason}.
                  Možete ponovo podneti zahtev.
                </Alert>
              )}

              {item?.status === 'odobren' && (
                <Alert severity="success">
                  Vaš zahtev je odobren.
                  {hasRole('ribolovac') &&
                    ' Odjavite se i prijavite ponovo za novu ulogu.'}
                </Alert>
              )}

              {hasRole('autor') && !item && (
                <Alert severity="info">
                  Već imate ulogu autora.
                </Alert>
              )}

              {canSubmit && (
                <Button
                  variant="contained"
                  disabled={submitting}
                  onClick={() => void submitRequest()}
                >
                  {submitting
                    ? 'Slanje...'
                    : 'Podnesi zahtev'}
                </Button>
              )}
            </>
          )}

          <Button
            variant="outlined"
            disabled={loading || submitting}
            onClick={refresh}
          >
            Osveži status
          </Button>
        </Stack>
      </Paper>
    </Stack>
  )
}