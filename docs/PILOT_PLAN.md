# Pilot plan (3–5 telecallers) and report template

The pilot has **not happened yet**. It needs real new joiners and a supervisor. Plan about 5 working days.

## Before the pilot
- [ ] Sir confirms or corrects the items in `docs/ASSUMPTIONS.md` (at least A-01, A-02, A-21–A-25, A-31–A-34).
- [ ] Kodachadri's manager approves the telecaller lessons, quiz, tasks and personas in **Content admin**.
- [ ] Create one login per pilot trainee and change the default passwords (from `apps\api`):
  `..\..\.venv\Scripts\python -m app.manage add pilot1 <password> "Trainee name" telecaller SGR` ·
  `..\..\.venv\Scripts\python -m app.manage password supervisor <new-password>` · `... -m app.manage list`
- [ ] Run `scripts\test-all.ps1` – all green.
- [ ] Optional: install Ollama (`qwen3:8b`) for more natural AI customers; re-run `python -m eval.roleplay_eval` to check reply time stays < 3 s.

## Pilot days
| Day | Trainee does | Supervisor does |
| --- | --- | --- |
| 1 | Login, tours, lessons, first quiz (Sure/Unsure) | Watches Supervisor view; notes confusing screens |
| 2 | Remedial lessons, teach-back, retest; CRM tasks 1–5 | Checks weak topics; answers "I don't know" questions |
| 3 | CRM tasks 6–10; first practice calls in English | Listens to 2 practice calls per trainee; ranks the 10 sample transcripts for the scoring-agreement test |
| 4 | Practice calls with all 5 personas; Tamil / Hindi if needed | Reviews Compliance Guard report |
| 5 | Final quiz; reach the Ready-for-live-calls gate | Sign-off decision per trainee |

## What to measure
- Time to reach the gate per trainee; number of retests.
- Task pass rate on the first try.
- Practice-call scores per persona; compliance flags per call.
- Questions the trainer could not answer (**Trainer → Supervisor view**, most-confusing topics and unanswered questions).
- Supervisor agreement with call scores (`python -m eval.roleplay_eval --supervisor <csv>`; target ≥ 80 %).
- Trainee feedback (5 questions below).

## Report template (fill in after the pilot)

**Pilot dates:** ____ **Trainees:** ____ **Supervisor:** ____

| Trainee | Days to gate | Quiz first / final % | Tasks passed first try | Avg practice-call score | Compliance flags | Sign-off |
| --- | --- | --- | --- | --- | --- | --- |
| | | | | | | |

**Trainee feedback (1–5):** The screens looked like the real CRM ___ · The tasks were clear ___ · The AI customer felt real ___ · The lessons were short and useful ___ · I feel ready for live calls ___

**Top 5 problems found** and the fix for each:

1.
2.
3.

**Supervisor scoring agreement:** ___ % (target ≥ 80 %)

**Decision:** ready to use for all new telecallers / needs changes (list).
