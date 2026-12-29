const W = 1280;
const H = 720;
const palettes = {
  village: { sky: "#9bd5ed", ground: "#8fc77e", hill: "#76b879", sun: "#ffdf8a" },
  room: { sky: "#e9cfae", ground: "#c99272", hill: "#be856a", sun: "#ffdc9e" },
  school: { sky: "#9ccfeb", ground: "#82bf83", hill: "#6da977", sun: "#ffe18b" },
  street: { sky: "#a9c5e0", ground: "#9b9ba1", hill: "#777985", sun: "#ffe19c" },
  city: { sky: "#93b7d2", ground: "#8c9295", hill: "#6f8796", sun: "#ffe0a2" },
  night: { sky: "#242d58", ground: "#385365", hill: "#314654", sun: "#f4e3a9" }
};

function roundedRect(ctx, x, y, width, height, radius, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawCloud(ctx, x, y, scale = 1) {
  ctx.fillStyle = "#fffdf1";
  ctx.beginPath();
  ctx.ellipse(x, y + 15 * scale, 52 * scale, 18 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 24 * scale, y + 7 * scale, 24 * scale, 21 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 4 * scale, y, 29 * scale, 27 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 29 * scale, y + 11 * scale, 22 * scale, 17 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHouse(ctx, x, y, scale = 1, color = "#f3b988") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#d77d67";
  ctx.beginPath();
  ctx.moveTo(-92, 82); ctx.lineTo(0, 0); ctx.lineTo(92, 82); ctx.closePath(); ctx.fill();
  roundedRect(ctx, -76, 78, 152, 108, 8, color);
  roundedRect(ctx, -17, 119, 39, 67, 6, "#775248");
  roundedRect(ctx, -62, 101, 34, 33, 5, "#a9d8e6");
  roundedRect(ctx, 34, 101, 34, 33, 5, "#a9d8e6");
  ctx.strokeStyle = "#fff3d8"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-45, 102); ctx.lineTo(-45, 133); ctx.moveTo(-62, 117); ctx.lineTo(-28, 117);
  ctx.moveTo(51, 102); ctx.lineTo(51, 133); ctx.moveTo(34, 117); ctx.lineTo(68, 117); ctx.stroke();
  ctx.restore();
}

function drawTree(ctx, x, y, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  roundedRect(ctx, -11, -34, 22, 126, 8, "#916249");
  ctx.fillStyle = "#4e9a69";
  for (const [cx, cy, r] of [[0,-75,55],[-37,-43,37],[38,-42,39],[0,-25,38]]) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#77bd7a";
  for (const [cx, cy] of [[-22,-77],[28,-52],[5,-24]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawBackground(ctx, kind, objects, time) {
  const colors = palettes[kind] || palettes.village;
  ctx.fillStyle = colors.sky; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = colors.sun;
  ctx.beginPath(); ctx.arc(1060, 116, 48, 0, Math.PI * 2); ctx.fill();
  if (kind === "night") {
    ctx.fillStyle = "#fff4c4";
    for (let i = 0; i < 34; i++) {
      const x = (i * 193 + 41) % W, y = (i * 73 + 28) % 310;
      ctx.globalAlpha = .45 + Math.sin(time * 2 + i) * .3;
      ctx.beginPath(); ctx.arc(x, y, i % 4 === 0 ? 2 : 1.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#f6e8b6"; ctx.beginPath(); ctx.arc(1060, 116, 40, 0, Math.PI * 2); ctx.fill();
  } else {
    drawCloud(ctx, 245 + Math.sin(time * .12) * 18, 123, .8);
    drawCloud(ctx, 744 - Math.sin(time * .09) * 13, 184, .56);
  }
  if (kind === "room") {
    ctx.fillStyle = colors.ground; ctx.fillRect(0, 495, W, 225);
    ctx.fillStyle = "#f0e2c6"; ctx.fillRect(0, 490, W, 13);
    roundedRect(ctx, 140, 136, 262, 215, 8, "#aa745c");
    roundedRect(ctx, 153, 149, 236, 190, 5, "#a8d7e6");
    ctx.fillStyle = "#fff0ce"; ctx.fillRect(267, 149, 9, 190); ctx.fillRect(153, 240, 236, 9);
    roundedRect(ctx, 780, 428, 260, 104, 13, "#cf845f");
    roundedRect(ctx, 797, 383, 91, 73, 12, "#d99478"); roundedRect(ctx, 910, 383, 106, 73, 12, "#d99478");
    roundedRect(ctx, 590, 445, 28, 112, 6, "#80594a");
    ctx.fillStyle = "#98725c"; ctx.fillRect(0, 555, W, 165);
    return;
  }
  if (kind === "city") {
    for (let i = 0; i < 8; i++) {
      const x = 20 + i * 165, h = 180 + (i * 47 % 170);
      roundedRect(ctx, x, 430 - h, 125, h, 7, ["#9eb1bd", "#798f9c", "#b4a69e"][i % 3]);
      for (let wx = 0; wx < 3; wx++) for (let wy = 0; wy < 4; wy++) {
        ctx.fillStyle = "#ffe4a0"; ctx.fillRect(x + 18 + wx * 34, 450 - h + wy * 35, 13, 17);
      }
    }
    ctx.fillStyle = colors.ground; ctx.fillRect(0, 460, W, 260);
    ctx.fillStyle = "#626a70"; ctx.fillRect(0, 530, W, 190);
    ctx.fillStyle = "#f6d87c"; for (let x = 35; x < W; x += 150) ctx.fillRect(x, 615, 77, 7);
  } else if (kind === "street") {
    ctx.fillStyle = "#b5d294"; ctx.beginPath(); ctx.moveTo(0,430); ctx.lineTo(1280,395); ctx.lineTo(1280,720); ctx.lineTo(0,720); ctx.fill();
    ctx.fillStyle = "#9b9ba1"; ctx.fillRect(0, 495, W, 225);
    ctx.fillStyle = "#d9d5bd"; ctx.fillRect(0, 487, W, 10);
    drawHouse(ctx, 180, 328, .72, "#f2c99e"); drawHouse(ctx, 1040, 324, .69, "#d7b6dc");
    ctx.fillStyle = "#f7e3a1"; for (let x = 30; x < W; x += 140) ctx.fillRect(x, 617, 78, 8);
  } else {
    ctx.fillStyle = colors.hill;
    ctx.beginPath(); ctx.moveTo(0,420); ctx.quadraticCurveTo(220,345,410,431); ctx.quadraticCurveTo(642,352,860,430); ctx.quadraticCurveTo(1090,350,1280,420); ctx.lineTo(1280,720); ctx.lineTo(0,720); ctx.fill();
    ctx.fillStyle = colors.ground; ctx.fillRect(0, 508, W, 212);
    if (kind === "school") {
      drawHouse(ctx, 655, 270, 1.35, "#f1c279");
      ctx.fillStyle = "#df825d"; ctx.fillRect(595, 475, 120, 35);
      for (let x = 625; x < 691; x += 38) { ctx.fillStyle="#a9d8e6"; ctx.fillRect(x, 374, 24, 31); }
      ctx.fillStyle="#7c5c53"; ctx.font="bold 22px sans-serif"; ctx.fillText("SCHOOL", 602, 356);
    } else {
      drawHouse(ctx, 931, 355, .86, "#f2c38d");
      if (kind === "village") drawHouse(ctx, 175, 382, .58, "#dfb0ae");
      if (kind === "night") { ctx.fillStyle="#273d38"; ctx.fillRect(0,500,W,220); }
    }
  }
  for (const [index, item] of objects.entries()) {
    if (item === "tree" && kind !== "room") drawTree(ctx, 1080 + (index % 2) * 80, 512, .8);
    if (item === "bench") {
      roundedRect(ctx, 305, 516, 158, 19, 5, "#9a6849"); roundedRect(ctx, 315, 535, 11, 42, 4, "#76503b"); roundedRect(ctx, 444, 535, 11, 42, 4, "#76503b");
    }
    if (item === "flower") {
      for (let i = 0; i < 7; i++) {
        const x = 500 + i * 26, y = 535 + i % 2 * 12;
        ctx.strokeStyle="#528959"; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(x,y+20); ctx.lineTo(x,y); ctx.stroke();
        ctx.fillStyle=["#f1a4b8","#f4d36f","#b59bea"][i%3]; ctx.beginPath(); ctx.arc(x,y,6,0,Math.PI*2); ctx.fill();
      }
    }
    if (item === "lamp") {
      roundedRect(ctx, 185, 383, 12, 144, 5, "#59616b"); roundedRect(ctx, 160, 371, 61, 25, 7, "#f4d77c");
    }
    if (item === "cloud") drawCloud(ctx, 450, 254, .55);
  }
}

function drawKite(ctx, x, y, time) {
  ctx.save(); ctx.translate(x, y + Math.sin(time * 2) * 8); ctx.rotate(Math.sin(time * 1.4) * .07);
  ctx.beginPath(); ctx.moveTo(0,-29); ctx.lineTo(25,0); ctx.lineTo(0,34); ctx.lineTo(-25,0); ctx.closePath();
  ctx.fillStyle="#f47e87"; ctx.fill(); ctx.strokeStyle="#fff0d6"; ctx.lineWidth=3; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0,34); ctx.quadraticCurveTo(-22,70,10,95); ctx.strokeStyle="#634d6e"; ctx.lineWidth=2; ctx.stroke();
  for (let i=0;i<3;i++){const yy=48+i*17;ctx.fillStyle=i%2?"#ffd166":"#75c9bb";ctx.beginPath();ctx.moveTo(-8,yy);ctx.lineTo(7,yy+5);ctx.lineTo(-3,yy+13);ctx.fill();}
  ctx.restore();
}

function drawCharacter(ctx, character, index, time, motion, speaking, expression, dialogue, subtitleStart, subtitleEnd) {
  const offset = index === 0 ? 0 : (index % 2 ? -225 : 225);
  let x = 640 + offset;
  const phase = time * (motion === "run" ? 11 : 5) + index;
  const stepping = motion === "walk" || motion === "run";
  if (stepping) x += Math.sin(phase) * (motion === "run" ? 15 : 8);
  if (motion === "walk" && time < 5) x += Math.sin(phase) * 20;
  const bob = Math.sin(time * 2.4 + index) * 3 + (stepping ? Math.abs(Math.sin(phase)) * 7 : 0);
  const skin = character.skin || "#e8ad82", hair = character.hair || "#392b35", shirt = character.shirt || "#ee785f", pants = character.pants || "#4b5e91";
  ctx.save(); ctx.translate(x, 500 - bob);
  ctx.scale(character.body === "slim" ? .88 : character.body === "round" ? 1.1 : 1, character.body === "round" ? 1.03 : 1);
  const legSwing = stepping ? Math.sin(phase) * (motion === "run" ? 19 : 11) : 0;
  ctx.strokeStyle=pants; ctx.lineWidth=24; ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(-13,50); ctx.lineTo(-16-legSwing,109); ctx.moveTo(13,50); ctx.lineTo(16+legSwing,109); ctx.stroke();
  ctx.strokeStyle="#463d47"; ctx.lineWidth=13; ctx.beginPath(); ctx.moveTo(-16-legSwing,109); ctx.lineTo(-27-legSwing,111); ctx.moveTo(16+legSwing,109); ctx.lineTo(29+legSwing,111); ctx.stroke();
  ctx.fillStyle=shirt; ctx.beginPath(); ctx.roundRect(-42,-40,84,103,23); ctx.fill();
  ctx.fillStyle=character.accent||"#ffd166"; ctx.beginPath(); ctx.arc(0,6,5,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle=skin; ctx.lineWidth=17; ctx.lineCap="round";
  const wave = motion === "wave" ? Math.sin(time * 7) * .25 : 0;
  ctx.beginPath(); ctx.moveTo(-35,-16); ctx.lineTo(-55,21); ctx.moveTo(35,-16); ctx.lineTo(55,21); ctx.stroke();
  ctx.save(); ctx.translate(48, -22); ctx.rotate(-.8 - wave); ctx.strokeStyle=skin; ctx.lineWidth=14; ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(4,-35); ctx.stroke();
  if (motion === "wave") { for (let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(3,-34);ctx.lineTo(-5+i*8,-52);ctx.stroke();} }
  ctx.restore();
  ctx.fillStyle=skin; ctx.beginPath(); ctx.ellipse(0,-73,39,47,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=hair; ctx.beginPath(); ctx.moveTo(-39,-74); ctx.quadraticCurveTo(-47,-128,-8,-126); ctx.quadraticCurveTo(33,-137,42,-94); ctx.quadraticCurveTo(23,-107,10,-109); ctx.quadraticCurveTo(-7,-87,-37,-94); ctx.closePath(); ctx.fill();
  if (character.hairStyle === "short") { ctx.beginPath();ctx.ellipse(0,-108,38,19,0,Math.PI,Math.PI*2);ctx.fill(); }
  ctx.fillStyle="#fff"; ctx.beginPath(); ctx.ellipse(-14,-73,8,11,0,0,Math.PI*2); ctx.ellipse(14,-73,8,11,0,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle=hair; ctx.lineWidth=2.5; ctx.beginPath();
  if (expression === "sad") { ctx.moveTo(-21,-88);ctx.lineTo(-9,-85);ctx.moveTo(9,-85);ctx.lineTo(21,-88); }
  else if (expression === "surprised") { ctx.moveTo(-22,-88);ctx.quadraticCurveTo(-14,-94,-7,-87);ctx.moveTo(7,-87);ctx.quadraticCurveTo(14,-94,22,-88); }
  else { ctx.moveTo(-21,-86);ctx.lineTo(-8,-86);ctx.moveTo(8,-86);ctx.lineTo(21,-86); }
  ctx.stroke();
  const blink = motion === "blink" && Math.sin(time * 3.2) > .94;
  ctx.fillStyle="#372d3a"; ctx.beginPath();
  if (blink) { ctx.fillRect(-20,-74,12,2);ctx.fillRect(8,-74,12,2); }
  else { ctx.arc(-14,-73,4,0,Math.PI*2);ctx.arc(14,-73,4,0,Math.PI*2); }
  ctx.fill();
  const isTalking = speaking || motion === "talk";
  if (isTalking) {
    const syllables = Array.from(dialogue || "").filter(char => !/\s/.test(char));
    const start = Number(subtitleStart || 0), duration = Math.max(.25, Number(subtitleEnd || start + 1) - start);
    const position = Math.max(0, Math.min(.999, (time - start) / duration));
    const glyph = syllables[Math.floor(position * syllables.length)] || " ";
    const closed = /[मबपफभmmpbf]/i.test(glyph) || /[।,!?]/.test(glyph);
    const open = /[अआइईउऊएऐओऔािीुूृॄेैोौंःaieuo]/i.test(glyph);
    if (closed) {
      ctx.strokeStyle="#9f4e53"; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(-6,-47); ctx.lineTo(6,-47); ctx.stroke();
    } else {
      ctx.fillStyle="#9f4e53"; ctx.beginPath();
      ctx.ellipse(0,-47,open?7:9,open?9:4,0,0,Math.PI*2); ctx.fill();
    }
  } else if (expression === "surprised") {
    ctx.fillStyle="#9f4e53"; ctx.beginPath(); ctx.ellipse(0,-48,6,9,0,0,Math.PI*2); ctx.fill();
  } else {
    ctx.strokeStyle="#7a493e"; ctx.lineWidth=2.5; ctx.beginPath();
    if (expression === "sad") ctx.arc(0,-38,9,Math.PI+.25,Math.PI*2-.25);
    else if (expression === "happy") ctx.arc(0,-58,11,.05,Math.PI-.05);
    else ctx.arc(0,-55,8,.12,Math.PI-.12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSubtitles(ctx, text) {
  text = text.trim();
  if (!text) return;
  ctx.font = "600 25px 'Noto Sans Devanagari', 'Nirmala UI', sans-serif";
  const maxTextWidth = 1020;
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > maxTextWidth) {
      lines.push(line);
      line = word;
    } else line = candidate;
  }
  if (line) lines.push(line);
  const lineHeight = 32;
  const boxWidth = Math.min(1080, Math.max(...lines.map(item => ctx.measureText(item).width)) + 42);
  const boxHeight = lines.length * lineHeight + 20;
  const boxY = H - boxHeight - 15;
  roundedRect(ctx, (W-boxWidth)/2, boxY, boxWidth, boxHeight, 12, "rgba(12,14,20,.78)");
  ctx.fillStyle="#fff"; ctx.textAlign="center"; ctx.textBaseline="middle";
  lines.forEach((item,index)=>ctx.fillText(item, W/2, boxY + 10 + lineHeight * (index + .5), maxTextWidth));
}

export function renderFrame(canvas, project, scene, seconds, speaking = false, transition = null) {
  if (!canvas || !scene) return;
  const ctx = canvas.getContext("2d");
  const width = canvas.width, height = canvas.height;
  ctx.save();
  const scale = Math.max(width / W, height / H);
  ctx.translate((width - W * scale) / 2, (height - H * scale) / 2);
  ctx.scale(scale, scale);
  ctx.clearRect(0, 0, W, H);
  const cameraZoom = Number(scene.zoom || 1) + (scene.camera === "push" ? Math.min(.09, seconds * .012) : 0);
  const cameraPan = Number(scene.pan || 0) + (scene.camera === "pan" ? Math.sin(seconds * .3) * 32 : 0);
  ctx.translate(W / 2 + cameraPan, H / 2);
  ctx.scale(cameraZoom, cameraZoom);
  ctx.translate(-W / 2, -H / 2);
  drawBackground(ctx, scene.background, scene.objects || [], seconds);
  if ((scene.objects || []).includes("kite")) drawKite(ctx, 870, 249, seconds);
  const cast = (scene.characterIds || []).map(id => project.characters.find(character => character.id === id)).filter(Boolean);
  const speakerId = scene.speakerId || scene.characterIds?.[0];
  cast.slice(0, 4).forEach((character,index) => {
    const isSpeaker = character.id === speakerId;
    const motion = scene.motion === "talk" && !isSpeaker ? "idle" : scene.motion || "idle";
    drawCharacter(ctx, character, index, seconds, motion, speaking && isSpeaker, scene.expression || "neutral", scene.dialogue, scene.subtitleStart, scene.subtitleEnd);
  });
  if (scene.subtitles !== false && scene.dialogue && seconds >= Number(scene.subtitleStart || 0) && seconds <= Number(scene.subtitleEnd || scene.duration)) drawSubtitles(ctx, scene.dialogue);
  ctx.restore();
  if (transition && transition.progress < 1) {
    ctx.save();
    if (transition.type === "dissolve" && transition.frame) {
      ctx.globalAlpha = 1 - transition.progress;
      ctx.drawImage(transition.frame, 0, 0, width, height);
    } else {
      ctx.globalAlpha = 1 - transition.progress;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }
}

export function backgroundPreview(kind = "village") {
  const colors = palettes[kind] || palettes.village;
  return `<svg viewBox="0 0 320 120" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="120" fill="${colors.sky}"/><circle cx="266" cy="27" r="13" fill="${colors.sun}"/><path d="M0 75Q40 52 93 73T190 70T320 72V120H0Z" fill="${colors.hill}"/><path d="M0 85Q70 67 140 86T320 83V120H0Z" fill="${colors.ground}"/><path d="M189 58l27-23 27 23v32h-54z" fill="#f3bd83"/><path d="M182 60l34-29 34 29" fill="#cf8067"/><rect x="208" y="69" width="13" height="21" rx="2" fill="#79534a"/><circle cx="83" cy="63" r="19" fill="#559968"/><rect x="79" y="68" width="8" height="24" rx="3" fill="#906348"/></svg>`;
}
