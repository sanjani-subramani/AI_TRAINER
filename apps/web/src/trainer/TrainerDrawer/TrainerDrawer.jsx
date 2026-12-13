import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SchoolRoundedIcon from "@mui/icons-material/SchoolRounded";
import { Alert, Box, Drawer, Fab, IconButton, Snackbar, Tab, Tabs, Typography } from "@mui/material";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { authService } from "../../services/auth/authService";
import { trainerService } from "../../services/trainer/trainerService";
import { viewSandbox } from "../../services/trainer/viewSandbox";
import { userStore } from "../../stores/userStore";
import { TourOverlay } from "../TourOverlay";
import { AskSection } from "./sections/AskSection";
import { CallToLessonSection } from "./sections/CallToLessonSection";
import { ContentSection } from "./sections/ContentSection";
import { LearnSection } from "./sections/LearnSection";
import { ProgressSection } from "./sections/ProgressSection";
import { ThisPageSection } from "./sections/ThisPageSection";
import { TraineesSection } from "./sections/TraineesSection";

const HIDDEN_ROUTES = ["/login", "/auth/email-confirmation"];

/**
 * TRAINING CLONE ONLY: the AI Trainer drawer, mounted once in the shared Layout so it is on every page.
 * It knows the current route and offers that page's tours and tasks, lessons, quiz, Ask the Trainer and
 * readiness; supervisors and admins also get trainee sign-off and content approval.
 */
export const TrainerDrawer = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("page");
  const [overview, setOverview] = useState(null);
  const [context, setContext] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [tour, setTour] = useState(null);
  const [pendingTour, setPendingTour] = useState(null);
  const [toast, setToast] = useState(null);
  const loggedIn = authService.isAuthenticated();
  const hidden = !loggedIn || HIDDEN_ROUTES.includes(location.pathname);
  const viewing = viewSandbox.get();

  const showError = useCallback((message) => setToast({ severity: "error", message }), []);

  // Latest task state returned by Start / Check / Hint. A refresh that was already loading when the trainee pressed
  // one of them must not put the older state back (e.g. "Started" over a fresh "Passed").
  const latestTask = useRef({});

  const refresh = useCallback(async () => {
    const before = { ...latestTask.current };
    try {
      const [ov, ctx, list] = await Promise.all([
        trainerService.overview(),
        trainerService.context(location.pathname),
        trainerService.tasks(),
      ]);
      const newer = (t) => (latestTask.current[t.id] && latestTask.current[t.id] !== before[t.id]
        ? { ...t, ...latestTask.current[t.id] } : t);
      setOverview(ov);
      setContext(ctx ? { ...ctx, tasks: (ctx.tasks || []).map(newer) } : ctx);
      setTasks((list.tasks || []).map(newer));
    } catch (err) {
      showError(err.message);
    }
  }, [location.pathname, showError]);

  useEffect(() => {
    if (open && !hidden) refresh();
  }, [open, hidden, refresh]);

  // A tour for another page: go there first, then start it once the page is shown.
  useEffect(() => {
    if (!pendingTour || pendingTour.route !== location.pathname) return undefined;
    const timer = setTimeout(() => {
      setTour(pendingTour);
      setPendingTour(null);
    }, 600);
    return () => clearTimeout(timer);
  }, [pendingTour, location.pathname]);

  const startTour = async (tourId) => {
    try {
      const all = await trainerService.tours();
      const found = all.find((t) => t.id === tourId);
      if (!found) return;
      setOpen(false);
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
    try {
      applyLogin(await trainerService.setPracticeRole(role));
      window.location.reload();
    } catch (err) {
      showError(err.message);
    }
  };

  const resetSandbox = async () => {
    try {
      await trainerService.resetSandbox();
      if (overview?.trainingRole === "trainee") {
        applyLogin(await trainerService.setPracticeRole("Telecaller"));
      }
      window.location.reload();
    } catch (err) {
      showError(err.message);
    }
  };

  const updateTask = (updated) => {
    latestTask.current = { ...latestTask.current, [updated.id]: updated };
    setTasks((list) => list.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)));
    setContext((ctx) => (ctx ? { ...ctx, tasks: ctx.tasks.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)) } : ctx));
  };

  const taskActions = {
    onStart: async (id) => {
      try {
        updateTask(await trainerService.startTask(id));
      } catch (err) {
        showError(err.message);
      }
    },
    onCheck: async (id, answer) => {
      try {
        const res = await trainerService.checkTask(id, answer);
        updateTask(res);
        setToast(res.passed
          ? { severity: "success", message: res.message || "Task passed. Well done!" }
          : { severity: "warning", message: "Not yet. Read the feedback under the task." });
      } catch (err) {
        showError(err.message);
      }
    },
    onHint: async (id) => {
      try {
        updateTask(await trainerService.hint(id));
      } catch (err) {
        showError(err.message);
      }
    },
    onTour: startTour,
  };

  const viewTraineeSandbox = (sandbox, userName) => {
    if (!sandbox) return;
    viewSandbox.set(sandbox, userName);
    window.location.assign("/dashboard");
  };

  const isStaff = ["supervisor", "admin"].includes(overview?.trainingRole);
  const tabs = useMemo(() => {
    const list = [
      { value: "page", label: "This page" },
      { value: "learn", label: "Learn" },
      { value: "ask", label: "Ask" },
      { value: "progress", label: "Progress" },
    ];
    if (isStaff) {
      list.push({ value: "trainees", label: "Trainees" }, { value: "content", label: "Content" },
        { value: "c2l", label: "Call → Lesson" });
    }
    return list;
  }, [isStaff]);

  if (hidden) return null;

  return (
    <>
      <Fab
        variant="extended"
        color="primary"
        aria-label="Open the AI Trainer"
        data-testid="trainer-fab"
        onClick={() => setOpen(true)}
        sx={{ position: "fixed", right: 20, bottom: 20, zIndex: 1250, textTransform: "none" }}
      >
        <SchoolRoundedIcon sx={{ mr: 1 }} />
        AI Trainer
      </Fab>
      <Drawer anchor="right" open={open} onClose={() => setOpen(false)}
        PaperProps={{ sx: { width: { xs: "100%", sm: 480 } }, "data-testid": "trainer-drawer" }}>
        <Box sx={{ px: 2, pt: 1.5, display: "flex", alignItems: "center" }}>
          <SchoolRoundedIcon color="primary" sx={{ mr: 1 }} />
          <Box sx={{ flex: 1 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>AI Trainer</Typography>
            <Typography variant="caption" color="text.secondary">
              {overview ? `${overview.displayName} · ${location.pathname}` : location.pathname}
            </Typography>
          </Box>
          <IconButton aria-label="Close the AI Trainer" onClick={() => setOpen(false)}><CloseRoundedIcon /></IconButton>
        </Box>
        {viewing ? (
          <Alert severity="info" sx={{ mx: 2, mt: 1 }}>
            You are viewing {viewing.userName}&apos;s practice data. Your own tasks are checked in your own data.
          </Alert>
        ) : null}
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" sx={{ px: 1 }}>
          {tabs.map((t) => <Tab key={t.value} value={t.value} label={t.label} sx={{ textTransform: "none", minWidth: 70 }} />)}
        </Tabs>
        <Box sx={{ p: 2, overflowY: "auto", flex: 1 }}>
          {tab === "page" ? (
            <ThisPageSection
              context={context}
              allTasks={tasks}
              practiceRoles={overview?.practiceRoles}
              practiceRole={overview?.practiceRole}
              canPractiseAs={overview?.trainingRole === "trainee" && !viewing}
              onPractiseAs={practiseAs}
              onStartTour={startTour}
              taskActions={taskActions}
            />
          ) : null}
          {tab === "learn" ? (
            <LearnSection overview={overview} onChanged={refresh} onError={showError} />
          ) : null}
          {tab === "ask" ? <AskSection route={location.pathname} onError={showError} /> : null}
          {tab === "progress" ? (
            <ProgressSection
              overview={overview}
              onDownload={(name) => trainerService.downloadPracticeFile(name).catch((e) => showError(e.message))}
              onReset={resetSandbox}
            />
          ) : null}
          {tab === "trainees" && isStaff ? (
            <TraineesSection onError={showError} onViewSandbox={viewTraineeSandbox} />
          ) : null}
          {tab === "content" && isStaff ? (
            <ContentSection isAdmin={overview?.trainingRole === "admin"} onError={showError} />
          ) : null}
          {tab === "c2l" && isStaff ? <CallToLessonSection onError={showError} /> : null}
        </Box>
      </Drawer>
      <TourOverlay key={tour?.id} tour={tour} onClose={() => setTour(null)} onFinish={finishTour} />
      <Snackbar open={Boolean(toast)} autoHideDuration={5000} onClose={() => setToast(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}>
        {toast ? <Alert severity={toast.severity} onClose={() => setToast(null)}>{toast.message}</Alert> : undefined}
      </Snackbar>
    </>
  );
};
