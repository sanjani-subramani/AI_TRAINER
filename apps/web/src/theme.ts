import { createTheme } from '@mui/material/styles';

/** Design tokens from Figma "Colours & Typography" (node 704-48874), see CLAUDE.md section 6. */
export const tokens = {
  primary: '#072E77',
  primaryDark: '#110054',
  secondary: '#FF4A00',
  border: '#E3E3E3',
  success: '#34C85A',
  error: '#FF3B30',
  text: '#222B45',
  tableDivider: '#F0F2F3',
  link: '#2F80ED',
  pageBg: '#F5F6FA',
  warning: '#F2994A',
};

const font = '"Open Sans", "Segoe UI", Arial, sans-serif';

export const theme = createTheme({
  palette: {
    primary: { main: tokens.primary, dark: tokens.primaryDark },
    secondary: { main: tokens.secondary, contrastText: '#fff' },
    success: { main: tokens.success, contrastText: '#fff' },
    error: { main: tokens.error },
    warning: { main: tokens.warning },
    info: { main: tokens.link },
    text: { primary: tokens.text },
    divider: tokens.border,
    background: { default: tokens.pageBg, paper: '#fff' },
  },
  shape: { borderRadius: 6 },
  typography: {
    fontFamily: font,
    // sizes / line heights from Figma: 44/55, 36/45, 28/35, 24/30, 20/26, 18/24, 16/24, 14/22, 12/22
    h1: { fontSize: 44, lineHeight: '55px', fontWeight: 700 },
    h2: { fontSize: 36, lineHeight: '45px', fontWeight: 700 },
    h3: { fontSize: 28, lineHeight: '35px', fontWeight: 700 },
    h4: { fontSize: 24, lineHeight: '30px', fontWeight: 600 },
    h5: { fontSize: 20, lineHeight: '26px', fontWeight: 600 },
    h6: { fontSize: 18, lineHeight: '24px', fontWeight: 600 },
    subtitle1: { fontSize: 16, lineHeight: '24px', fontWeight: 600 },
    body1: { fontSize: 14, lineHeight: '22px' },
    body2: { fontSize: 14, lineHeight: '22px' },
    caption: { fontSize: 12, lineHeight: '22px' },
    button: { textTransform: 'none', fontWeight: 600, fontSize: 14 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 6, paddingInline: 18 } },
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { border: `1px solid ${tokens.border}`, borderRadius: 8 } },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderBottom: `1px solid ${tokens.tableDivider}`, fontSize: 13, padding: '10px 12px' },
        head: { fontWeight: 600, color: tokens.text, background: '#FAFBFC', whiteSpace: 'nowrap' },
      },
    },
    MuiTextField: { defaultProps: { size: 'small' } },
    MuiSelect: { defaultProps: { size: 'small' } },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiDialogTitle: { styleOverrides: { root: { fontWeight: 600, fontSize: 18 } } },
    MuiTooltip: { defaultProps: { arrow: true } },
  },
});
