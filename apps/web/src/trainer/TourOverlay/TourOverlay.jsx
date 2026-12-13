import { Box, Button, Paper, Typography } from "@mui/material";
import PropTypes from "prop-types";
import { useEffect, useLayoutEffect, useState } from "react";

const PAD = 6;
const BRAND = "#FF4A00";
const DIM = "rgba(17,24,39,.55)";

// Four dim panels around the highlighted element (more reliable than a huge box-shadow).
const dimPanels = (rect) => {
  const top = Math.max(0, rect.top - PAD);
  const bottom = rect.bottom + PAD;
  const left = Math.max(0, rect.left - PAD);
  const right = rect.right + PAD;
  return [
    { key: "top", sx: { top: 0, left: 0, right: 0, height: top } },
    { key: "bottom", sx: { top: bottom, left: 0, right: 0, bottom: 0 } },
    { key: "left", sx: { top, left: 0, width: left, height: bottom - top } },
    { key: "right", sx: { top, left: right, right: 0, height: bottom - top } },
  ];
};

/** Guided tour: highlights the elements marked data-tour="..." one by one and explains them. */
export const TourOverlay = ({ tour, onClose, onFinish }) => {
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState(null);
  const current = tour?.steps?.[step];

  useLayoutEffect(() => {
    if (!current) return undefined;
    let timer;
    const find = () => {
      const el = document.querySelector(`[data-tour="${current.target}"]`);
      if (el) {
        el.scrollIntoView?.({ block: "center", behavior: "smooth" });
        timer = setTimeout(() => setRect(el.getBoundingClientRect()), 250);
      } else {
        setRect(null);
      }
    };
    find();
    window.addEventListener("resize", find);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", find);
    };
  }, [current]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!tour || !current) return null;
  const last = step === tour.steps.length - 1;
  const top = rect ? Math.min(window.innerHeight - 230, rect.bottom + 12) : window.innerHeight / 2 - 100;
  const left = rect ? Math.max(12, Math.min(window.innerWidth - 372, rect.left)) : window.innerWidth / 2 - 180;

  return (
    <Box sx={{ position: "fixed", inset: 0, zIndex: 1500, pointerEvents: "none" }} data-testid="tour-overlay">
      {rect ? (
        <>
          {dimPanels(rect).map((panel) => (
            <Box key={panel.key} sx={{ position: "fixed", bgcolor: DIM, ...panel.sx }} />
          ))}
          <Box
            sx={{
              position: "fixed",
              top: rect.top - PAD,
              left: rect.left - PAD,
              width: rect.width + PAD * 2,
              height: rect.height + PAD * 2,
              borderRadius: 2,
              outline: `3px solid ${BRAND}`,
              transition: "all .25s",
            }}
          />
        </>
      ) : (
        <Box sx={{ position: "fixed", inset: 0, bgcolor: DIM }} />
      )}
      <Paper
        elevation={8}
        role="dialog"
        aria-label="Guided tour"
        sx={{ position: "fixed", top, left, width: 360, p: 2, pointerEvents: "auto", borderTop: `4px solid ${BRAND}` }}
      >
        <Typography variant="caption" color="text.secondary">
          {tour.title} · {step + 1}/{tour.steps.length}
        </Typography>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{current.title}</Typography>
        <Typography variant="body2" sx={{ mt: 0.5 }}>{current.text}</Typography>
        {!rect ? (
          <Typography variant="caption" color="warning.main" component="p" sx={{ mt: 1 }}>
            {current.optional
              ? "Open the form first to see this part."
              : "This part is not on the screen right now."}
          </Typography>
        ) : null}
        <Box sx={{ display: "flex", gap: 1, mt: 2 }}>
          <Button size="small" onClick={onClose} sx={{ mr: "auto" }}>Close</Button>
          <Button size="small" variant="outlined" disabled={step === 0} onClick={() => setStep(step - 1)}>
            Back
          </Button>
          <Button
            size="small"
            variant="contained"
            data-testid="tour-next"
            onClick={() => (last ? onFinish(tour) : setStep(step + 1))}
          >
            {last ? "Finish" : "Next"}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
};

TourOverlay.propTypes = {
  tour: PropTypes.shape({ title: PropTypes.string, steps: PropTypes.arrayOf(PropTypes.object) }),
  onClose: PropTypes.func.isRequired,
  onFinish: PropTypes.func.isRequired,
};
