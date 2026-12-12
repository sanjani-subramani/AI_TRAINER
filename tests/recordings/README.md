# Test recordings (local only)

Everything in this folder except this README and `manifest.template.csv` is **git-ignored**.
Recordings stay on this machine, are never committed, and are never sent to an online API.
Real dialer calls (up to 30) may be added **only after approval**, and must be masked first
(remove names, phone numbers, addresses, amounts tied to a person).

## The 105-file test set (CLAUDE.md section 10)

Per language (English `en`, Tamil `ta`, Hindi `hi`):

| Type | Count | Folder |
| --- | --- | --- |
| Short customer questions | 20 | `<lang>/question/` |
| Full mock calls (interested, doubtful-safety, price-sensitive, angry-past, busy-callback) | 5 | `<lang>/mockcall/` |
| Agent answers (5 good, 5 poor with a planted risky statement) | 10 | `<lang>/answer/` |

## How to record

1. From `apps/ai`, generate the scripts:  `..\..\.venv\Scripts\python -m eval.make_scripts`
   This writes `manifest.csv` here with the exact text of every file and creates the folders.
2. Record each row as **16 kHz mono WAV** (Audacity, or the Windows Voice Recorder then convert).
   Quiet room, phone-distance from the mic. Save with the exact file name from the `file` column:
   `lang_type_persona_speaker_nn.wav` (e.g. `ta_question_customer_s01_04.wav`).
3. If the speaker says something different from the script, **edit the `transcript` column** so it is exact.
4. Tamil and Hindi scripts are draft translations - the speaker may fix wording; update the transcript.

## How to evaluate (from `apps/ai`)

```powershell
..\..\.venv\Scripts\python -m eval.wer --engine faster-whisper      # needs requirements-optional.txt
..\..\.venv\Scripts\python -m eval.wer --hyp my_browser_hypotheses.csv   # columns: file,hypothesis
..\..\.venv\Scripts\python -m eval.ask_accuracy
..\..\.venv\Scripts\python -m eval.compliance_eval
..\..\.venv\Scripts\python -m eval.roleplay_eval --supervisor supervisor_ranking.csv
```

`supervisor_ranking.csv` = sir's ranking of the 10 scripted practice calls printed by `roleplay_eval`
(columns `call_id,rank`, best = 1). It measures agreement between the AI score and the supervisor.

IndicConformer (Tamil/Hindi STT) and Indic Parler-TTS need a GPU: run them on free Colab/Kaggle on the
staged (fake) recordings only, export the hypotheses CSV, and score it here with `--hyp`.
