import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'
import { useState, type ReactNode } from 'react'

interface ConfirmDialogProps {
  open: boolean
  title: string
  text: ReactNode
  /** Glagol koji kaže šta dugme radi, npr. „Obriši lokaciju” */
  confirmLabel: string
  /** Tekst dok zahtev traje, npr. „Brisanje…” */
  busyLabel?: string
  /** Crveno puno dugme za brisanje i druge trajne odluke */
  danger?: boolean
  /** Može da vrati Promise; dok traje, dugmad su isključena */
  onConfirm: () => void | Promise<void>
  onClose: () => void
}

// Potvrda pre brisanja i drugih trajnih odluka (vodič, odeljci 6 i 9).
export default function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel,
  busyLabel = 'Sačekaj…',
  danger = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false)

  async function handleConfirm() {
    setBusy(true)
    try {
      await onConfirm()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText>{text}</DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button onClick={onClose} disabled={busy}>
          Odustani
        </Button>
        <Button
          variant="contained"
          color={danger ? 'error' : 'primary'}
          onClick={() => void handleConfirm()}
          disabled={busy}
        >
          {busy ? busyLabel : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  )
}