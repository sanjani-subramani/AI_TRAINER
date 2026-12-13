import DevicesRoundedIcon from "@mui/icons-material/DevicesRounded";
import LockRoundedIcon from "@mui/icons-material/LockRounded";
import MeetingRoomRoundedIcon from "@mui/icons-material/MeetingRoomRounded";
import SmsRoundedIcon from "@mui/icons-material/SmsRounded";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import { Alert, Box, Button, Grid, IconButton, InputAdornment, Link, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import bgImage from "../../assets/images/download.png";
import ePassbookIcon from "../../assets/images/epassbook.svg";
import { authService } from "../../services/auth/authService";
import { ROUTES, isDialerRole } from "../../utils/constants";
import { LoginNavbar } from "./sections/LoginNavbar";

// Values below mirror the existing KCPL admin login (dev.mykcpl.com/admin).
const accentColor = "rgb(255 74 0)";
const accentHoverColor = "rgb(225, 68, 6)";
const textColor = "#263238";
const headingColor = "#004c8f";
const fieldShadow = "0px 2px 6px 0px rgba(0, 0, 0, 0.2)";
const footerHeight = 68;

const fieldSx = {
    "& .MuiInputBase-root": {
        fontSize: 14,
        fontWeight: 600,
        color: textColor,
    },
    "& .MuiInputLabel-root": {
        fontSize: 14,
    },
};

const shadowFieldSx = {
    ...fieldSx,
    "& .MuiInputBase-root": {
        ...fieldSx["& .MuiInputBase-root"],
        boxShadow: fieldShadow,
    },
};

const submitButtonSx = {
    mt: 3,
    mb: 2,
    bgcolor: accentColor,
    fontSize: "16px",
    fontWeight: 600,
    letterSpacing: "2px",
    textTransform: "none",
    borderRadius: "4px",
    // The CRM theme flattens buttons; the original login button keeps MUI's raised elevation.
    boxShadow: 2,
    "&:hover": {
        bgcolor: accentHoverColor,
        color: "common.white",
        boxShadow: 4,
    },
    "&:active": {
        boxShadow: 8,
    },
    "&.Mui-focusVisible": {
        boxShadow: 6,
    },
};

const linkSx = {
    alignSelf: "flex-start",
    fontSize: "13px",
    color: "rgb(0, 0, 238)",
    textDecorationColor: "rgb(0, 0, 238)",
};

const infoColumns = [
    {
        title: "About us",
        pl: "25px",
        body: (<>
        Kodachadri Chits Pvt Ltd(KCPL) is a government-approved chit fund company that has been in the industry for over 17 long years.
        Karnataka’s No. 1 chit fund company, KCPL is a flagship company of Kodachadri Group of Companies established in 2006 in Bengaluru.
        The company operates throughout Karnataka with its Corporate Office in Rajajinagara.
      </>),
    },
    {
        title: "Our Mission and Vision",
        pl: "34px",
        body: (<>
        We aim to build habit of saving among thousands of small businesses. In order to work towards this aim we want to collect chit fund amounts from our subscribers at their doorsteps everyday at zero cost.
        <br />
        <br />
        Our company vision is simple and straight-forward. We want to provide uncomplicated financial aid to ordinary individuals.
      </>),
    },
    {
        title: "Contact us",
        pl: "25px",
        body: (<>
        #158, 1st Floor, 1st Main, 1st 'N' Block, Rajaji Nagara, Bengaluru - 560010
        <br />
        <br />
        080-23571795
        <br />
        <br />
        info@mykcpl.com
      </>),
    },
    {
        title: "Why Kodachadri Chits?",
        pl: "25px",
        body: (<Stack spacing={2.5}>
        {[
            { icon: <MeetingRoomRoundedIcon />, label: "Door Step Collection" },
            { icon: <SmsRoundedIcon />, label: "SMS Intimation for every transaction" },
            { icon: <DevicesRoundedIcon />, label: "Digitalizing Receipt" },
            { icon: <Box component="img" src={ePassbookIcon} alt="e-passbook" sx={{ width: 23, height: 28 }}/>, label: "E-Passbook" },
        ].map((item) => (<Stack key={item.label} direction="row" spacing={1} alignItems="center">
            {item.icon}
            <span>{item.label}</span>
          </Stack>))}
      </Stack>),
    },
];

export const LoginView = () => {
    const navigate = useNavigate();
    const [userName, setUserName] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isForgotPassword, setIsForgotPassword] = useState(false);
    const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState("");

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (isSubmitting) {
            return;
        }

        setError("");
        setIsSubmitting(true);
        try {
            const response = await authService.login(userName, password);
            if (isDialerRole(response?.role, userName)) {
                navigate(ROUTES.execution || "/execution", { replace: true });
            } else {
                navigate("/dashboard", { replace: true });
            }
        }
        catch (submitError) {
            setError(submitError.message || "Login failed. Please try again.");
        }
        finally {
            setIsSubmitting(false);
        }
    };

    const handleForgotPassword = async (event) => {
        event.preventDefault();

        if (isSubmitting || !userName) {
            if (!userName) setError("Please enter your email or username.");
            return;
        }

        setError("");
        setForgotPasswordSuccess("");
        setIsSubmitting(true);
        try {
            const finalUsername = userName.replace(/@mykcpl\.com$/, "").trim();
            const response = await authService.forgotPassword(finalUsername);
            setForgotPasswordSuccess(response?.message || "Password reset instructions sent successfully.");
        }
        catch (submitError) {
            setError(submitError.message || "Failed to initiate password reset.");
        }
        finally {
            setIsSubmitting(false);
        }
    };

    const loginIssueText = (<Typography component="div" sx={{ fontSize: 14, color: textColor }}>
      Do you have a login issue ? Call <Box component="span" sx={{ fontWeight: 600 }}>080-23571795</Box> .
    </Typography>);

    return (<Box sx={{
            position: "relative",
            height: "100vh",
            overflow: "hidden",
            bgcolor: "rgb(250, 251, 252)",
            color: textColor,
            fontSize: 14,
            letterSpacing: "-0.05px",
            "& .MuiTypography-root, & .MuiInputBase-root, & .MuiInputLabel-root": {
                letterSpacing: "-0.05px",
            },
        }}>
      <LoginNavbar />

      <Box aria-hidden="true" sx={{
            height: "100vh",
            width: "100%",
            backgroundImage: `url(${bgImage})`,
            backgroundRepeat: "no-repeat",
            backgroundSize: { xs: "contain", md: "1200px 1000px" },
            backgroundPosition: "center center",
            filter: "blur(4px)",
            opacity: 0.09,
        }}/>

      <Box component="main" sx={{
            position: "absolute",
            inset: 0,
            zIndex: 2,
            overflowY: "auto",
            // 50px bottom gap plus the scrollbar track the original layout reserves.
            pb: "62px",
        }}>
        <Box sx={{
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            px: 2,
        }}>
          <Box sx={{
            display: "flex",
            flexDirection: "column",
            px: { xs: 3, md: "135px" },
            py: { xs: 4, md: "60px" },
            boxShadow: fieldShadow,
            borderRadius: "16px",
        }}>
            {error ? <Alert severity="error" sx={{ width: "100%", fontSize: "0.98rem", fontWeight: 500 }}>{error}</Alert> : null}
            <Stack direction="row" alignItems="center" sx={{ my: "14px" }}>
              <LockRoundedIcon sx={{ color: accentColor, height: 32, width: 26 }}/>
              <Typography component="span" sx={{ fontSize: "16px", fontWeight: 600, lineHeight: 1.3, color: textColor }}>
                HIGH SECURED LOGIN
              </Typography>
            </Stack>

            {isForgotPassword ? (<Box component="form" noValidate onSubmit={handleForgotPassword} sx={{ mt: 1, width: { xs: "100%", sm: 350 } }}>
                <Stack>
                  <Typography sx={{ fontSize: "30px", fontWeight: 700, color: "rgba(41, 39, 49, 1)", fontFamily: "sans-serif", my: "14px" }}>
                    Find Your Account
                  </Typography>
                  {forgotPasswordSuccess ? <Alert severity="success">{forgotPasswordSuccess}</Alert> : null}
                  <TextField fullWidth autoFocus value={userName} onChange={(event) => setUserName(event.target.value)} label="Email id" placeholder="Enter your email id" autoComplete="off" InputProps={{
                endAdornment: (<InputAdornment position="end">
                        <Typography variant="body2" color="text.secondary">
                          @mykcpl.com
                        </Typography>
                      </InputAdornment>),
            }} sx={{ ...shadowFieldSx, mt: "22px" }}/>
                  <Button type="submit" disabled={isSubmitting} fullWidth variant="contained" disableElevation={false} sx={submitButtonSx}>
                    {isSubmitting ? "Submitting..." : "Submit"}
                  </Button>
                  {loginIssueText}
                  <Link component="button" type="button" onClick={() => {
                setIsForgotPassword(false);
                setError("");
                setForgotPasswordSuccess("");
            }} sx={{ ...linkSx, mt: 2 }}>
                    Back to Login
                  </Link>
                </Stack>
              </Box>) : (<Box component="form" noValidate onSubmit={handleSubmit} sx={{ mt: 1, width: { xs: "100%", sm: 350 } }}>
                <Stack>
                  <TextField fullWidth autoFocus value={userName} onChange={(event) => setUserName(event.target.value)} label="User ID" placeholder="Enter your username" autoComplete="off" sx={{ ...fieldSx, mt: "22px" }}/>
                  <TextField fullWidth type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} label="Password" placeholder="Enter your password" InputProps={{
                endAdornment: (<InputAdornment position="end">
                        <IconButton aria-label={showPassword ? "hide visibility" : "show visibility"} onClick={() => setShowPassword((prev) => !prev)} onMouseDown={(event) => event.preventDefault()} edge="end">
                          {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                        </IconButton>
                      </InputAdornment>),
            }} sx={{ ...shadowFieldSx, mt: "32px" }}/>
                  <Link component="button" type="button" onClick={() => {
                setIsForgotPassword(true);
                setError("");
            }} sx={{ ...linkSx, mt: "22px" }}>
                    Forgot password?
                  </Link>
                  <Button type="submit" disabled={isSubmitting} fullWidth variant="contained" disableElevation={false} sx={submitButtonSx}>
                    {isSubmitting ? "Logging In…" : "Login"}
                  </Button>
                  {loginIssueText}
                </Stack>
              </Box>)}
          </Box>
        </Box>

        <Grid container component="section" sx={{ mt: "-100px", pb: "50px", bgcolor: "#e7e2e0" }}>
          {infoColumns.map((column) => (<Grid item xs={12} sm={6} md={3} key={column.title} sx={{ pl: column.pl, pr: { xs: "25px", md: 0 } }}>
              <Typography component="h5" sx={{ my: "22px", fontSize: 16, fontWeight: 600, lineHeight: 1.25, color: headingColor }}>
                {column.title}
              </Typography>
              <Box sx={{ textAlign: "start", fontSize: 14, color: textColor }}>{column.body}</Box>
            </Grid>))}
        </Grid>
      </Box>

      <Box component="footer" sx={{
            position: "absolute",
            bottom: 0,
            left: 0,
            width: "100%",
            height: footerHeight,
            zIndex: 22,
            bgcolor: "#eeeeee",
            p: "22px",
            display: "flex",
            justifyContent: "space-between",
        }}>
        <Typography sx={{ fontSize: 14, fontWeight: 600, lineHeight: "20px", color: "rgb(84, 110, 122)" }}>
          Copyright© 2023 KCPL | All Rights Reserved.
        </Typography>
        <Typography sx={{ fontSize: 14, fontWeight: 600, lineHeight: "20px", color: "rgb(84, 110, 122)" }}>
          Disclaimer | Privacy Policy
        </Typography>
      </Box>
    </Box>);
};
