# Framefolk Cartoon Film Studio

A lightweight, browser-only 2D cartoon film editor. It has no build step, backend, API key, or runtime dependency.

## Run and preview locally

The app uses JavaScript modules, so serve it over HTTP rather than opening `index.html` with `file://`:

```sh
cd /root/cartoon-film-studio
python3 -m http.server 4173 --bind 127.0.0.1
```

Open **http://localhost:4173** in a modern browser. Keep the terminal running while you use the studio; press **Ctrl+C** there to stop it. There is no build step, backend, or package installation.

## iPhone and hosted preview

Open **https://manjeet0pp.github.io/cartoon-film-studio/** in Safari on iPhone. The layout adapts to narrow screens, and the project is stored in that browser's local storage. For the best experience, use a recent iOS version and keep Safari open while exporting a film.

## MVP workflow

1. Import a screenplay (`.txt`/`.fdx`) or structured project JSON, or add scenes in Story.
2. Create and style reusable characters in Cast; add them to scenes with **Edit** in Cast in Scene.
3. Choose an illustrated location, objects, character motion, and camera framing.
4. Choose the dialogue speaker in the scene inspector. In Cast, assign a female, male, or child voice style and optionally an individual installed Hindi voice. Add dialogue, upload scene recordings/background music/sound effects, and set subtitle timing.
5. Save locally, export/import a `.framefolk.json` project, download SRT subtitles, or record the canvas as WebM.

## Feature check

1. Import `.txt` screenplay headings (`INT.`, `EXT.`, `SCENE`), `.fdx`, or a Framefolk JSON project. Confirm the scene list and dialogue clips populate.
2. In Cast, create a character, change a color/voice profile, then assign that character as a scene's dialogue speaker.
3. In Scenes, switch location and toggle objects. In the Motion inspector, test walk/run/talk/wave/blink, expression, zoom, and pan. Press Play to see the animation.
4. In Audio, attach a recording to each dialogue scene and optional music/SFX. Set the dialogue timing; captions and the speaker's timed mouth shapes use that same in/out window.
5. Save and reload, export JSON and reopen it, then download SRT. Confirm captions are enabled for each scene.
6. Put the playhead anywhere, click **Export film**, and let the full playback reach the end. Export always starts at scene one. WebM captures the animated Canvas (including burned-in captions and transitions) plus attached scene audio, music, and sound effects.

Projects autosave to this browser's local storage. Export a project JSON to back it up or move it to another browser. Uploaded audio is embedded in the project data, so large audio files can exceed browser storage limits.

## Compatibility notes

- Hindi speech preview uses the browser's built-in `speechSynthesis` voices. Available Hindi voices depend on the operating system/browser; no voice service is bundled.
- Browsers do not standardize voice age/gender metadata. Framefolk offers per-character style profiles (pitch/rate) and explicit per-character installed-voice selection when the browser exposes multiple Hindi voices.
- The browser does not expose system speech synthesis as a capturable audio stream. To include spoken dialogue in WebM, attach a recording to each scene. The app warns before export when dialogue has no recording; attached scene audio, music, and sound effects are mixed into the recording.
- Scene voice recordings begin at the dialogue in-point; the in/out time also controls the burned-in caption and speaker mouth shapes. Exported WebM captions are burned into the video frames. SRT is available separately.
- WebM recording requires `MediaRecorder` and canvas capture support. Some browsers require this app to run on `localhost` or HTTPS.
- Framefolk is an illustrative, local-first MVP, not a generative AI service. Scenes and cartoon art are drawn procedurally with Canvas.
