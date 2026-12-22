import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Alert,
  Button,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material'
import api, { errorMessage } from '../../shared/api/client'
import type { AuthorRequest } from '../../shared/api/types'
import { useAuth } from '../../shared/auth/useAuth'
import PageState from '../../shared/components/PageState'
import SectionCard from '../../shared/components/SectionCard'
import StatusChip from '../../shared/components/StatusChip'

export default function AuthorRequestCard() {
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
      setNotice('Zahtev je uspešno poslat.')
    } catch (err) {
      setSubmitError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SectionCard title="Zahtev za ulogu autora">
      <Stack spacing={2}>
        <Typography color="text.secondary">
          Kao autor možeš dodavati i uređivati
          sopstvene ribolovne lokacije.
        </Typography>

        {submitError && (
          <Alert severity="error">
            {submitError}
          </Alert>
        )}

        <PageState
          loading={loading}
          error={loadError}
          onRetry={refresh}
          variant="rows"
        >
          {item && (
            <Stack
              direction="row"
              spacing={1.5}
              sx={{
                alignItems: 'center',
                flexWrap: 'wrap',
              }}
            >
              <Typography>Status zahteva:</Typography>
              <StatusChip status={item.status} />
            </Stack>
          )}

          {!item && hasRole('ribolovac') && (
            <Typography>
              Još nemaš podnet zahtev za ulogu autora.
            </Typography>
          )}

          {item?.status === 'na_cekanju' && (
            <Alert severity="info">
              Tvoj zahtev je poslat administratoru.
              Sačekaj odluku.
            </Alert>
          )}

          {item?.status === 'odbijen' && (
            <Alert
              severity="warning"
              sx={{
                overflowWrap: 'anywhere',
                whiteSpace: 'pre-wrap',
              }}
            >
              Razlog odbijanja: {item.rejection_reason}.
              Možeš ponovo poslati zahtev.
            </Alert>
          )}

          {item?.status === 'odobren' && (
            <Alert severity="success">
              Tvoj zahtev je odobren.

              {hasRole('ribolovac') &&
                ' Odjavi se i prijavi ponovo za novu ulogu.'}
            </Alert>
          )}

          {hasRole('autor') && !item && (
            <Alert severity="info">
              Već imaš ulogu autora.
            </Alert>
          )}

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
          >
            {canSubmit && (
              <Button
                variant="contained"
                disabled={submitting}
                onClick={() => void submitRequest()}
              >
                {submitting
                  ? 'Slanje…'
                  : 'Pošalji zahtev'}
              </Button>
            )}

            <Button
              variant="outlined"
              disabled={loading || submitting}
              onClick={refresh}
            >
              Osveži status
            </Button>
          </Stack>
        </PageState>
      </Stack>

      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={4000}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'center',
        }}
        onClose={() => setNotice('')}
      >
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setNotice('')}
        >
          {notice}
        </Alert>
      </Snackbar>
    </SectionCard>
  )
}