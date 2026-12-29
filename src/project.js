export const STORAGE_KEY = "framefolk-project-v1";

export function makeId(prefix = "item") {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createCharacter(name = "Mira") {
  return {
    id: makeId("char"),
    name,
    role: "Curious dreamer",
    skin: "#e8ad82",
    hair: "#392b35",
    shirt: "#ee785f",
    pants: "#4b5e91",
    body: "average",
    hairStyle: "wavy",
    accent: "#ffd166",
    voiceProfile: "female",
    voiceId: ""
  };
}

export function createScene(title = "A new scene", background = "village") {
  return {
    id: makeId("scene"),
    title,
    background,
    duration: 8,
    dialogue: "",
    characterIds: [],
    objects: [],
    transition: "cut",
    motion: "idle",
    expression: "neutral",
    speakerId: "",
    camera: "still",
    zoom: 1,
    pan: 0,
    subtitles: true,
    subtitleStart: 0.4,
    subtitleEnd: 4.5,
    voiceData: "",
    voiceName: "",
    sfxData: "",
    sfxName: ""
  };
}

export function createProject() {
  const mira = createCharacter("Mira");
  const scene = createScene("The kite flies away", "village");
  scene.characterIds = [mira.id];
  scene.speakerId = mira.id;
  scene.dialogue = "अरे! मेरी पतंग उड़ गई!";
  scene.objects = ["tree", "kite", "cloud"];
  return {
    version: 1,
    title: "The Little Kite",
    format: "landscape",
    characters: [mira],
    scenes: [scene],
    musicData: "",
    musicName: ""
  };
}

export function normalizeProject(value) {
  if (Array.isArray(value)) value = { title: "Imported scenes", scenes: value, characters: [] };
  if (!value || typeof value !== "object" || !Array.isArray(value.scenes)) {
    throw new Error("This file is not a Framefolk project or structured scene JSON.");
  }
  const characters = (Array.isArray(value.characters) ? value.characters : []).map((character) => ({
    ...createCharacter("Character"),
    ...character,
    id: String(character.id || makeId("char")),
    name: String(character.name || "Character"),
    voiceProfile: ["female", "male", "child"].includes(character.voiceProfile) ? character.voiceProfile : "female",
    voiceId: typeof character.voiceId === "string" ? character.voiceId : ""
  }));
  const validIds = new Set(characters.map((character) => character.id));
  const scenes = value.scenes.map((scene) => ({
    ...createScene(),
    ...scene,
    id: String(scene.id || makeId("scene")),
    title: String(scene.title || "Untitled scene"),
    duration: Math.max(3, Math.min(60, Number(scene.duration) || 8)),
    characterIds: Array.isArray(scene.characterIds) ? scene.characterIds.filter((id) => validIds.has(id)) : [],
    speakerId: validIds.has(scene.speakerId) ? scene.speakerId : (Array.isArray(scene.characterIds) ? scene.characterIds.find((id) => validIds.has(id)) || "" : ""),
    objects: Array.isArray(scene.objects) ? scene.objects.filter((item) => typeof item === "string") : [],
    dialogue: String(scene.dialogue || ""),
    voiceData: typeof scene.voiceData === "string" && scene.voiceData.startsWith("data:audio/") ? scene.voiceData : "",
    sfxData: typeof scene.sfxData === "string" && scene.sfxData.startsWith("data:audio/") ? scene.sfxData : ""
  }));
  if (!scenes.length) scenes.push(createScene());
  return {
    version: 1,
    title: String(value.title || "Untitled film"),
    format: value.format === "portrait" ? "portrait" : "landscape",
    characters,
    scenes,
    musicData: typeof value.musicData === "string" && value.musicData.startsWith("data:audio/") ? value.musicData : "",
    musicName: String(value.musicName || "")
  };
}

export function saveProject(project) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
}

export function loadProject() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  return normalizeProject(JSON.parse(raw));
}

export function scriptToProject(script, currentProject) {
  const lines = script.replace(/\r/g, "").split("\n");
  const blocks = [];
  let current = null;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const heading = /^(INT\.?|EXT\.?|INT\/EXT\.?|SCENE\s+\d+)[\s.:-]*(.*)$/i.exec(line);
    if (heading) {
      current = { title: heading[2] || `Scene ${blocks.length + 1}`, headingType: heading[1], dialogue: [] };
      blocks.push(current);
    } else {
      if (!current) {
        current = { title: "Scene 1", headingType: "", dialogue: [] };
        blocks.push(current);
      }
      current.dialogue.push(line);
    }
  }
  if (!blocks.length) throw new Error("The screenplay is empty.");
  const characters = currentProject.characters.length ? currentProject.characters : [createCharacter()];
  const scenes = blocks.map((block, index) => {
    const scene = createScene(block.title, /INT/i.test(block.headingType) ? "room" : "village");
    scene.title = block.title;
    scene.dialogue = block.dialogue.filter(line => !/^[A-Z][A-Z0-9 _'-]{1,32}$/.test(line)).join(" ");
    scene.characterIds = [characters[0].id];
    scene.speakerId = characters[0].id;
    scene.objects = index === 0 ? ["cloud", "tree"] : [];
    return scene;
  });
  return { ...currentProject, characters, scenes };
}
