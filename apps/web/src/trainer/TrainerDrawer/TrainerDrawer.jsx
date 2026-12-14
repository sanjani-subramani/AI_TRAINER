import AssessmentRoundedIcon from "@mui/icons-material/AssessmentRounded";
import CloseFullscreenRoundedIcon from "@mui/icons-material/CloseFullscreenRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import FullscreenExitRoundedIcon from "@mui/icons-material/FullscreenExitRounded";
import FullscreenRoundedIcon from "@mui/icons-material/FullscreenRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import HeadsetMicRoundedIcon from "@mui/icons-material/HeadsetMicRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import RecordVoiceOverRoundedIcon from "@mui/icons-material/RecordVoiceOverRounded";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import {
  Alert, Box, Button, Chip, Dialog, Fab, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Menu, MenuItem,
  Snackbar, Stack, Tab, Tabs, Tooltip, Typography, useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { authService } from "../../services/auth/authService";
import { trainerService } from "../../services/trainer/trainerService";
import { viewSandbox } from "../../services/trainer/viewSandbox";
import { userStore } from "../../stores/userStore";
import { TourOverlay } from "../TourOverlay";
import { CoachDock } from "../Workspace/CoachDock";
import { coachState } from "../Workspace/missionState";
import { AssessmentView } from "../Workspace/views/AssessmentView";
import { HomeView } from "../Workspace/views/HomeView";
import { MissionsView } from "../Workspace/views/MissionsView";
import { RoleplayView } from "../Workspace/views/RoleplayView";
import { StaffView } from "../Workspace/views/StaffView";
import { TutorView } from "../Workspace/views/TutorView";

const HIDDEN_ROUTES = ["/login", "/auth/email-confirmation"];

const NAV = [
  { view: "home", label: "Home", icon: HomeRoundedIcon },
  { view: "tutor", label: "Voice Tutor", icon: RecordVoiceOverRoundedIcon },
  { view: "roleplay", label: "Customer Roleplay", icon: HeadsetMicRoundedIcon },
  { view: "missions", label: "Do it while I watch", icon: VisibilityRoundedIcon },
  { view: "assessment", label: "My training plan", icon: AssessmentRoundedIcon },
];

/**
 * TRAINING CLONE ONLY: the AI Trainer, mounted once in the shared Layout so it is on every page.
 * Three modes: closed (a launcher button), workspace (a large, resizable or full-screen window with Home, Voice
 * Tutor, Customer Roleplay, missions and the training plan) and coach (a small docked panel that watches the
 * trainee work on the real CRM screens). The CRM screens themselves are not changed.
 */
export const TrainerDrawer = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const theme = useTheme();
  const narrow = useMediaQuery(theme.breakpoints.down("md"));
  const saved = coachState.get();
  const [mode, setMode] = useState(saved.mode || "closed"); // closed | workspace | coach
  const [view, setView] = useState({ name: saved.view || "home" });
  const [missionId, setMissionId] = useState(saved.missionId || null);
  const [side, setSide] = useState(saved.side || "left"); // left: the CRM keeps its key buttons on the right
  const [full, setFull] = useState(Boolean(saved.full));
  const [overview, setOverview] = useState(null);
  const [roleMenu, setRoleMenu] = useState(null);
  const [tour, setTour] = useState(null);
  const [pendingTour, setPendingTour] = useState(null);
  const [toast, setToast] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const loggedIn = authService.isAuthenticated();
  const hidden = !loggedIn || HIDDEN_ROUTES.includes(location.pathname);
  const viewing = viewSandbox.get();

  const showError = useCallback((message) => setToast({ severity: "error", message }), []);

  useEffect(() => {
    coachState.set({ mode, view: view.name, missionId, side, full });
  }, [mode, view.name, missionId, side, full]);

  // Logged out (or on the login page): forget the coach, so the next login starts clean.
  useEffect(() => {
    if (!loggedIn) {
      coachState.clear();
      setMode("closed");
      setMissionId(null);
      setOverview(null);
    }
  }, [loggedIn]);

  const loadOverview = useCallback(async () => {
    try {
      setOverview(await trainerService.overview());
    } catch (err) {
      showError(err.message);
    }
  }, [showError]);

  useEffect(() => {
    if (mode !== "closed" && !hidden && !overview) loadOverview();
  }, [mode, hidden, overview, loadOverview]);

  // A tour for another page: go there first, then start it once the page is shown.
  useEffect(() => {
    if (!pendingTour || pendingTour.route !== location.pathname) return undefined;
    const timer = setTimeout(() => {
      setTour(pendingTour);
      setPendingTour(null);
    }, 600);
    return () => clearTimeout(timer);
  }, [pendingTour, location.pathname]);

  const go = (name, extra = {}) => {
    setView({ name, ...extra });
    setMode("workspace");
  };

  const startTour = async (tourId) => {
    try {
      const all = await trainerService.tours();
      const found = all.find((t) => t.id === tourId);
      if (!found) return;
      setMode(missionId ? "coach" : "closed");
      if (found.route && found.route !== location.pathname && !found.route.includes(":")) {
        setPendingTour(found);
        navigate(found.route);
      } else {
        setTour(found);
      }
    } catch (err) {
      showError(err.message);
    }
  };

  const finishTour = async (t) => {
    setTour(null);
    try {
      await trainerService.completeTour(t.id);
    } catch (err) {
      showError(err.message);
    }
  };

  const applyLogin = (res) => {
    const profile = { ...(authService.getProfile() || {}), role: res.role };
    authService.setToken(res.token);
    authService.setProfile(profile);
    authService.setPermissions(res.permissions);
    userStore.setProfile(profile);
    userStore.setPermissions(res.permissions);
  };

  const practiseAs = async (role) => {
    setRoleMenu(null);
    try {
      applyLogin(await trainerService.setPracticeRole(role));
      window.location.reload();
    } catch (err) {
      showError(err.message);
    }
  };

  /** One action: switch role if the mission needs it, start it, dock the coach and open the mission's page. */
  const startMission = async (m) => {
    if (viewing) {
      showError("You are viewing a trainee's practice data (read-only). Stop viewing to practise yourself.");
      return;
    }
    try {
      const switching = overview?.trainingRole === "trainee" && m.practiceRole && m.practiceRole !== overview?.practiceRole;
      if (switching) applyLogin(await trainerService.setPracticeRole(m.practiceRole));
      await trainerService.startTask(m.id);
      const route = m.route && !m.route.includes(":") ? m.route : null;
      coachState.set({ mode: "coach", missionId: m.id });
      if (switching) {
        window.location.assign(route || location.pathname);
        return;
      }
      setMissionId(m.id);
      setMode("coach");
      if (route && route !== location.pathname) navigate(route);
    } catch (err) {
      showError(err.message);
    }
  };

  const onNext = (next) => {
    if (next.kind === "assessment") go("assessment", { diagnostic: Date.now() });
    else if (next.kind === "lesson") go("assessment", next.lessonId ? { lessonId: next.lessonId } : { retest: next.topic });
    else if (next.kind === "mission") go("missions", { missionId: next.missionId });
    else go(next.kind);
  };

  const resetSandbox = async () => {
    try {
      await trainerService.resetSandbox();
      if (overview?.trainingRole === "trainee") applyLogin(await trainerService.setPracticeRole("Telecaller"));
      window.location.reload();
    } catch (err) {
      showError(err.message);
    }
  };

  const viewTraineeSandbox = (sandbox, userName) => {
    if (!sandbox) return;
    viewSandbox.set(sandbox, userName);
    coachState.set({ mode: "closed" });
    window.location.assign("/dashboard");
  };

  const isStaff = ["supervisor", "admin"].includes(overview?.trainingRole);
  const nav = isStaff ? [...NAV, { view: "staff", label: "Trainees & content", icon: GroupsRoundedIcon }] : NAV;

  if (hidden) return null;

  const body = () => {
    switch (view.name) {
      case "tutor": return <TutorView route={location.pathname} />;
      case "roleplay": return <RoleplayView />;
      case "missions":
        return (
          <MissionsView key={view.missionId || "list"} practiceRole={overview?.practiceRole} openId={view.missionId}
            onStartMission={startMission} onTour={startTour} onReset={resetSandbox} readOnly={Boolean(viewing)}
            onError={showError}
            onDownload={(name) => trainerService.downloadPracticeFile(name).catch((e) => showError(e.message))} />
        );
      case "assessment":
        return (
          <AssessmentView key={`${view.lessonId || ""}${view.retest || ""}${view.diagnostic || ""}`}
            openLesson={view.lessonId} openTopicRetest={view.retest} startDiagnostic={view.diagnostic} onError={showError} />
        );
      case "staff":
        return isStaff ? (
          <StaffView isAdmin={overview?.trainingRole === "admin"} onError={showError} onViewSandbox={viewTraineeSandbox} />
        ) : null;
      default:
        return <HomeView onGo={(name) => go(name)} onNext={onNext} refreshKey={refreshKey} />;
    }
  };

  return (
    <>
      {mode === "closed" ? (
        <Fab variant="extended" color="primary" aria-label="Open the AI Trainer" data-testid="trainer-fab"
          onClick={() => { setRefreshKey((k) => k + 1); setMode("workspace"); }}
          sx={{ position: "fixed", right: 20, bottom: 20, zIndex: 1250, textTransform: "none", fontWeight: 700 }}>
          <SchoolRoundedIcon sx={{ mr: 1 }} />
          AI Trainer
        </Fab>
      ) : null}

      {mode === "coach" ? (
        <CoachDock key={missionId || "free"} missionId={missionId} practiceRole={overview?.practiceRole}
          route={location.pathname} side={side} onSide={() => setSide((s) => (s === "left" ? "right" : "left"))}
          onExpand={() => { setView({ name: missionId ? "missions" : "home", missionId }); setMode("workspace"); }}
          onClose={() => { setMissionId(null); setMode("closed"); }}
          onTour={startTour} onStartMission={startMission} />
      ) : null}

      <Dialog open={mode === "workspace"} onClose={() => setMode("closed")} fullScreen={full || narrow} maxWidth={false}
        aria-labelledby="trainer-title"
        PaperProps={{
          "data-testid": "trainer-drawer",
          sx: full || narrow ? { display: "flex", flexDirection: "column" } : {
            width: "min(1140px, 94vw)", height: "min(880px, 90vh)", maxWidth: "98vw", maxHeight: "96vh",
            minWidth: 420, minHeight: 440, resize: "both", overflow: "hidden", display: "flex", flexDirection: "column",
            borderRadius: 3,
          },
        }}>
        <Stack direction="row" alignItems="center" spacing={1}
          sx={{ px: 2, py: 1.25, borderBottom: 1, borderColor: "divider", bgcolor: "background.paper" }}>
          <Box sx={{ p: 0.75, borderRadius: 2, bgcolor: "#fff1e8", color: "secondary.main", display: "flex" }}>
            <SchoolRoundedIcon />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography id="trainer-title" variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2 }}>AI Trainer</Typography>
            <Typography variant="caption" color="text.secondary" noWrap component="div">
              {overview?.displayName || "Loading…"} · practice data only
            </Typography>
          </Box>
          {viewing ? (
            <Chip color="info" label={`Viewing ${viewing.userName}'s data`} onDelete={() => { viewSandbox.clear(); window.location.reload(); }}
              deleteIcon={<Tooltip title="Stop viewing"><CloseRoundedIcon /></Tooltip>} />
          ) : null}
          {overview?.trainingRole === "trainee" && !viewing ? (
            <>
              <Tooltip title="The CRM screens you see follow this practice role">
                <Chip variant="outlined" label={`Practising as ${overview.practiceRole}`} onClick={(e) => setRoleMenu(e.currentTarget)}
                  aria-haspopup="menu" data-testid="practice-role" />
              </Tooltip>
              <Menu anchorEl={roleMenu} open={Boolean(roleMenu)} onClose={() => setRoleMenu(null)}>
                {(overview.practiceRoles || []).map((r) => (
                  <MenuItem key={r} selected={r === overview.practiceRole} onClick={() => practiseAs(r)}>Practise as {r}</MenuItem>
                ))}
              </Menu>
            </>
          ) : null}
          <Tooltip title="Coach mode: a small coach in the corner while you work">
            <Button size="small" startIcon={<CloseFullscreenRoundedIcon />} onClick={() => setMode("coach")}
              sx={{ display: { xs: "none", sm: "inline-flex" } }} data-testid="dock-coach">
              Coach mode
            </Button>
          </Tooltip>
          {!narrow ? (
            <Tooltip title={full ? "Exit full screen" : "Full screen"}>
              <IconButton onClick={() => setFull((f) => !f)} aria-label={full ? "Exit full screen" : "Full screen"}>
                {full ? <FullscreenExitRoundedIcon /> : <FullscreenRoundedIcon />}
              </IconButton>
            </Tooltip>
          ) : null}
          <Tooltip title="Close (Esc)">
            <IconButton aria-label="Close the AI Trainer" onClick={() => setMode("closed")}><CloseRoundedIcon /></IconButton>
          </Tooltip>
        </Stack>

        {narrow ? (
          <Tabs value={view.name} onChange={(_, v) => setView({ name: v })} variant="scrollable" aria-label="Trainer sections"
            sx={{ borderBottom: 1, borderColor: "divider" }}>
            {nav.map((n) => <Tab key={n.view} value={n.view} label={n.label} sx={{ textTransform: "none" }} />)}
          </Tabs>
        ) : null}

        <Box sx={{ display: "flex", flex: 1, minHeight: 0 }}>
          {!narrow ? (
            <Box component="nav" aria-label="Trainer sections" sx={{ width: 220, flexShrink: 0, borderRight: 1, borderColor: "divider",
              bgcolor: "#fafbfc", py: 1 }}>
              <List dense>
                {nav.map((n) => (
                  <ListItemButton key={n.view} selected={view.name === n.view} onClick={() => setView({ name: n.view })}
                    data-testid={`nav-${n.view}`} aria-current={view.name === n.view ? "page" : undefined}
                    sx={{ mx: 1, borderRadius: 2, mb: 0.25, "&.Mui-selected": { bgcolor: "#e8f1fb", color: "primary.main" } }}>
                    <ListItemIcon sx={{ minWidth: 34, color: "inherit" }}><n.icon fontSize="small" /></ListItemIcon>
                    <ListItemText primary={n.label} primaryTypographyProps={{ fontWeight: 600, fontSize: 14 }} />
                  </ListItemButton>
                ))}
              </List>
            </Box>
          ) : null}
          <Box component="main" sx={{ flex: 1, overflowY: "auto", p: { xs: 2, md: 3 }, minWidth: 0 }}>
            {body()}
          </Box>
        </Box>
      </Dialog>

      <TourOverlay key={tour?.id} tour={tour} onClose={() => setTour(null)} onFinish={finishTour} />
      <Snackbar open={Boolean(toast)} autoHideDuration={6000} onClose={() => setToast(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}>
        {toast ? <Alert severity={toast.severity} onClose={() => setToast(null)}>{toast.message}</Alert> : undefined}
      </Snackbar>
    </>
  );
};
