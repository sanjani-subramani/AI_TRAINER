
import { createRoot } from "react-dom/client";
import { CssBaseline, ThemeProvider } from "@mui/material";
import "./assets/styles/global.css";
import { App } from "./App";
import { appTheme } from "./assets/styles/theme";
createRoot(document.getElementById("app")).render(
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
);
