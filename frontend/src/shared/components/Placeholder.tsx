import { Typography } from '@mui/material'

// Privremena stranica dok vlasnik celine ne napravi pravu
export default function Placeholder({ title, owner }: { title: string; owner: string }) {
  return (
    <>
      <Typography variant="h4" gutterBottom>{title}</Typography>
      <Typography color="text.secondary">U izradi: {owner}</Typography>
    </>
  )
}