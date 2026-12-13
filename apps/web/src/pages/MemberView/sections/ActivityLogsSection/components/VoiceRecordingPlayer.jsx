import MoreVertIcon from "@mui/icons-material/MoreVert";
import PauseIcon from "@mui/icons-material/Pause";
import PhoneIcon from "@mui/icons-material/Phone";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import VolumeOffIcon from "@mui/icons-material/VolumeOff";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import {
  Box,
  IconButton,
  Menu,
  MenuItem,
  Popover,
  Slider,
  Stack,
  Typography,
} from "@mui/material";
import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";

const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
};

export const VoiceRecordingPlayer = ({
  audioSrc,
  duration = 408, // 6:48 in seconds
  timestamp = "06/21 - 12:07 PM",
  employeeName = "Employee Name",
  employeeId = "Employee ID",
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(13); // Default 0:13
  const [volume, setVolume] = useState(80);
  const [isMuted, setIsMuted] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [volumeAnchor, setVolumeAnchor] = useState(null);
  const audioRef = useRef(null);

  useEffect(() => {
    let interval;
    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentTime((prev) => {
          if (prev >= duration) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, duration]);

  const handlePlayPause = () => {
    setIsPlaying((prev) => !prev);
  };

  const handleSeek = (_, newValue) => {
    setCurrentTime(newValue);
  };

  const handleToggleMute = () => {
    setIsMuted((prev) => !prev);
  };

  const handleDownload = () => {
    setMenuAnchor(null);
    if (audioSrc) {
      const link = document.createElement("a");
      link.href = audioSrc;
      link.download = `recording_${timestamp.replace(/[^a-zA-Z0-9]/g, "_")}.mp3`;
      link.click();
    }
  };

  return (
    <Box
      sx={{
        bgcolor: "#F9FAFB",
        borderRadius: 2,
        p: 2,
        border: "1px solid #E5E7EB",
        my: 1.5,
      }}
    >
      {/* Attribution Header */}
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 1.5 }}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <PhoneIcon sx={{ fontSize: 16, color: "#6B7280" }} />
          <Typography variant="caption" sx={{ color: "#374151", fontWeight: 600 }}>
            Call: {timestamp}
          </Typography>
        </Stack>

        <Typography variant="caption" sx={{ color: "#6B7280" }}>
          {employeeName} | {employeeId}
        </Typography>
      </Stack>

      {/* Audio Player Controls */}
      <Stack direction="row" spacing={2} alignItems="center">
        <IconButton
          onClick={handlePlayPause}
          aria-label={isPlaying ? "pause audio" : "play audio"}
          sx={{
            bgcolor: "#111827",
            color: "#FFFFFF",
            width: 36,
            height: 36,
            "&:hover": { bgcolor: "#1F2937" },
          }}
        >
          {isPlaying ? (
            <PauseIcon sx={{ fontSize: 20 }} />
          ) : (
            <PlayArrowIcon sx={{ fontSize: 20 }} />
          )}
        </IconButton>

        <Typography
          variant="caption"
          sx={{
            fontSize: "12px",
            color: "#4B5563",
            fontWeight: 500,
            minWidth: 70,
          }}
        >
          {formatTime(currentTime)} / {formatTime(duration)}
        </Typography>

        <Slider
          size="small"
          value={currentTime}
          min={0}
          max={duration}
          onChange={handleSeek}
          aria-label="audio seek bar"
          sx={{
            color: "#4B5563",
            height: 4,
            "& .MuiSlider-thumb": {
              width: 12,
              height: 12,
              "&:hover, &.Mui-focusVisible": {
                boxShadow: "0 0 0 6px rgba(75, 85, 99, 0.16)",
              },
            },
            "& .MuiSlider-rail": {
              bgcolor: "#D1D5DB",
            },
          }}
        />

        <IconButton
          size="small"
          onClick={(e) => setVolumeAnchor(e.currentTarget)}
          aria-label="volume control"
          sx={{ color: "#4B5563" }}
        >
          {isMuted || volume === 0 ? (
            <VolumeOffIcon sx={{ fontSize: 20 }} />
          ) : (
            <VolumeUpIcon sx={{ fontSize: 20 }} />
          )}
        </IconButton>

        <Popover
          open={Boolean(volumeAnchor)}
          anchorEl={volumeAnchor}
          onClose={() => setVolumeAnchor(null)}
          anchorOrigin={{ vertical: "top", horizontal: "center" }}
          transformOrigin={{ vertical: "bottom", horizontal: "center" }}
        >
          <Box sx={{ width: 120, px: 2, py: 1.5 }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <IconButton size="small" onClick={handleToggleMute}>
                {isMuted ? (
                  <VolumeOffIcon sx={{ fontSize: 16 }} />
                ) : (
                  <VolumeUpIcon sx={{ fontSize: 16 }} />
                )}
              </IconButton>
              <Slider
                size="small"
                value={isMuted ? 0 : volume}
                min={0}
                max={100}
                onChange={(_, v) => {
                  setVolume(v);
                  if (isMuted) setIsMuted(false);
                }}
                aria-label="volume slider"
              />
            </Stack>
          </Box>
        </Popover>

        <IconButton
          size="small"
          onClick={(e) => setMenuAnchor(e.currentTarget)}
          aria-label="more audio options"
          sx={{ color: "#4B5563" }}
        >
          <MoreVertIcon sx={{ fontSize: 20 }} />
        </IconButton>

        <Menu
          anchorEl={menuAnchor}
          open={Boolean(menuAnchor)}
          onClose={() => setMenuAnchor(null)}
        >
          <MenuItem onClick={handleDownload}>Download Audio</MenuItem>
        </Menu>
      </Stack>
    </Box>
  );
};

VoiceRecordingPlayer.propTypes = {
  audioSrc: PropTypes.string,
  duration: PropTypes.number,
  timestamp: PropTypes.string,
  employeeName: PropTypes.string,
  employeeId: PropTypes.string,
};

export default VoiceRecordingPlayer;
