import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Backdrop, Box } from "@mui/material";
import { ToastMessage } from "../../../components/shared/ToastMessage";
import EmployeeInfoSection from "./EmployeeInfoSection";

const SUCCESS_TOAST = {
  title: "Saved Successfully",
  body: "Your changes have been saved successfully",
};

const EmployeeList = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [successToast, setSuccessToast] = useState(null);

  useEffect(() => {
    if (!location.state?.showSuccessToast) {
      return;
    }

    setSuccessToast(SUCCESS_TOAST);

    const { showSuccessToast, ...restState } = location.state;
    navigate(location.pathname, {
      replace: true,
      state: restState,
    });
  }, [location.state, location.pathname, navigate]);

  useEffect(() => {
    if (!successToast) {
      return undefined;
    }

    const timer = setTimeout(() => setSuccessToast(null), 5000);
    return () => clearTimeout(timer);
  }, [successToast]);

  return (
    <Box
      component="main"
      sx={{
        width: "100%",
        bgcolor: "grey.100",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <EmployeeInfoSection />
      {successToast ? (
        <Backdrop open sx={{ zIndex: (theme) => theme.zIndex.modal }}>
          <ToastMessage
            messageTitle={successToast.title}
            messageBody={successToast.body}
          />
        </Backdrop>
      ) : null}
    </Box>
  );
};

export default EmployeeList;
