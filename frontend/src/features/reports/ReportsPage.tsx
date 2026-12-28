import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material'
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined'
import { isAxiosError } from 'axios'

import api, { errorMessage } from '../../shared/api/client'
import PageHeader from '../../shared/components/PageHeader'
import SectionCard from '../../shared/components/SectionCard'

interface Notice {
  message: string
  severity: 'success' | 'error'
}

async function reportError(error: unknown): Promise<string> {
  if (isAxiosError(error) && error.response?.data instanceof Blob) {
    try {
      const data = JSON.parse(await error.response.data.text())

      if (typeof data.error === 'string') {
        return data.error
      }
    } catch {
      return 'Generisanje izveštaja nije uspelo.'
    }
  }

  return errorMessage(error)
}

export default function ReportsPage() {
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)

  async function downloadReport() {
    setLoading(true)
    setNotice(null)

    try {
      const response = await api.get<Blob>('/reports/pdf', {
        responseType: 'blob',
      })

      const url = URL.createObjectURL(response.data)
      const link = document.createElement('a')

      link.href = url
      link.download = 'izvestaj-ribolov.pdf'

      document.body.appendChild(link)
      link.click()
      link.remove()

      window.setTimeout(() => URL.revokeObjectURL(url), 1000)

      setNotice({
        message: 'PDF izveštaj je uspešno napravljen.',
        severity: 'success',
      })
    } catch (error) {
      setNotice({
        message: await reportError(error),
        severity: 'error',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <PageHeader title="Izveštaji" />

      <SectionCard title="Izveštaj o ribolovu">
        <Stack spacing={3}>
          <Typography color="text.secondary">
            PDF izveštaj sadrži:
          </Typography>

          <Box component="ul" sx={{ m: 0, pl: 3 }}>
            <Typography component="li" sx={{ mb: 1 }}>
              Top 5 autora prema prosečnoj oceni lokacija
            </Typography>

            <Typography component="li" sx={{ mb: 1 }}>
              Najčešće ulovljenu vrstu ribe
            </Typography>

            <Typography component="li">
              Ukupan broj evidentiranih ulova
            </Typography>
          </Box>

          <Box>
            <Button
              variant="contained"
              disabled={loading}
              onClick={downloadReport}
              startIcon={
                loading ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <PictureAsPdfOutlinedIcon />
                )
              }
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              {loading ? 'Pravljenje…' : 'Napravi PDF'}
            </Button>
          </Box>
        </Stack>
      </SectionCard>

      <Snackbar
        open={notice !== null}
        autoHideDuration={4000}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'center',
        }}
        onClose={(_, reason) => {
          if (reason !== 'clickaway') {
            setNotice(null)
          }
        }}
      >
        <Alert
          severity={notice?.severity ?? 'success'}
          onClose={() => setNotice(null)}
          variant="filled"
        >
          {notice?.message}
        </Alert>
      </Snackbar>
    </>
  )
}