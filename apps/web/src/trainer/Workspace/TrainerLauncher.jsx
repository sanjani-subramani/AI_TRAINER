import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import { Box, ButtonBase, Tooltip } from "@mui/material";
import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";

const KEY = "trainer.launcher";
const SIZE = 52;
const DEFAULT = { side: "right", top: 62 };

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const loadPos = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    return { side: saved.side === "left" ? "left" : "right", top: clamp(Number(saved.top) || DEFAULT.top, 10, 90) };
  } catch {
    return DEFAULT;
  }
};

/**
 * TRAINING CLONE ONLY: the AI Trainer launcher. A small tab tucked against the side of the screen (not a corner, where
 * Save buttons and pagination live). It shows its label on hover or focus, can be dragged anywhere along the left or
 * right edge (the place is remembered), and opens with a click, Enter or Alt+T.
 */
export const TrainerLauncher = ({ onOpen }) => {
  const [pos, setPos] = useState(loadPos);
  const [drag, setDrag] = useState(null);
  const [hover, setHover] = useState(false);
  const [intro, setIntro] = useState(true);
  const justDragged = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => setIntro(false), 3500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey && e.code === "KeyT") {
        e.preventDefault();
        onOpen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onOpen]);

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDrag({ x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false });
  };

  const onPointerMove = (e) => {
    if (!drag) return;
    const moved = drag.moved || Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) > 6;
    setDrag({ ...drag, x: e.clientX, y: e.clientY, moved });
  };

  const onPointerUp = (e) => {
    if (!drag) return;
    if (drag.moved) {
      justDragged.current = true;
      const next = {
        side: e.clientX < window.innerWidth / 2 ? "left" : "right",
        top: Math.round(clamp((e.clientY / window.innerHeight) * 100, 10, 90)),
      };
      setPos(next);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: keep it for this visit */ }
    }
    setDrag(null);
  };

  const onClick = () => {
    if (justDragged.current) {
      justDragged.current = false;
      return;
    }
    onOpen();
  };

  const dragging = Boolean(drag?.moved);
  const expanded = (hover || intro) && !dragging;
  const right = pos.side === "right";
  const place = dragging
    ? { left: drag.x - SIZE / 2, top: drag.y - SIZE / 2, borderRadius: `${SIZE / 2}px` }
    : {
      [pos.side]: 0, top: `${pos.top}%`, transform: "translateY(-50%)",
      borderRadius: right ? `${SIZE / 2}px 0 0 ${SIZE / 2}px` : `0 ${SIZE / 2}px ${SIZE / 2}px 0`,
    };

  return (
    <Tooltip title="Click or press Alt+T to open. Drag to move." placement={right ? "left" : "right"}
      disableHoverListener={dragging} enterDelay={600}>
      <ButtonBase data-testid="trainer-fab" aria-label="Open the AI Trainer (Alt+T). Drag to move it."
        onClick={onClick} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
        onPointerCancel={() => setDrag(null)}
        onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)} onBlur={() => setHover(false)}
        sx={{
          position: "fixed", zIndex: 1250, height: SIZE, maxWidth: expanded ? 190 : SIZE, overflow: "hidden",
          display: "flex", flexDirection: right ? "row" : "row-reverse", alignItems: "center", justifyContent: "flex-start",
          color: "#fff", background: "linear-gradient(135deg, #1574d4 0%, #0b5cab 55%, #08427c 100%)",
          boxShadow: expanded ? "0 10px 28px rgba(11, 92, 171, 0.45)" : "0 4px 14px rgba(11, 92, 171, 0.30)",
          opacity: expanded || dragging ? 1 : 0.9, cursor: dragging ? "grabbing" : "pointer", touchAction: "none",
          userSelect: "none",
          transition: dragging ? "none" : "max-width .25s ease, box-shadow .2s ease, opacity .2s ease",
          "&:focus-visible": { outline: "3px solid #ff6b1a", outlineOffset: 2 },
          ...place,
        }}>
        <Box sx={{ width: SIZE, height: SIZE, flexShrink: 0, display: "grid", placeItems: "center", position: "relative" }}>
          <AutoAwesomeRoundedIcon sx={{ fontSize: 24 }} />
          <Box aria-hidden sx={{
            position: "absolute", top: 11, right: 11, width: 9, height: 9, borderRadius: "50%", bgcolor: "#ff6b1a",
            boxShadow: "0 0 0 2px #0b5cab",
          }} />
        </Box>
        <Box component="span" sx={{
          whiteSpace: "nowrap", fontWeight: 700, fontSize: 14, letterSpacing: 0.2,
          pr: right ? 2.25 : 0, pl: right ? 0 : 2.25, opacity: expanded ? 1 : 0, transition: "opacity .2s ease",
        }}>
          AI Trainer
        </Box>
      </ButtonBase>
    </Tooltip>
  );
};

TrainerLauncher.propTypes = { onOpen: PropTypes.func.isRequired };

export default TrainerLauncher;
