---
id: dispose-flow
title: Execution में कॉल करना और lead को dispose करना
topic: dispose-flow
order: 50
minutes: 4
translation: machine-assisted draft, to be reviewed by a native speaker
---
# Execution में कॉल करना और lead को dispose करना

> ड्राफ़्ट अनुवाद: किसी हिंदी भाषी व्यक्ति से जाँच करवाना बाकी है। स्क्रीन के नाम अंग्रेज़ी में ही हैं।

1. **अपनी campaign queue** में एक lead चुनें। Queue में आपकी **Active** leads दिखती हैं।
2. कॉल शुरू होती है। ट्रेनिंग में कॉल **simulated** है: टाइमर चलता है, कोई नंबर डायल नहीं होता।
3. **Dispose lead** दबाएँ और यह भरें:
   - **Call Outcome**: Connected - Interested, Connected - Not Interested, RNR (Ring No Response),
     Call Back / Follow Up Required, Wrong Number, Line Busy.
   - **Next Follow-up Date & Time** (Call Back / Follow Up के लिए)।
   - **Product / Scheme Interest**।
   - **Disposition Remarks**: ग्राहक ने क्या कहा, एक-दो लाइन में।
4. **Save Only** उसी lead पर रखता है; **Save & Next Lead** queue की अगली lead खोलता है।

## Outcome से sub-status क्या बनता है
*कंपनी से पुष्टि बाकी है (ASSUMPTION A-100)।* ट्रेनिंग app में:

| Call outcome | Sub-status |
| --- | --- |
| Connected - Interested | **HOT** या **WARM** (आप चुनें) |
| Connected - Not Interested | **NOT_INTERESTED** |
| RNR, Line Busy | **RNR** |
| Call Back / Follow Up Required | **NOT_NOW** + follow-up तारीख |
| Wrong Number | कोई बदलाव नहीं (सिर्फ़ remark) |

Dispose dialog **status कभी नहीं बदलता** (Active, Active ही रहता है)। सिर्फ़ **Move** से status बदलता है।
