---
id: dispose-flow
title: Execution-இல் அழைத்து lead-ஐ dispose செய்வது
topic: dispose-flow
order: 50
minutes: 4
translation: machine-assisted draft, to be reviewed by a native speaker
---
# Execution-இல் அழைத்து lead-ஐ dispose செய்வது

> வரைவு மொழிபெயர்ப்பு: தமிழ் பேசும் ஒருவர் சரிபார்க்க வேண்டும். திரையில் உள்ள பெயர்கள் ஆங்கிலத்திலேயே உள்ளன.

1. **உங்கள் campaign queue**-இல் ஒரு lead-ஐத் தேர்ந்தெடுங்கள். Queue உங்கள் **Active** leads-ஐக் காட்டும்.
2. அழைப்பு தொடங்கும். பயிற்சியில் அழைப்பு **simulated**: டைமர் ஓடும், எந்த எண்ணும் அழைக்கப்படாது.
3. **Dispose lead** அழுத்தி இவற்றை நிரப்புங்கள்:
   - **Call Outcome**: Connected - Interested, Connected - Not Interested, RNR (Ring No Response),
     Call Back / Follow Up Required, Wrong Number, Line Busy.
   - **Next Follow-up Date & Time** (Call Back / Follow Up-க்கு).
   - **Product / Scheme Interest**.
   - **Disposition Remarks**: வாடிக்கையாளர் சொன்னதை ஒன்று அல்லது இரண்டு வரிகளில்.
4. **Save Only** அதே lead-இல் இருக்கும்; **Save & Next Lead** queue-இல் அடுத்த lead-ஐத் திறக்கும்.

## Outcome எந்த sub-status-ஐ அமைக்கும்
*நிறுவனம் உறுதி செய்ய வேண்டும் (ASSUMPTION A-100).* பயிற்சி app-இல்:

| Call outcome | Sub-status |
| --- | --- |
| Connected - Interested | **HOT** அல்லது **WARM** (நீங்கள் தேர்வு செய்யுங்கள்) |
| Connected - Not Interested | **NOT_INTERESTED** |
| RNR, Line Busy | **RNR** |
| Call Back / Follow Up Required | **NOT_NOW** + follow-up தேதி |
| Wrong Number | மாற்றம் இல்லை (remark மட்டும்) |

Dispose dialog **status-ஐ ஒருபோதும் மாற்றாது** (Active, Active-ஆகவே இருக்கும்). **Move** மட்டுமே status-ஐ மாற்றும்.
