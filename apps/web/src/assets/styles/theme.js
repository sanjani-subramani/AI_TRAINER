import { createTheme } from "@mui/material/styles";
export const appTheme = createTheme({
    palette: {
        primary: {
            main: "#0b5cab",
            light: "#4d83c6",
            dark: "#083f76",
            contrastText: "#ffffff",
        },
        secondary: {
            main: "#ff6b1a",
            light: "#ff9b63",
            dark: "#cb4d08",
            contrastText: "#ffffff",
        },
        brand: {
            main: "#FF4A00",
            navy: "#004c8f",
        },
        background: {
            default: "#f4f7fb",
            paper: "#ffffff",
        },
        text: {
            primary: "#1f2937",
            secondary: "#5b6472",
        },
        success: {
            main: "#01b56a",
            light: "#22C55E",
        },
    },
    shape: {
        borderRadius: 3,
    },
    typography: {
        fontFamily: '"Open Sans", "Inter", "Roboto", sans-serif',
        h4: {
            fontWeight: 700,
            letterSpacing: "-0.02em",
        },
        h5: {
            fontWeight: 700,
            letterSpacing: "-0.02em",
        },
        h6: {
            fontWeight: 700,
        },
        button: {
            textTransform: "none",
            fontWeight: 600,
        },
    },
    components: {
        MuiButton: {
            defaultProps: {
                disableElevation: true,
            },
        },
        MuiOutlinedInput: {
            styleOverrides: {
                input: {
                    "&::-ms-reveal": {
                        display: "none !important",
                        width: "0 !important",
                        height: "0 !important",
                    },
                    "&::-ms-clear": {
                        display: "none !important",
                        width: "0 !important",
                        height: "0 !important",
                    },
                },
            },
        },
        MuiPaginationItem: {
            styleOverrides: {
                root: ({ theme }) => ({
                    "&.Mui-selected, &.Mui-selected:hover": {
                        backgroundColor: `${theme.palette.brand.main} !important`,
                        color: `${theme.palette.common.white} !important`,
                    },
                }),
            },
        },
        MuiPaper: {
            styleOverrides: {
                root: {
                    backgroundImage: "none",
                },
            },
        },
        MuiCard: {
            styleOverrides: {
                root: {
                    boxShadow: "0px 20px 40px rgba(15, 23, 42, 0.08)",
                },
            },
        },
        MuiCssBaseline: {
            styleOverrides: {
                body: {
                    margin: 0,
                    minWidth: 320,
                    background: "radial-gradient(circle at top left, rgba(255, 107, 26, 0.08), transparent 30%), linear-gradient(180deg, #f8fbff 0%, #f4f7fb 100%)",
                },
                "#app": {
                    minHeight: "100vh",
                },
            },
        },
    },
});
