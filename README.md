# Arcadian concept prototype

Concept prototype with a sample prescription only. Not medical advice.

## Run the website
1. Open this folder in VS Code and install the "Live Server" extension.
2. Right-click `index.html` -> Open with Live Server (use localhost / 127.0.0.1;
   the camera and microphone only work on HTTPS or localhost).
3. Use Chrome or Edge for voice input (Firefox has no speech recognition).

## How a question is answered
1. Select a language; the home screen reads its text and button names in voice
   mode. Say a button name to activate it. Select Text mode for silent browsing.
2. Click or say "Voice mode" or "Talk to the assistant" to start a call. On consent, verbally
   say "I agree"; tapping a button cannot bypass consent.
3. The call screen listens for speech and groups recognition results until a
   two-second pause (or you can tap the microphone or type).
   Say "stop" in your language, "bye", or "goodbye" to end the call; the
   selected-language summary is read aloud.
4. `/to_english` (indictrans2-indic-en-1B) turns it into English.
5. A keyword matcher in `app.js` picks an intent: dose, timing, food, days, urgent, or none.
6. The answer is a fixed sentence about the sample prescription, already translated
   by indictrans2-en-indic-1B. No model writes medical answers.
7. In voice mode the answer is read aloud if the browser has a voice for that language.

English works with no server. Other languages need the server running and `config.js` filled in.

## Server (works on a free Colab T4: two 1B models, about 5 GB)
`pip install -r server/requirements.txt`, log in to Hugging Face (accept the terms on both
model pages), then `uvicorn server:app --port 8000` from inside `server/`.
Never put a Hugging Face token in front-end code.

## Offline demo
`server/translations_cache.json` has the same shape as `translations.json`. Copy it to the
project root as `translations.json` and the UI languages load with no server.
Spoken questions in non-English languages still need the server for `/to_english`.
