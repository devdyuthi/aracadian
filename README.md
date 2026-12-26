# Arcadian concept prototype

Concept prototype with a sample prescription only. Not medical advice.

## Run the website
1. Open this folder in VS Code and install the "Live Server" extension.
2. Right-click `index.html` -> Open with Live Server (use localhost / 127.0.0.1;
   the camera and microphone only work on HTTPS or localhost).
3. Use Chrome or Edge for voice input (Firefox has no speech recognition).

## How a question is answered
1. Choose Text mode or Voice mode in the startup popup. Closing it selects Text
   mode. Text mode never uses the microphone; Voice mode can narrate screens and
   listen for spoken choices. Use the narration button to start or stop narration.
2. Select a language. In Voice mode, the screen is read aloud and listens for
   spoken button names. "Hear about the options" describes the available features.
3. Upload a prescription or choose the sample, confirm the details, then give
   consent. In Text mode, tap "I agree and continue"; in Voice mode, say "I agree"
   or "I accept". These English phrases are accepted without calling the translation server.
4. In Voice mode the call screen listens for speech and groups recognition results until a
   two-second pause (or you can tap the microphone or type). Text mode uses typing only.
   Say "stop" in your language, "bye", or "goodbye" to end the call. In Voice mode,
   the selected-language summary is read aloud.
5. `/to_english` (indictrans2-indic-en-1B) turns it into English.
6. A keyword matcher in `app.js` picks an intent: dose, timing, food, days, urgent, or none.
7. The answer is a fixed sentence about the sample prescription, already translated
   by indictrans2-en-indic-1B. No model writes medical answers.
8. In voice mode the answer is read aloud if the browser has a voice for that language.

English works with no server. Other languages need the server running and `config.js` filled in.

## Server (works on a free Colab T4: two 1B models, about 5 GB)
`pip install -r server/requirements.txt`, log in to Hugging Face (accept the terms on both
model pages), then `uvicorn server:app --port 8000` from inside `server/`.
Never put a Hugging Face token in front-end code.

## Offline demo
`server/translations_cache.json` has the same shape as `translations.json`. Copy it to the
project root as `translations.json` and the UI languages load with no server.
Spoken questions in non-English languages still need the server for `/to_english`.
