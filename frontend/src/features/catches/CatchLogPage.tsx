import { Alert, Box, Button, Card, Snackbar, Stack, Typography } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import api, { errorMessage } from '../../shared/api/client'
import ConfirmDialog from '../../shared/components/ConfirmDialog'
import PageHeader from '../../shared/components/PageHeader'
import PageState from '../../shared/components/PageState'
import { formatDate } from '../../shared/format'
import type { Catch } from './catchForm'
import CatchFormDialog from './CatchFormDialog'

export default function CatchLogPage() {
  const [catches, setCatches] = useState<Catch[] | null>(null)
  const [locations, setLocations] = useState<{ id: number; name: string }[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Catch | null>(null)
  const [deleting, setDeleting] = useState<Catch | null>(null)

  const fetchData = useCallback(() => {
    return Promise.all([
      api.get<Catch[]>('/catches/mine'),
      api.get<{ id: number; name: string }[]>('/locations'),
    ])
      .then(([mine, all]) => {
        setCatches(mine.data)
        setLocations(all.data)
        setLoadError(null)
      })
      .catch((error) => setLoadError(errorMessage(error)))
  }, [])

  useEffect(() => {
    void fetchData()
  }, [fetchData])

  function openForm(item: Catch | null) {
    setEditing(item)
    setFormOpen(true)
  }

  function handleSaved(message: string) {
    setFormOpen(false)
    setSuccess(message)
    void fetchData()
  }

  async function deleteCatch() {
    try {
      await api.delete(`/catches/${deleting!.id}`)
      setSuccess('Ulov je obrisan.')
      await fetchData()
    } catch (error) {
      setActionError(errorMessage(error))
    } finally {
      setDeleting(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Moj dnevnik ulova"
        action={
          <Button variant="contained" onClick={() => openForm(null)}>
            Zabeleži ulov
          </Button>
        }
      />

      {actionError && (
        <Alert severity="error" onClose={() => setActionError('')} sx={{ mb: 3 }}>
          {actionError}
        </Alert>
      )}

      <PageState
        loading={catches === null && !loadError}
        error={loadError}
        onRetry={() => {
          setLoadError(null)
          void fetchData()
        }}
        empty={catches?.length === 0 && 'Još nemaš zabeležen ulov.'}
        emptyAction={
          <Button variant="outlined" onClick={() => openForm(null)}>
            Zabeleži ulov
          </Button>
        }
      >
        <Box
          sx={{
            display: 'grid',
            gap: { xs: 2, sm: 3 },
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' },
          }}
        >
          {catches?.map((item) => (
            <Card key={item.id}>
              {item.image_url && (
                <Box
                  component="img"
                  src={item.image_url}
                  alt={item.species}
                  sx={{ display: 'block', width: '100%', height: 160, objectFit: 'cover' }}
                />
              )}
              <Box sx={{ p: { xs: 2, sm: 3 } }}>
                <Typography variant="h6" component="h2">
                  {item.species}
                </Typography>
                <Typography>
                  {item.weight_kg.toLocaleString('sr-Latn-RS')} kg · {item.length_cm.toLocaleString('sr-Latn-RS')} cm
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {item.location_name} · {formatDate(item.caught_on)}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                  <Button variant="outlined" onClick={() => openForm(item)}>
                    Izmeni
                  </Button>
                  <Button variant="outlined" color="error" onClick={() => setDeleting(item)}>
                    Obriši
                  </Button>
                </Stack>
              </Box>
            </Card>
          ))}
        </Box>
      </PageState>

      {formOpen && (
        <CatchFormDialog
          item={editing}
          locations={locations}
          onClose={() => setFormOpen(false)}
          onSaved={handleSaved}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="Obrisati ulov?"
        text="Ulov će biti obrisan. Ovo ne može da se vrati."
        confirmLabel="Obriši ulov"
        busyLabel="Brisanje…"
        danger
        onConfirm={deleteCatch}
        onClose={() => setDeleting(null)}
      />

      <Snackbar
        open={Boolean(success)}
        autoHideDuration={4000}
        onClose={() => setSuccess('')}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" onClose={() => setSuccess('')}>
          {success}
        </Alert>
      </Snackbar>
    </>
  )
}