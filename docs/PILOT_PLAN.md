# Pilot plan (3–5 telecallers) and report template

The pilot has **not happened yet**. It needs real new joiners, a supervisor and sir's answers to the open questions.
Plan about 5 working days.

## Before the pilot
- [ ] Sir answers the open questions (end of this file) and checks all 41 items in `docs/ASSUMPTIONS.md` (A-100 to A-140).
- [ ] A Kodachadri manager reads and approves the lessons, quiz, tasks, tours and the 5 customer types in
      **AI Trainer → Content** (admin login). A native speaker checks the Tamil and Hindi drafts.
- [ ] If sir approves any scheme figures, add them to `content/facts/approved_facts.json` (`approved_numbers`) so the
      Compliance Guard stops flagging them, and approve that file.
- [ ] One login per pilot trainee (from `apps\api`): `..\..\.venv\Scripts\python -m app.manage add-trainee pilot1 "Name"`,
      then `..\..\.venv\Scripts\python -m app.manage password pilot1` (printed once; hand it over privately).
- [ ] `powershell -ExecutionPolicy Bypass -File scripts\test-all.ps1 -E2E` is all green.
- [ ] Decide the voice set-up: browser speech (simplest, may use the browser maker's online service) or local
      faster-whisper (`STT_ENGINE=faster-whisper`, audio stays on the laptop). With Ollama on, expect about 7 s per
      English AI reply on a laptop CPU; a GPU machine would be much faster.

## Pilot days
| Day | Trainee does | Supervisor does |
| --- | --- | --- |
| 1 | Login, tours, lessons, first quiz (Sure/Unsure) | Watches the Trainees tab; notes confusing screens |
| 2 | Remedial lessons, teach-back, retest; tasks 3, 4, 7, 8 in Execution | Checks weak topics; answers "I don't know" questions |
| 3 | Tasks 1, 2, 5, 6 (Practise as Supervisor); first practice calls in English | Listens to 2 practice calls per trainee and scores them by hand (for the agreement check) |
| 4 | Practice calls with all 5 customer types; Tamil / Hindi if needed | Reviews Compliance Guard flags; tries Call-to-Lesson on 1–2 masked real calls |
| 5 | Retest; any task not passed | Sign-off (Approve / Needs more work) |

## What to measure (fill in)
| Measure | How | Result |
| --- | --- | --- |
| Tasks passed per trainee | Trainees tab | |
| Sure-but-wrong answers, before vs after remedial | Trainees tab | |
| Practice-call score vs supervisor's own score | 10 calls, both scores, difference | |
| AI reply time on the pilot laptop | `cd apps\ai; ..\..\.venv\Scripts\python -m eval.reply_times` | |
| Speech-to-text word error rate (real voices) | `tests/recordings/` + `python -m eval.wer` | |
| Ask the Trainer: right / "I don't know" / wrong | Helpful / Not helpful buttons, Ask log | |
| Trainee and supervisor feedback | 5-question form | |

## Open questions for sir
1. Is the real Execution dispose dialog final, and is the disposition → sub-status mapping right?
   (Interested → Hot or Warm, Not Interested → NOT_INTERESTED, RNR and Line Busy → RNR, Follow Up → NOT_NOW + date,
   Wrong Number → remark only.)
2. What do scheme codes like 3x30, 4x40 and 5x50 mean, and what are they worth? (The real dialer labels them ₹10L,
   ₹25L and ₹50L, next to mock data.) Until then the trainer never states them and flags any amount.
3. Should leads ever move to Void or Inactive automatically, or only by hand? (The clone: only by hand.)
4. Is it OK to reuse the real frontend code inside the training app?
