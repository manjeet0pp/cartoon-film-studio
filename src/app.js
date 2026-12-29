import { createCharacter, createProject, createScene, loadProject, normalizeProject, saveProject, scriptToProject } from "./project.js";
import { backgroundPreview, renderFrame as paintFrame } from "./renderer.js";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const canvas = $("#film-canvas");
let project;
try {
  project = loadProject() || createProject();
} catch (error) {
  console.warn("Could not load the saved Framefolk project:", error);
  project = createProject();
}
let selectedSceneId = project.scenes[0].id;
let selectedCharacterId = project.characters[0]?.id || null;
let activePanel = "story";
let hindiVoices = [];
let playing = false;
let speaking = false;
let playbackStart = 0;
let playbackOffset = 0;
let playFrame = 0;
let currentSeconds = 0;
let saveTimer;
let toastTimer;
let recorder = null;
let audioContext = null;
let audioDestination = null;
let activeVoiceSceneId = null;
let incomingTransition = null;
let speechStartedAt = 0;
let speechAnimationFrame = 0;
let voiceAudio = new Audio();
let musicAudio = new Audio();
let sfxAudio = new Audio();
voiceAudio.preload = "auto";
musicAudio.preload = "auto";
musicAudio.loop = true;
sfxAudio.preload = "auto";

const selectedScene = () => project.scenes.find(scene => scene.id === selectedSceneId) || project.scenes[0];
const selectedCharacter = () => project.characters.find(character => character.id === selectedCharacterId) || project.characters[0];
const totalDuration = () => project.scenes.reduce((sum, scene) => sum + Number(scene.duration || 8), 0);
const pad = (value) => String(Math.max(0, Math.floor(value))).padStart(2, "0");
const timeLabel = (time) => `${pad(time / 60)}:${pad(time % 60)}`;
const escapeText = (text) => String(text).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

function toast(message) {
  const node = $("#toast");
  node.textContent = message;
  node.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove("show"), 2600);
}

function scheduleSave() {
  $("#save-status").textContent = "Saving…";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      saveProject(project);
      $("#save-status").textContent = "All changes saved";
    } catch (error) {
      $("#save-status").textContent = "Save failed";
      toast(`Could not save locally: ${error.message}`);
    }
  }, 350);
}

function saveNow() {
  clearTimeout(saveTimer);
  try {
    saveProject(project);
    $("#save-status").textContent = "All changes saved";
    toast("Project saved on this device");
  } catch (error) {
    $("#save-status").textContent = "Save failed";
    toast(`Could not save locally: ${error.message}`);
  }
}

function renderSceneList() {
  const list = $("#scene-list");
  list.replaceChildren();
  project.scenes.forEach((scene, index) => {
    const row = document.createElement("div");
    row.className = `scene-card${scene.id === selectedSceneId ? " selected" : ""}`;
    row.dataset.sceneId = scene.id;
    row.innerHTML = `<span class="scene-thumb">${backgroundPreview(scene.background)}</span><span class="scene-meta"><strong>${escapeText(scene.title)}</strong><small>${Math.round(scene.duration)} sec · ${scene.characterIds.length} character${scene.characterIds.length === 1 ? "" : "s"}</small></span><span class="scene-index">${String(index + 1).padStart(2, "0")}</span>`;
    row.addEventListener("click", () => selectScene(scene.id));
    list.append(row);
  });
}

function renderCharacterList() {
  const list = $("#character-list");
  list.replaceChildren();
  project.characters.forEach(character => {
    const row = document.createElement("div");
    row.className = `character-row${character.id === selectedCharacterId ? " selected" : ""}`;
    row.innerHTML = `<span class="character-avatar" style="background:${escapeText(character.shirt)}">♙</span><span><strong>${escapeText(character.name)}</strong><small>${escapeText(character.role)}</small></span>`;
    row.addEventListener("click", () => {
      selectedCharacterId = character.id;
      renderCharacterList();
      renderCharacterEditor();
    });
    list.append(row);
  });
}

function fieldInput(label, key, value, type = "text", full = false, choices = []) {
  const wrapper = document.createElement("label");
  wrapper.className = full ? "editor-full" : "";
  const title = document.createElement("span");
  title.textContent = label;
  wrapper.append(title);
  let input;
  if (choices.length) {
    input = document.createElement("select");
    input.className = "editor-select";
    choices.forEach(([optionValue, optionLabel]) => {
      const option = document.createElement("option");
      option.value = optionValue;
      option.textContent = optionLabel;
      input.append(option);
    });
    input.value = value;
  } else {
    input = document.createElement("input");
    input.type = type;
    input.value = value || "";
    if (type === "color") input.className = "color-input";
  }
  input.dataset.characterField = key;
  input.addEventListener("input", () => {
    const character = selectedCharacter();
    if (!character) return;
    character[key] = input.value;
    renderCharacterList();
    renderFrame();
    scheduleSave();
  });
  wrapper.append(input);
  return wrapper;
}

function renderCharacterEditor() {
  const editor = $("#character-editor");
  editor.replaceChildren();
  const character = selectedCharacter();
  if (!character) {
    editor.innerHTML = '<p class="muted small-copy">Create a character to edit their look.</p>';
    return;
  }
  const name = fieldInput("NAME", "name", character.name, "text", true);
  name.className = "editor-full";
  const role = fieldInput("ROLE", "role", character.role, "text", true);
  role.className = "editor-full";
  const colors = document.createElement("div");
  colors.className = "editor-row";
  colors.append(fieldInput("SKIN", "skin", character.skin, "color"), fieldInput("HAIR", "hair", character.hair, "color"));
  const clothes = document.createElement("div");
  clothes.className = "editor-row";
  clothes.append(fieldInput("TOP", "shirt", character.shirt, "color"), fieldInput("BOTTOM", "pants", character.pants, "color"));
  const shape = document.createElement("div");
  shape.className = "editor-row";
  shape.append(
    fieldInput("BUILD", "body", character.body, "text", false, [["average", "Average"], ["slim", "Slim"], ["round", "Round"]]),
    fieldInput("HAIR STYLE", "hairStyle", character.hairStyle, "text", false, [["wavy", "Wavy"], ["short", "Short"]])
  );
  const voiceProfile = document.createElement("div");
  voiceProfile.className = "editor-row";
  voiceProfile.append(fieldInput("VOICE STYLE", "voiceProfile", character.voiceProfile || "female", "text", false, [
    ["female", "Female"], ["male", "Male"], ["child", "Child"]
  ]));
  const voiceChoices = [["", hindiVoices.length ? "Use profile default" : "No Hindi voice installed"], ...hindiVoices.map(voice => [`${voice.name}::${voice.lang}`, `${voice.name} · ${voice.lang}`])];
  const characterVoice = fieldInput("SPECIFIC HINDI VOICE", "voiceId", character.voiceId || "", "text", true, voiceChoices);
  editor.append(name, role, colors, clothes, shape, voiceProfile, characterVoice);
}

function renderSceneInspector() {
  const scene = selectedScene();
  if (!scene) return;
  $("#crumb-scene").textContent = `Scene ${String(project.scenes.indexOf(scene) + 1).padStart(2, "0")}`;
  $("#stage-scene-number").textContent = String(project.scenes.indexOf(scene) + 1).padStart(2, "0");
  $("#stage-scene-title").textContent = scene.title;
  $("#scene-title").value = scene.title;
  $("#scene-dialogue").value = scene.dialogue;
  $("#scene-duration").value = scene.duration;
  $("#duration-value").textContent = `${scene.duration} sec`;
  $("#background-select").value = scene.background;
  $("#camera-select").value = scene.camera || "still";
  $("#expression-select").value = scene.expression || "neutral";
  $("#transition-select").value = scene.transition || "cut";
  $("#subtitle-toggle").checked = scene.subtitles !== false;
  $("#subtitle-start").value = scene.subtitleStart ?? 0.4;
  $("#subtitle-end").value = scene.subtitleEnd ?? 4.5;
  $("#camera-zoom").value = scene.zoom || 1;
  $("#zoom-value").textContent = `${Number(scene.zoom || 1).toFixed(1)}×`;
  $("#camera-pan").value = scene.pan || 0;
  $("#pan-value").textContent = String(scene.pan || 0);
  $("#mini-preview").innerHTML = backgroundPreview(scene.background);
  $$(".motion-card").forEach(button => button.classList.toggle("selected", button.dataset.motion === (scene.motion || "idle")));
  $("#audio-file-state").textContent = scene.voiceName ? `Attached: ${scene.voiceName}` : "No scene recording attached";
  $("#sfx-file-state").textContent = scene.sfxName ? `Attached: ${scene.sfxName}` : "No scene sound effect attached";
  const cast = $("#scene-cast");
  cast.replaceChildren();
  project.characters.forEach(character => {
    if (!scene.characterIds.includes(character.id)) return;
    const chip = document.createElement("span");
    chip.className = "cast-chip";
    chip.innerHTML = `<span>♙</span>${escapeText(character.name)}`;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.setAttribute("aria-label", `Remove ${character.name}`);
    remove.textContent = "×";
    remove.addEventListener("click", () => {
      scene.characterIds = scene.characterIds.filter(id => id !== character.id);
      if (scene.speakerId === character.id) scene.speakerId = scene.characterIds[0] || "";
      renderAll();
      scheduleSave();
    });
    chip.append(remove);
    cast.append(chip);
  });
  const speaker = $("#scene-speaker");
  speaker.replaceChildren(new Option("No character assigned", ""));
  project.characters.filter(character => scene.characterIds.includes(character.id)).forEach(character => {
    speaker.add(new Option(character.name, character.id));
  });
  speaker.value = scene.speakerId || scene.characterIds[0] || "";
  speaker.disabled = !scene.characterIds.length;
  if (!cast.children.length) cast.innerHTML = '<span class="muted small-copy">No characters assigned</span>';
  $$(".object-chip").forEach(button => button.classList.toggle("active", scene.objects.includes(button.dataset.object)));
}

function renderTimeline() {
  const sceneTrack = $("#timeline-scenes");
  const dialogueTrack = $("#timeline-dialogue");
  const sfxTrack = $("#timeline-sfx");
  sceneTrack.replaceChildren();
  dialogueTrack.replaceChildren();
  sfxTrack.replaceChildren();
  project.scenes.forEach(scene => {
    const clip = document.createElement("button");
    clip.className = `timeline-clip${scene.id === selectedSceneId ? " selected" : ""}`;
    clip.textContent = scene.title;
    clip.title = `${scene.title} · ${scene.duration} sec`;
    clip.addEventListener("click", () => selectScene(scene.id));
    sceneTrack.append(clip);
    const dialogueClip = document.createElement("div");
    dialogueClip.className = "dialogue-clip";
    dialogueClip.textContent = scene.dialogue || "No dialogue";
    dialogueClip.title = scene.dialogue || "No dialogue";
    dialogueTrack.append(dialogueClip);
    const sfxClip = document.createElement("div");
    sfxClip.className = "dialogue-clip";
    sfxClip.style.background = "#392936";
    sfxClip.style.borderColor = "#6b475f";
    sfxClip.style.color = "#e5b3d1";
    sfxClip.textContent = scene.sfxName || "No sound effect";
    sfxClip.title = scene.sfxName || "No sound effect";
    sfxTrack.append(sfxClip);
  });
  $("#timeline-summary").textContent = `${project.scenes.length} scene${project.scenes.length === 1 ? "" : "s"} · ${totalDuration()} sec`;
  $("#timeline-music").textContent = project.musicName || "Upload audio to add a music bed";
}

function renderAll() {
  $("#project-title").value = project.title;
  $("#format-select").value = project.format;
  $("#stage-frame").classList.toggle("portrait", project.format === "portrait");
  $("#stage-frame").classList.toggle("landscape", project.format !== "portrait");
  $("#stage-resolution").textContent = project.format === "portrait" ? "720 × 1280" : "1280 × 720";
  canvas.width = project.format === "portrait" ? 720 : 1280;
  canvas.height = project.format === "portrait" ? 1280 : 720;
  renderSceneList();
  renderCharacterList();
  renderCharacterEditor();
  renderSceneInspector();
  renderTimeline();
  renderFrame();
  updateProgress(currentSeconds);
}

function renderFrame() {
  renderFrameToTime(currentSeconds, speaking);
}

function renderFrameToTime(seconds, isSpeaking = false, transition = null) {
  const scene = selectedScene();
  if (!scene) return;
  paintFrame(canvas, project, scene, seconds, isSpeaking, transition);
}

function selectScene(id) {
  const scene = project.scenes.find(item => item.id === id);
  if (!scene) return;
  selectedSceneId = id;
  currentSeconds = 0;
  if (scene.voiceData) voiceAudio.src = scene.voiceData;
  else voiceAudio.removeAttribute("src");
  renderAll();
}

function updateProgress(seconds) {
  const duration = Math.max(1, totalDuration());
  $("#scrubber").value = String(Math.round(Math.min(1, seconds / duration) * 100));
  $("#progress-time").textContent = timeLabel(seconds);
  $("#timecode").innerHTML = `${timeLabel(seconds)} <span>/ ${timeLabel(duration)}</span>`;
}

function sceneAtTime(seconds) {
  let offset = 0;
  for (const scene of project.scenes) {
    if (seconds < offset + Number(scene.duration)) return { scene, local: seconds - offset, offset };
    offset += Number(scene.duration);
  }
  const last = project.scenes.at(-1);
  return { scene: last, local: last.duration, offset: Math.max(0, totalDuration() - last.duration) };
}

function syncVoice(scene, localSeconds) {
  if (!scene.voiceData) {
    voiceAudio.pause();
    activeVoiceSceneId = null;
    return;
  }
  if (voiceAudio.dataset.sceneId !== scene.id || voiceAudio.src !== scene.voiceData) {
    voiceAudio.pause();
    voiceAudio.src = scene.voiceData;
    voiceAudio.dataset.sceneId = scene.id;
    voiceAudio.currentTime = 0;
    activeVoiceSceneId = null;
  }
  const voiceStart = Math.max(0, Number(scene.subtitleStart) || 0);
  const voiceEnd = Math.max(voiceStart, Number(scene.subtitleEnd) || Number(scene.duration));
  if (localSeconds < voiceStart) {
    if (activeVoiceSceneId === scene.id || !voiceAudio.paused) {
      voiceAudio.pause();
      voiceAudio.currentTime = 0;
      activeVoiceSceneId = null;
    }
    return;
  }
  if (localSeconds > voiceEnd) {
    if (activeVoiceSceneId === scene.id) voiceAudio.pause();
    return;
  }
  if (activeVoiceSceneId !== scene.id) {
    voiceAudio.currentTime = Math.max(0, localSeconds - voiceStart);
    activeVoiceSceneId = scene.id;
    voiceAudio.play().catch(error => toast(`Could not play scene voice: ${error.message}`));
  }
}

function tick() {
  if (!playing) return;
  const now = performance.now();
  currentSeconds = playbackOffset + (now - playbackStart) / 1000;
  if (currentSeconds >= totalDuration()) {
    currentSeconds = totalDuration();
    if (recorder?.state === "recording") recorder.stop();
    else stopPlayback();
    return;
  }
  const active = sceneAtTime(currentSeconds);
  if (active.scene.id !== selectedSceneId) {
    const previous = selectedScene();
    if (previous?.transition && previous.transition !== "cut") {
      const previousFrame = document.createElement("canvas");
      previousFrame.width = canvas.width;
      previousFrame.height = canvas.height;
      previousFrame.getContext("2d").drawImage(canvas, 0, 0);
      incomingTransition = { type: previous.transition, start: now, frame: previousFrame };
    } else incomingTransition = null;
    selectedSceneId = active.scene.id;
    renderSceneList();
    renderSceneInspector();
    renderTimeline();
    voiceAudio.pause();
    activeVoiceSceneId = null;
    sfxAudio.pause();
    if (active.scene.sfxData) {
      sfxAudio.src = active.scene.sfxData;
      sfxAudio.currentTime = 0;
      sfxAudio.play().catch(error => toast(`Could not play scene sound effect: ${error.message}`));
    }
  }
  syncVoice(active.scene, active.local);
  const timedDialogue = Boolean(active.scene.dialogue && active.local >= Number(active.scene.subtitleStart || 0) && active.local <= Number(active.scene.subtitleEnd || active.scene.duration));
  let transition = null;
  if (incomingTransition) {
    const progress = Math.min(1, (now - incomingTransition.start) / 460);
    transition = { type: incomingTransition.type, progress, frame: incomingTransition.frame };
    if (progress === 1) incomingTransition = null;
  }
  renderFrameToTime(active.local, speaking || timedDialogue, transition);
  updateProgress(currentSeconds);
  playFrame = requestAnimationFrame(tick);
}

function startPlayback() {
  if (playing) return;
  if (currentSeconds >= totalDuration()) currentSeconds = 0;
  const active = sceneAtTime(currentSeconds);
  selectedSceneId = active.scene.id;
  playbackOffset = currentSeconds;
  playbackStart = performance.now();
  playing = true;
  $("#play-film").textContent = "Ⅱ";
  if (project.musicData) {
    musicAudio.src = project.musicData;
    musicAudio.currentTime = 0;
    musicAudio.play().catch(error => toast(`Could not play background music: ${error.message}`));
  }
  syncVoice(active.scene, active.local);
  if (active.scene.sfxData) {
    sfxAudio.src = active.scene.sfxData;
    sfxAudio.currentTime = 0;
    sfxAudio.play().catch(error => toast(`Could not play scene sound effect: ${error.message}`));
  }
  renderAll();
  playFrame = requestAnimationFrame(tick);
}

function stopPlayback() {
  playing = false;
  cancelAnimationFrame(playFrame);
  incomingTransition = null;
  voiceAudio.pause();
  activeVoiceSceneId = null;
  musicAudio.pause();
  sfxAudio.pause();
  $("#play-film").textContent = "▶";
  const active = sceneAtTime(currentSeconds);
  selectedSceneId = active.scene.id;
  renderSceneList();
  renderSceneInspector();
  renderTimeline();
  renderFrameToTime(active.local, false);
  updateProgress(currentSeconds);
}

function addScene() {
  const scene = createScene(`Scene ${project.scenes.length + 1}`, "village");
  const character = selectedCharacter();
  if (character) {
    scene.characterIds = [character.id];
    scene.speakerId = character.id;
  }
  project.scenes.push(scene);
  selectedSceneId = scene.id;
  currentSeconds = totalDuration() - scene.duration;
  renderAll();
  scheduleSave();
}

function exportJson() {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: "application/json" });
  downloadBlob(blob, `${safeFilename(project.title)}.framefolk.json`);
}

function downloadBlob(blob, filename) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}

function safeFilename(name) {
  return (name || "framefolk-film").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "framefolk-film";
}

function toSrtTime(seconds) {
  const milliseconds = Math.round(seconds * 1000);
  const hours = Math.floor(milliseconds / 3600000);
  const minutes = Math.floor(milliseconds % 3600000 / 60000);
  const secs = Math.floor(milliseconds % 60000 / 1000);
  const millis = milliseconds % 1000;
  return `${pad(hours)}:${pad(minutes)}:${pad(secs)},${String(millis).padStart(3, "0")}`;
}

function downloadSrt() {
  let offset = 0;
  const entries = [];
  project.scenes.forEach(scene => {
    if (scene.dialogue.trim() && scene.subtitles !== false) {
      const start = offset + Number(scene.subtitleStart || 0);
      const end = Math.min(offset + Number(scene.duration), offset + Number(scene.subtitleEnd || scene.duration));
      entries.push(`${entries.length + 1}\n${toSrtTime(start)} --> ${toSrtTime(Math.max(start + .1, end))}\n${scene.dialogue}`);
    }
    offset += Number(scene.duration);
  });
  if (!entries.length) return toast("Add dialogue to a scene before exporting subtitles.");
  downloadBlob(new Blob([entries.join("\n\n")], { type: "text/plain;charset=utf-8" }), `${safeFilename(project.title)}.srt`);
}

function updateVoiceChoices() {
  if (!("speechSynthesis" in window)) {
    $("#speech-support").textContent = "Unavailable";
    $("#speech-support").classList.add("not-supported");
    $("#speak-dialogue").disabled = true;
    $("#speak-dialogue").title = "Speech synthesis is not available in this browser.";
    return;
  }
  const voices = speechSynthesis.getVoices().filter(voice => /^hi(-|_)?/i.test(voice.lang) || /hindi/i.test(voice.name));
  hindiVoices = voices;
  const select = $("#voice-select");
  const selected = select.value;
  select.replaceChildren(new Option(voices.length ? "Use character voice settings" : "No Hindi voice detected", ""));
  voices.forEach((voice, index) => select.add(new Option(`${voice.name} · ${voice.lang}`, String(index))));
  if (selected && voices[Number(selected)]) select.value = selected;
  $("#speech-support").textContent = voices.length ? `${voices.length} available` : "No Hindi voice";
  $("#speech-support").classList.toggle("not-supported", voices.length === 0);
  $("#speak-dialogue").title = voices.length ? "Preview dialogue with a Hindi voice" : "Install a Hindi speech voice on this device or upload a recording.";
  if ($("#character-editor").children.length) renderCharacterEditor();
}

function speakDialogue() {
  const scene = selectedScene();
  if (!scene.dialogue.trim()) return toast("Add dialogue to this scene first.");
  if (!("speechSynthesis" in window)) return toast("Speech synthesis is not available in this browser.");
  const voices = speechSynthesis.getVoices().filter(voice => /^hi(-|_)?/i.test(voice.lang) || /hindi/i.test(voice.name));
  if (!voices.length) return toast("No Hindi speech voice is available on this device. Upload a recording or install a Hindi system voice.");
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(scene.dialogue);
  const character = project.characters.find(item => item.id === scene.speakerId) || selectedCharacter();
  const requested = $("#voice-select").value;
  const override = requested === "" ? null : voices[Number(requested)];
  const specificVoice = voices.find(voice => `${voice.name}::${voice.lang}` === character?.voiceId);
  utterance.voice = override || specificVoice || voices[0];
  utterance.lang = utterance.voice?.lang || "hi-IN";
  utterance.rate = Number($("#voice-rate").value);
  const profilePitch = { female: 1.05, male: 0.9, child: 1.25 }[character?.voiceProfile || "female"];
  utterance.pitch = Math.min(2, Number($("#voice-pitch").value) * profilePitch);
  utterance.onstart = () => {
    speaking = true;
    speechStartedAt = performance.now();
    const animateMouth = () => {
      if (!speaking) return;
      const scene = selectedScene();
      const elapsed = (performance.now() - speechStartedAt) / 1000;
      renderFrameToTime(Number(scene.subtitleStart || 0) + elapsed, true);
      speechAnimationFrame = requestAnimationFrame(animateMouth);
    };
    animateMouth();
  };
  utterance.onboundary = () => renderFrame();
  utterance.onend = () => { speaking = false; cancelAnimationFrame(speechAnimationFrame); renderFrame(); };
  utterance.onerror = () => { speaking = false; cancelAnimationFrame(speechAnimationFrame); renderFrame(); toast("This device could not play the selected speech voice."); };
  speechSynthesis.speak(utterance);
}

function connectAudioForRecording() {
  if (!audioContext) {
    audioContext = new AudioContext();
    audioDestination = audioContext.createMediaStreamDestination();
    for (const audio of [voiceAudio, musicAudio, sfxAudio]) {
      const source = audioContext.createMediaElementSource(audio);
      source.connect(audioContext.destination);
      source.connect(audioDestination);
    }
  }
  return audioDestination.stream;
}

async function beginRecording() {
  if (!("MediaRecorder" in window) || !canvas.captureStream) {
    toast("Canvas recording is not supported in this browser.");
    return;
  }
  const missingDialogueAudio = project.scenes.filter(scene => scene.dialogue.trim() && !scene.voiceData).length;
  const hiddenCaptions = project.scenes.filter(scene => scene.dialogue.trim() && scene.subtitles === false).length;
  const warnings = [];
  if (missingDialogueAudio) warnings.push(`${missingDialogueAudio} dialogue scene(s) have no uploaded voice recording; browser speech preview is not captured in WebM.`);
  if (hiddenCaptions) warnings.push(`${hiddenCaptions} dialogue scene(s) have subtitles switched off.`);
  if (warnings.length && !confirm(`${warnings.join("\n")}\n\nContinue recording anyway?`)) return;
  try {
    const canvasStream = canvas.captureStream(30);
    const audioStream = connectAudioForRecording();
    audioStream.getAudioTracks().forEach(track => canvasStream.addTrack(track));
    const mimeType = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));
    recorder = new MediaRecorder(canvasStream, mimeType ? { mimeType } : undefined);
    const chunks = [];
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    recorder.onerror = event => toast(`Recording failed: ${event.error?.message || "unknown error"}`);
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: recorder.mimeType || "video/webm" });
      if (blob.size) downloadBlob(blob, `${safeFilename(project.title)}.webm`);
      $("#recording-badge").classList.remove("visible");
      $("#record-film").textContent = "●";
      toast(blob.size ? "WebM film downloaded" : "No video data was recorded.");
      if (audioContext?.state === "suspended") audioContext.resume();
      stopPlayback();
    };
    await audioContext.resume();
    recorder.start(250);
    $("#recording-badge").classList.add("visible");
    $("#record-film").textContent = "■";
    toast("Recording the full film. Press stop when it is finished.");
    startPlayback();
  } catch (error) {
    toast(`Could not start recording: ${error.message}`);
  }
}

function stopRecording() {
  if (recorder && recorder.state !== "inactive") recorder.stop();
}

function exportFullFilm() {
  if (recorder?.state === "recording") return stopRecording();
  if (playing) stopPlayback();
  currentSeconds = 0;
  selectedSceneId = project.scenes[0].id;
  renderAll();
  beginRecording();
}

function fileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("The selected file could not be read."));
    reader.readAsDataURL(file);
  });
}

function textFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("The selected file could not be read."));
    reader.readAsText(file);
  });
}

function screenplayTextFromFile(text, filename) {
  if (!filename.toLowerCase().endsWith(".fdx")) return text;
  const documentXml = new DOMParser().parseFromString(text, "application/xml");
  if (documentXml.querySelector("parsererror")) throw new Error("The Final Draft file contains invalid XML.");
  const paragraphs = [...documentXml.getElementsByTagName("Paragraph")];
  if (!paragraphs.length) throw new Error("No screenplay paragraphs were found in this Final Draft file.");
  return paragraphs.map(paragraph => {
    const type = paragraph.getAttribute("Type") || "";
    const line = paragraph.getElementsByTagName("Text")[0]?.textContent?.trim() || "";
    return /scene heading/i.test(type) ? line : /character/i.test(type) ? line.toUpperCase() : line;
  }).filter(Boolean).join("\n");
}

function setActivePanel(name) {
  activePanel = name;
  $$(".nav-item").forEach(button => button.classList.toggle("active", button.dataset.panel === name));
  $$(".tool-panel").forEach(panel => panel.classList.toggle("active", panel.id === `panel-${name}`));
  const labels = { story: ["YOUR PROJECT", "Story"], characters: ["CHARACTER BIBLE", "Cast"], scenes: ["SCENE BUILDER", "Scenes"], audio: ["SOUND & VOICE", "Audio"] };
  $("#panel-eyebrow").textContent = labels[name][0];
  $("#panel-title").textContent = labels[name][1];
}

function changeSceneSetting(key, value) {
  const scene = selectedScene();
  if (!scene) return;
  scene[key] = value;
  renderAll();
  scheduleSave();
}

$("#project-title").addEventListener("input", event => {
  project.title = event.target.value;
  scheduleSave();
});
$("#open-project").addEventListener("click", () => $("#project-file").click());
$("#save-project").addEventListener("click", saveNow);
$("#export-project-json").addEventListener("click", exportJson);
$("#export-project").addEventListener("click", exportFullFilm);
$("#new-project").addEventListener("click", () => {
  if (!confirm("Start a new film? The current project stays saved on this device.")) return;
  project = createProject();
  selectedSceneId = project.scenes[0].id;
  selectedCharacterId = project.characters[0].id;
  currentSeconds = 0;
  renderAll();
  scheduleSave();
});
$("#panel-add").addEventListener("click", () => {
  if (activePanel === "characters") $("#add-character").click();
  else if (activePanel === "scenes" || activePanel === "story") addScene();
  else $("#voice-upload").click();
});
$("#add-scene").addEventListener("click", addScene);
$("#add-timeline-scene").addEventListener("click", addScene);
$("#add-character").addEventListener("click", () => {
  const character = createCharacter(`Character ${project.characters.length + 1}`);
  project.characters.push(character);
  selectedCharacterId = character.id;
  if (selectedScene() && !selectedScene().characterIds.includes(character.id)) selectedScene().characterIds.push(character.id);
  if (selectedScene() && !selectedScene().speakerId) selectedScene().speakerId = character.id;
  renderAll();
  setActivePanel("characters");
  scheduleSave();
});
$("#apply-background").addEventListener("click", () => changeSceneSetting("background", $("#background-select").value));
$("#camera-select").addEventListener("change", event => changeSceneSetting("camera", event.target.value));
$("#expression-select").addEventListener("change", event => changeSceneSetting("expression", event.target.value));
$("#scene-title").addEventListener("input", event => {
  selectedScene().title = event.target.value || "Untitled scene";
  $("#stage-scene-title").textContent = selectedScene().title;
  renderSceneList();
  renderTimeline();
  scheduleSave();
});
$("#scene-dialogue").addEventListener("input", event => {
  selectedScene().dialogue = event.target.value;
  renderFrame();
  renderTimeline();
  scheduleSave();
});
$("#scene-speaker").addEventListener("change", event => {
  selectedScene().speakerId = event.target.value;
  renderFrame();
  scheduleSave();
});
$("#scene-duration").addEventListener("input", event => {
  selectedScene().duration = Number(event.target.value);
  $("#duration-value").textContent = `${event.target.value} sec`;
  renderTimeline();
  updateProgress(currentSeconds);
  scheduleSave();
});
$("#transition-select").addEventListener("change", event => changeSceneSetting("transition", event.target.value));
$("#subtitle-toggle").addEventListener("change", event => changeSceneSetting("subtitles", event.target.checked));
$("#subtitle-start").addEventListener("input", event => {
  selectedScene().subtitleStart = Math.max(0, Number(event.target.value) || 0);
  renderFrame();
  scheduleSave();
});
$("#subtitle-end").addEventListener("input", event => {
  selectedScene().subtitleEnd = Math.max(0, Number(event.target.value) || 0);
  renderFrame();
  scheduleSave();
});
$("#camera-zoom").addEventListener("input", event => {
  selectedScene().zoom = Number(event.target.value);
  $("#zoom-value").textContent = `${Number(event.target.value).toFixed(1)}×`;
  renderFrame();
  scheduleSave();
});
$("#camera-pan").addEventListener("input", event => {
  selectedScene().pan = Number(event.target.value);
  $("#pan-value").textContent = event.target.value;
  renderFrame();
  scheduleSave();
});
$$(".motion-card").forEach(button => button.addEventListener("click", () => {
  $$(".motion-card").forEach(item => item.classList.toggle("selected", item === button));
  changeSceneSetting("motion", button.dataset.motion);
}));
$$(".nav-item").forEach(button => button.addEventListener("click", () => setActivePanel(button.dataset.panel)));
$$(".inspector-tab").forEach(button => button.addEventListener("click", () => {
  $$(".inspector-tab").forEach(tab => tab.classList.toggle("active", tab === button));
  $$(".inspector-content").forEach(panel => panel.classList.toggle("active", panel.id === `inspector-${button.dataset.inspector}`));
}));
$$(".object-chip").forEach(button => button.addEventListener("click", () => {
  const scene = selectedScene();
  const object = button.dataset.object;
  scene.objects = scene.objects.includes(object) ? scene.objects.filter(item => item !== object) : [...scene.objects, object];
  renderSceneInspector();
  renderFrame();
  scheduleSave();
}));
$("#cast-add").addEventListener("click", () => {
  if (!project.characters.length) return toast("Create a character in Cast first.");
  const scene = selectedScene();
  const next = project.characters.find(character => !scene.characterIds.includes(character.id)) || project.characters[0];
  if (!scene.characterIds.includes(next.id)) scene.characterIds.push(next.id);
  if (!scene.speakerId) scene.speakerId = next.id;
  renderSceneInspector();
  renderFrame();
  scheduleSave();
});
$("#format-select").addEventListener("change", event => {
  project.format = event.target.value;
  renderAll();
  scheduleSave();
});
$("#play-film").addEventListener("click", () => playing ? stopPlayback() : startPlayback());
$("#stop-playback").addEventListener("click", () => {
  currentSeconds = 0;
  stopPlayback();
});
$("#record-film").addEventListener("click", () => recorder?.state === "recording" ? stopRecording() : beginRecording());
$("#scrubber").addEventListener("input", event => {
  const progress = Number(event.target.value);
  stopPlayback();
  currentSeconds = totalDuration() * progress / 100;
  const active = sceneAtTime(currentSeconds);
  selectedSceneId = active.scene.id;
  renderAll();
  renderFrameToTime(active.local);
});
$("#fullscreen").addEventListener("click", async () => {
  try {
    if (!document.fullscreenElement) await $("#stage-frame").requestFullscreen();
    else await document.exitFullscreen();
  } catch (error) { toast(`Fullscreen is not available: ${error.message}`); }
});
$("#fit-stage").addEventListener("click", () => { $("#stage-wrap").scrollIntoView({ behavior: "smooth", block: "center" }); });
$("#scene-menu").addEventListener("click", () => {
  if (project.scenes.length === 1) return toast("A film needs at least one scene.");
  if (!confirm(`Delete “${selectedScene().title}”?`)) return;
  const index = project.scenes.indexOf(selectedScene());
  project.scenes.splice(index, 1);
  selectedSceneId = project.scenes[Math.max(0, index - 1)].id;
  currentSeconds = 0;
  renderAll();
  scheduleSave();
});
$("#import-script-trigger").addEventListener("click", () => $("#script-file").click());
$("#script-file").addEventListener("change", async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    if (file.name.toLowerCase().endsWith(".json")) {
      project = normalizeProject(JSON.parse(await textFromFile(file)));
    } else {
      project = scriptToProject(screenplayTextFromFile(await textFromFile(file), file.name), project);
    }
    selectedSceneId = project.scenes[0].id;
    selectedCharacterId = project.characters[0]?.id || null;
    currentSeconds = 0;
    renderAll();
    scheduleSave();
    toast(`Imported ${project.scenes.length} scene${project.scenes.length === 1 ? "" : "s"}`);
  } catch (error) { toast(`Could not import screenplay: ${error.message}`); }
  event.target.value = "";
});
$("#project-file").addEventListener("change", async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    project = normalizeProject(JSON.parse(await textFromFile(file)));
    selectedSceneId = project.scenes[0].id;
    selectedCharacterId = project.characters[0]?.id || null;
    currentSeconds = 0;
    renderAll();
    scheduleSave();
    toast("Project opened");
  } catch (error) { toast(`Could not open project: ${error.message}`); }
  event.target.value = "";
});
$("#voice-upload").addEventListener("change", async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    selectedScene().voiceData = await fileAsDataUrl(file);
    selectedScene().voiceName = file.name;
    voiceAudio.src = selectedScene().voiceData;
    renderSceneInspector();
    scheduleSave();
    toast("Scene audio attached");
  } catch (error) { toast(error.message); }
  event.target.value = "";
});
$("#speak-dialogue").addEventListener("click", speakDialogue);
$("#voice-rate").addEventListener("input", event => { $("#voice-rate-value").textContent = `${Number(event.target.value).toFixed(1)}×`; });
$("#voice-pitch").addEventListener("input", event => { $("#voice-pitch-value").textContent = Number(event.target.value).toFixed(1); });
$("#download-srt").addEventListener("click", downloadSrt);
$("#download-subtitles").addEventListener("click", downloadSrt);
$("#voice-select").addEventListener("focus", updateVoiceChoices);

$$(".nav-item").forEach(item => item.addEventListener("keydown", event => {
  if (event.key === "Enter" || event.key === " ") setActivePanel(item.dataset.panel);
}));

$("#music-upload").addEventListener("change", async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    project.musicData = await fileAsDataUrl(file);
    project.musicName = file.name;
    musicAudio.src = project.musicData;
    renderTimeline();
    scheduleSave();
    toast("Background music attached to the film");
  } catch (error) { toast(error.message); }
  event.target.value = "";
});
$("#sfx-upload").addEventListener("change", async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    selectedScene().sfxData = await fileAsDataUrl(file);
    selectedScene().sfxName = file.name;
    sfxAudio.src = selectedScene().sfxData;
    renderSceneInspector();
    renderTimeline();
    scheduleSave();
    toast("Sound effect attached to this scene");
  } catch (error) { toast(error.message); }
  event.target.value = "";
});

document.addEventListener("keydown", event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    saveNow();
  } else if (event.code === "Space" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    playing ? stopPlayback() : startPlayback();
  }
});

if ("speechSynthesis" in window) {
  speechSynthesis.addEventListener?.("voiceschanged", updateVoiceChoices);
  setTimeout(updateVoiceChoices, 400);
} else updateVoiceChoices();

if (project.musicData) musicAudio.src = project.musicData;
renderAll();
