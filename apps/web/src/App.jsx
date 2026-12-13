import { useEffect, useState } from "react";
import { Alert, Button, Snackbar } from "@mui/material";
import { RouterProvider } from "react-router-dom";
import { appRouter } from "./routers";
import { BACKEND_IAP_SESSION_REQUIRED_EVENT } from "./services/api/client";

import { companyStore } from "./stores/companyStore";

export const App = () => {
    const [backendLoginUrl, setBackendLoginUrl] = useState("");

    useEffect(() => {
        companyStore.fetchCompanyDetails();

        const handleBackendSessionRequired = (event) => {
            setBackendLoginUrl(event.detail?.loginUrl || "");
        };

        window.addEventListener(BACKEND_IAP_SESSION_REQUIRED_EVENT, handleBackendSessionRequired);
        return () => {
            window.removeEventListener(BACKEND_IAP_SESSION_REQUIRED_EVENT, handleBackendSessionRequired);
        };
    }, []);

    const openBackendSignIn = () => {
        window.open(backendLoginUrl, "_blank", "noopener,noreferrer");
    };

    return (
        <>
            <RouterProvider router={appRouter}/>
            <Snackbar
                open={Boolean(backendLoginUrl)}
                anchorOrigin={{ vertical: "top", horizontal: "center" }}
            >
                <Alert
                    severity="warning"
                    onClose={() => setBackendLoginUrl("")}
                    action={
                        <Button color="inherit" size="small" onClick={openBackendSignIn}>
                            Sign in
                        </Button>
                    }
                >
                    Your secure backend session has expired. Sign in in the new tab, then refresh this page.
                </Alert>
            </Snackbar>
        </>
    );
};
