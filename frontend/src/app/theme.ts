import { createTheme } from '@mui/material/styles'

// Boje kojih nema u MUI paleti. Uvoze se odavde, nikad se ne kucaju u stranici.
export const tokens = {
  border: '#DDE7EE',
  chip: { bg: '#EEF3F7', text: '#2F4858' },
  avatar: { bg: '#E5F3F4', text: '#0B5F63' },
  star: '#8A4F00',
  favorite: '#B93C10',
  score: {
    povoljno: { bg: '#DDF5E8', text: '#0F5F3A' },
    umereno: { bg: '#FFF1D6', text: '#8A4F00' },
    nepovoljno: { bg: '#FCE6E2', text: '#9B2C1F' },
  },
  info: { bg: '#E3F1FA', text: '#0F4C81' },
  water: {
    tirkizna: { sky: '#D9EEF1', light: '#9ED3DB', deep: '#4FA9B4' },
    plava: { sky: '#E0ECF8', light: '#A8C8EE', deep: '#5B90D6' },
    tamna: { sky: '#DCE6F0', light: '#8FB0CF', deep: '#2F6690' },
    zelena: { sky: '#E3F0E6', light: '#A9D3B5', deep: '#5FA77A' },
  },
} as const

const heading = { fontFamily: '"Space Grotesk Variable", sans-serif', fontWeight: 700 }

export const theme = createTheme({
  palette: {
    primary: { main: '#0B6B72', dark: '#084F55', contrastText: '#FFFFFF' },
    success: { main: '#0F5F3A' },
    warning: { main: '#8A4F00' },
    error: { main: '#B3261E' },
    info: { main: '#0F4C81' },
    background: { default: '#F4F8FB', paper: '#FFFFFF' },
    text: { primary: '#0F2A3A', secondary: '#4A6274' },
    divider: '#DDE7EE',
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: '"Inter Variable", sans-serif',
    h4: { ...heading, fontSize: '1.75rem', lineHeight: 1.25 },
    h5: { ...heading, fontSize: '1.375rem', lineHeight: 1.3 },
    h6: { ...heading, fontSize: '1.125rem', lineHeight: 1.35 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiCard: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: { root: { borderRadius: 20, borderColor: tokens.border } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 12, minHeight: 44, paddingInline: 20 },
        sizeSmall: { minHeight: 36, paddingInline: 12 },
      },
    },
    MuiChip: { styleOverrides: { root: { borderRadius: 8, fontWeight: 500 } } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 20 } } },
    MuiTextField: { defaultProps: { fullWidth: true } },
  },
})