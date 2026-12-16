const STAT_NAMES = ["HP", "ATTACK", "DEFENSE", "SP. ATK", "SP. DEF", "SPEED"];

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise ((resolve)=>setTimeout(resolve,ms));
const ui = {
  statName: $("stat-name"),
  leftName: $("left-name"),
  leftImg: $("left-img"),
  leftStatLabel: $("left-stat-label"),
  leftVal: $("left-val"),
  rightName: $("right-name"),
  rightImg: $("right-img"),
  rightStatLabel: $("right-stat-label"),
  rightVal: $("right-val"),
  actionMenu: $("action-menu"),
  rightReadout: $("right-readout"),
  dialogue: $("dialogue-text"),
  score: $("score"),
  highScore: $("high-score"),
  modal: $("gameover-modal"),
  modalMsg: $("gameover-msg"),
  finalScore: $("final-score"),
  startModal: $("start-modal"),
  startBest: $("start-best"),
  pokeball: $("pokeball"),
  leftCaughtIcon:$("left-caught-icon"),
  rightCaughtIcon: $("right-caught-icon"),
  rightBox: document.querySelector(".right-panel .status-box")
};

let leftMon = null;
let rightMon = null;
let currentStatIndex = 0;
let score = 0;
let highScore = Number(localStorage.getItem("pokeRetroHigh")) || 0;
ui.highScore.innerText = highScore;
ui.startBest.innerText = highScore;
let isLocked = false;

const dexKey = "pokeRetroDex";
const catalogKey="pokeRetroCatalog"
const maxMon = 649;
const ballIcon="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png";

const typeIds = {
  normal: 1, fighting: 2, flying: 3, poison: 4, ground: 5, rock: 6, bug: 7, ghost: 8, steel: 9, fire: 10, water: 11, grass: 12, electric: 13, psychic: 14, ice: 15, dragon: 16, dark: 17,
};

const DEX_STAT_LABELS = ["HP", "ATK", "DEF", "SP.ATK", "SP.DEF", "SPD"];

let dexFilter="all";
let selectedDexId=1;

let dex = loadDex();
let catalog = [];

updateDexCount();

function loadDex() {
  try {
    const parsed = JSON.parse(localStorage.getItem(dexKey));
    if (parsed && typeof parsed.entries === "object") return parsed;
  } catch (e) {}
  return {entries: {}};
}

function saveDex() {
  localStorage.setItem(dexKey, JSON.stringify(dex));
  updateDexCount();
}

function updateDexCount() {
  const caughtCount= Object.values(dex.entries).filter((e)=>e.caught>0).length;
  const titleCount= $("title-dex-count");
  const drawerProgress=$("dex-progress");
  if (titleCount) titleCount.innerText = `${caughtCount}/${maxMon}`;
  if (drawerProgress) drawerProgress.innerText = `CAUGHT: ${caughtCount}/${maxMon}`;
}

function logMon(mon, statIndex, isCaught = false) {
  if(!mon || mon.id < 1 || mon.id>maxMon)return;

  const key= String(mon.id);
  const entry=dex.entries[key] || {
    id: mon.id,
    name: mon.name,
    types: mon.types || [],
    seen: 0,
    caught: 0,
    unlockedStats: [false, false, false, false, false, false],
  };

  if (mon.types?.length) entry.types = mon.types;
  if (mon.stats?.length) entry.stats = mon.stats;
  if (mon.cry) entry.cry = mon.cry;

  if(isCaught) {
    entry.caught += 1;
    if (entry.seen < entry.caught) entry.seen=entry.caught;
    entry.unlockedStats = [true, true, true, true, true, true];
  } else {
    entry.seen +=1;
    if(typeof statIndex === "number") entry.unlockedStats[statIndex] = true;
  }

  dex.entries[key] = entry;
  saveDex();
}

function syncBallIcon (iconEl, mon, isNewCounter = false, justCaught = false) {
  const entry = dex.entries[String(mon.id)];

  if (entry && entry.caught >0) {
    iconEl.classList.remove("hidden", "seen-only", "just-caught");
    iconEl.title ="Caught in Pokedex";
    if (justCaught) {
      void iconEl.offsetWidth;
      iconEl.classList.add("just-caught");
    }
    return;
  }

  const priorSeen = entry ? entry.seen - (isNewCounter ? 1 : 0) : 0;
  if(priorSeen > 0) {
    iconEl.classList.remove ("hidden", "just-caught");
    iconEl.classList.add ("seen-only");
    iconEl.title = "Seen in Pokedex";
  } else {
    iconEl.classList.add("hidden");
    iconEl.classList.remove("seen-only", "just-caught");
  }
}

async function loadCatalog() {
  try {
    const parsed = JSON.parse(localStorage.getItem(catalogKey));
    if (Array.isArray(parsed) && parsed.length === maxMon) {
      catalog=parsed;
      return;
    }
  } catch (e) {}

  try {
    const res=await fetch(`https://pokeapi.co/api/v2/pokemon?limit=${maxMon}`);
    if (!res.ok) return;
    const data = await res.json();
    catalog = data.results.map((item, idx) => ({
      id: idx +1,
      name: item.name.replace("-", " "),
    }));
    localStorage.setItem(catalogKey, JSON.stringify(catalog));
  } catch (e) {}
}

loadCatalog();

const titleMusic = new Audio("phltitlescreen.mp3");
titleMusic.loop = true;
titleMusic.volume = 0.5;

const gameMusic = new Audio("phlcrop1.mp3")
gameMusic.loop = true;
gameMusic.volume = 0.5;

const clickSound = new Audio("phlbuttonclick.mp3");
clickSound.volume = 0.8;

titleMusic.play().catch(() => {
  const unlockTitleAudio = () => {
    if (!ui.startModal.classList.contains("hidden")) {
      titleMusic.play().catch(() => {});
    }
    document.removeEventListener("pointerdown", unlockTitleAudio);
    document.removeEventListener("keydown", unlockTitleAudio);
  };
  document.addEventListener("pointerdown", unlockTitleAudio);
  document.addEventListener("keydown", unlockTitleAudio);
});

document.addEventListener("click", (e) => {
  if (e.target.closest(".retro-btn, .press-start-btn")) {
    clickSound.currentTime = 0;
    clickSound.play().catch(() => {});
  }
});

function preloadImage(url) {
  return new Promise((resolve)=> {
    if(!url) return resolve();
    const img = new Image();
    img.onload = resolve;
    img.onerror = resolve;
    img.src = url;
    setTimeout(resolve, 2500);
  });
}
async function fetchRandomPokemon(retries = 3) {
  for (let attempt = 0; attempt < retries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(()=> controller.abort(), 3500);

    try {
      const id = Math.floor(Math.random()*maxMon)+1;
      const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`, {
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();

      const animatedSprite = data.sprites.versions?.["generation-v"]?.["black-white"]?.animated?.front_default;
      const spriteUrl = animatedSprite || data.sprites.front_default;

      await preloadImage(spriteUrl);

      return {
        id: data.id,
        name: data.name.replace("-"," "),
        types: data.types.map((t)=>t.type.name),
        sprite: spriteUrl,
        stats: data.stats.map((s) => s.base_stat),
        cry: data.cries?.latest || null,
      };
    } catch (err) {

    } finally {
      clearTimeout(timeoutId);
    }
  }

  return {
    name: "Pikachu",
    sprite:"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/25.gif",
    stats: [35, 55, 40, 50, 50, 90],
    cry: null,
  };
}

function pickRandomStat() {
  currentStatIndex = Math.floor(Math.random()*STAT_NAMES.length);
}

function playCry(cryUrl) {
  if (!cryUrl) return;
  const audio = new Audio(cryUrl);
  audio.volume = 0.25;
  audio.play().catch(() => {});
}

function updateUI() {
  const statLabel = STAT_NAMES[currentStatIndex];
  ui.statName.innerText = statLabel;

  ui.leftName.innerText = leftMon.name;
  syncBallIcon(ui.leftCaughtIcon, leftMon, false, false);
  ui.leftImg.src = leftMon.sprite;
  ui.leftStatLabel.innerText = `BASE ${statLabel}`;
  ui.leftVal.innerText = leftMon.stats[currentStatIndex];

  ui.rightName.innerText = rightMon.name;
  syncBallIcon(ui.rightCaughtIcon, rightMon, true, false);
  ui.rightImg.src = rightMon.sprite;
  ui.rightStatLabel.innerText = `BASE ${statLabel}`;

  ui.pokeball.className = "pokeball hidden";
  ui.leftImg.classList.remove("hidden", "invisible", "send-out");
  ui.rightImg.classList.remove("hidden", "invisible", "absorb-mon", "wild-slide-in")
  ui.rightBox?.classList.remove("hidden", "invisible");

  ui.actionMenu.classList.remove("hidden");
  ui.rightReadout.classList.add("hidden");

  ui.dialogue.innerText = 
   `Does ${rightMon.name.toUpperCase()} have HIGHER or LOWER ${statLabel} than ${leftMon.name.toUpperCase() }?`;
}

async function initGame() {
  isLocked = true;
  score = 0;
  ui.score.innerText = score;
  ui.dialogue.innerText = "Searching tall grass...";
  ui.modal.classList.add("hidden");

  gameMusic.currentTime = 0;
  gameMusic.play().catch(() => {});

  leftMon = await fetchRandomPokemon();
  rightMon = await fetchRandomPokemon();
  pickRandomStat();
  logMon(leftMon, currentStatIndex, false);
  logMon(rightMon, currentStatIndex, false);
  updateUI();
  isLocked = false;
}

async function makeGuess(choice) {
  if(isLocked) return;
  isLocked = true;

  const leftVal = leftMon.stats[currentStatIndex];
  const rightVal = rightMon.stats[currentStatIndex];
  const statLabel = STAT_NAMES[currentStatIndex];

  ui.actionMenu.classList.add("hidden");
  ui.rightVal.innerText = rightVal;
  ui.rightReadout.classList.remove("hidden");
  playCry(rightMon.cry);

  const isCorrect= 
    (choice === "higher" && rightVal >= leftVal) ||
    (choice === "lower" && rightVal <= leftVal);

  if (isCorrect) {
    score++;
    ui.score.innerText = score;
    if (score > highScore) {
    highScore = score;
    localStorage.setItem("pokeRetroHigh", highScore);
    ui.highScore.innerText = highScore;
    ui.startBest.innerText = highScore;
  }
  logMon(rightMon, currentStatIndex, true);
  await playCatchSequence();
  } else {
    gameMusic.pause();
    gameMusic.currentTime = 0;
  ui.dialogue.innerText =
    `Not very effective... ${rightMon.name.toUpperCase()} had ${rightVal} ${statLabel}.`;

  await wait(1400);
  if (ui.modalMsg) {
    ui.modalMsg.innerText = 
   `${rightMon.name.toUpperCase()} had ${rightVal} ${statLabel} vs ${leftMon.name.toUpperCase()}'s ${leftVal}.`;}
  if(ui.finalScore) ui.finalScore.innerText = score;
  const bestEl = $("gameover-best");
  if (bestEl) bestEl.innerText = highScore;
  ui.modal.classList.remove("hidden");
  isLocked = false;
  }
}

async function playCatchSequence() {
  try {
  const caughtName = rightMon.name.toUpperCase();
  const nextChallengerPromise = fetchRandomPokemon();

  ui.dialogue.innerText = "Go! POKé BALL!";
  ui.pokeball.className = "pokeball throw";
  await wait(450);

  ui.rightImg.classList.add("absorb-mon");
  await wait(350);
  ui.rightImg.classList.add("invisible");

  ui.pokeball.className = "pokeball wobble";
  await wait(950);

  ui.pokeball.classList.add("caught");
  ui.dialogue.innerText = `GOTCHA! ${caughtName} was caught!`;
  syncBallIcon(ui.rightCaughtIcon, rightMon, false, true);
  await wait(900);

  const nextChallenger=await nextChallengerPromise;

  ui.pokeball.className = "pokeball hidden";
  ui.rightBox?.classList.add("invisible");

  leftMon=rightMon;
  rightMon=nextChallenger;
  pickRandomStat();
  logMon(rightMon, currentStatIndex, false);

  const nextStatLabel = STAT_NAMES[currentStatIndex];
  ui.statName.innerText=nextStatLabel;
  ui.leftName.innerText=leftMon.name;
  ui.leftImg.src = leftMon.sprite;
  ui.leftStatLabel.innerText=`BASE ${nextStatLabel}`;
  ui.leftVal.innerText=leftMon.stats[currentStatIndex];
  ui.dialogue.innerText=`GO! ${leftMon.name.toUpperCase()}!`;

  ui.leftImg.classList.add("send-out");
  playCry(leftMon.cry);
  await wait(450);
  ui.leftImg.classList.remove("send-out");

  updateUI();
  ui.rightImg.classList.add("wild-slide-in");
  await wait(500);
  ui.rightImg.classList.remove("wild-slide-in");
 }finally {
  isLocked=false;
 }
}

function startGame() {
  titleMusic.pause();
  titleMusic.currentTime = 0;

  ui.startModal.classList.add("hidden");
  initGame();
}

function goHome() {
  $("gameover-modal")?.classList.add("hidden");
  $("pokedex-modal")?.classList.add("hidden");
  if (ui.startBest) ui.startBest.innerText = highScore;
  updateDexCount();
  $("start-modal")?.classList.remove("hidden");

  gameMusic.pause();
  gameMusic.currentTime = 0;
  titleMusic.currentTime  = 0;
  titleMusic.play().catch(()=>{});
}

function padDexId(id) {
  return String(id).padStart(3, "0");
}

function getDexSpriteUrl(id) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/${id}.gif`;
}

function getStaticSpriteUrl(id) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
}

async function openDex(targetId=null) {
  if (!catalog.length) await loadCatalog();
  updateDexCount();

  if (targetId) {
    selectedDexId = Number(targetId);
  } else {
    const loggedIds = Object.entries(dex.entries)
    .filter(([, e])=>e && (e.seen > 0 || e.caught > 0))
    .map(([key, e])=> Number(e.id || key))
    .filter((id)=>Number.isFinite(id)&& id>0)
    .sort((a,b)=> a - b);
    selectedDexId=loggedIds.length ? loggedIds[0] : 1;
  }

  renderDexList();
  selectedDexEntry(selectedDexId);
  $("pokedex-modal").classList.remove("hidden");
}

function closeDex() {
  $("pokedex-modal").classList.add("hidden");
}

function onDexBackdrop(e) {
  if (e.target.id === "pokedex-modal") closeDex();
}

function setDexFilter(filter) {
  dexFilter = filter;
  document.querySelectorAll(".dex-filter-btn").forEach((btn)=> {
    btn.classList.toggle("active", btn.dataset.filter === filter);
  });
  renderDexList();
}

function renderDexList() {
  const listEl = $("dex-list");
  const query = ($("dex-search")?.value || "").trim().toLowerCase();

  const filtered=catalog.filter((item)=> {
    const entry= dex.entries[String(item.id)];
    const isCaught = entry && entry.caught>0;
    const hasBeenSeen = entry && entry.seen > 0;
    const isUnlocked = studyMode || hasBeenSeen;

    if (dexFilter==="caught" && !isCaught) return false;
    if (dexFilter==="seen" && !hasBeenSeen) return false;

    if (query) {
      const cleanNum = query.replace(/^#/,"");
      const matchesNum=padDexId(item.id).includes(cleanNum) || String(item.id) === cleanNum;
      const matchesName= isUnlocked && item.name.toLowerCase().includes(query);
      return matchesNum || matchesName;
    }
    return true;
  });

  if (!filtered.length) {
    listEl.innerHTML = `<p class="dex-empty-msg">NO POKEMON FOUND.</p>`;
    return;
  }

  listEl.innerHTML = filtered
  .map((item)=> {
    const entry=dex.entries[String(item.id)];
    const isCaught= entry && entry.caught >0;
    const hasBeenSeen  = entry && entry.seen >0;
    const isUnlocked  = studyMode || hasBeenSeen;
    const displayName = isUnlocked ? item.name : "???";
    const ballHtml=isCaught
    ? `<img class="dex-row-ball" src="${ballIcon}" alt="Caught">`
    : hasBeenSeen
    ? `<img class="dex-row-ball seen-only" src="${ballIcon}" alt="Seen">`
    : "";

    return `
      <button
      class="dex-row ${item.id === selectedDexId ? "selected" : ""}"
      data-id="${item.id}"
      onclick="selectedDexEntry(${item.id})"
      >
      <span class="dex-row-num">#${padDexId(item.id)}</span>
      <img
      class="dex-row-sprite ${isUnlocked ? "" : "silhouette"}"
      src="${getStaticSpriteUrl(item.id)}"
      alt="${displayName}"
      loading="lazy"
      >
      <span class="dex-row-name">${displayName}</span>
      ${ballHtml}
      </button>
    `;
  })
  .join("");
}

function playDexCry() {
  const entry=dex.entries[String(selectedDexId)];
  if(!studyMode && (!entry || entry.seen < 1)) return;
  const cryUrl =
  entry?.cry || `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${selectedDexId}.ogg`;
  const audio = new Audio(cryUrl);
  audio.volume = 0.4;
  audio.play().catch(()=>{});
}

function renderDexTypes(types, isUnlocked) {
  const container = $("dex-detail-types");
  if (!isUnlocked || !types || !types.length) {
    container.innerHTML = "";
    return;
  }

  container.innerHTML = types
  .map((type)=>{
    const typeId = typeIds[type];
    if (!typeId) {
      return `<span class="dex-type-pill">${type}</span>`;
    }
    const url = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/types/generation-v/black-white/${typeId}.png`;
    return `<img class="dex-type-sprite" src="${url}" alt="${type}" title="${type.toUpperCase()}">`;
  })
  .join("");
}

function renderDexStats(entry) {
  const box = $("dex-stats-box");
  const isUnlocked = studyMode || (entry && entry.seen > 0);
  let allUnlocked = true;
  let total=0;

  box.innerHTML = DEX_STAT_LABELS.map((label, idx)=> {
    const statRevealed = isUnlocked && Array.isArray(entry?.stats) && (studyMode || entry.unlockedStats?.[idx]);
    const val = statRevealed ? entry.stats[idx] : null;

    if (val !== null) {
      total += val;
    } else {
      allUnlocked = false;
    }

    const pct = val !== null ? Math.min(100, Math.round((val/180)*100)) : 0;
    const tier = val !== null && val < 60 ? "low" : val !== null && val < 95 ? "mid" : "";

    return `
      <div class="dex-stats-row">
      <span class="dex-stat-label">${label}</span>
      <span class="dex-stat-val">${val !== null ? val : "???"}</span>
      <div class="dex-stat-track">
      <div class="dex-stat-fill ${tier}" style="width: ${pct}%"></div>
      </div>
      </div>
    `;
  }).join("");

  $("dex-bst-val").innerText = allUnlocked && Array.isArray(entry?.stats) ? total : "???";
}

async function fetchDexSpeciesData(id) {
  const key = String(id);
  const catalogItem = catalog.find((m)=>m.id === id);
  const entry = dex.entries[key] || {
    id,
    name: catalogItem?.name || "",
    seen: 0,
    caught: 0,
    unlockedStats: [false, false, false, false, false, false],
  };
  if (!studyMode && entry.seen < 1) return;

  let changed= false;
  if (!entry.id) {
    entry.id = id;
    changed = true;
  }

  if (!entry.stats || !entry.types?.length) {
    try {
      const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
      if (res.ok) {
        const data = await res.json();
        entry.types = data.types.map((t)=>t.type.name);
        entry.stats = data.stats.map((s)=>s.base_stat);
        if (data.cries?.latest) entry.cry = data.cries.latest;
        changed = true;
      }
    } catch (e) {}
  }

  if (!entry.flavor) {
    try {
      const res = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}`);
      if (res.ok) {
        const species = await res.json();
        const enEntry = 
        species.flavor_text_entries.find(
          (f) => f.language.name === "en" && (f.version.name === "black" || f.version.name === "white")
        ) || species.flavor_text_entries.find((f)=>f.language.name === "en");

        if (enEntry) {
          entry.flavor = enEntry.flavor_text
          .replace(/[\f\n\r]+/g, " ")
          .replace(/[\f\n\r]+/g, " ")
          .replace(/\s+/g, " ")
          .trim();
          changed = true;
        }
      }
    } catch (e) {}
  }

  if (changed) {
    dex.entries[key] = entry;
    saveDex();
  }

  if(selectedDexId === id) {
    renderDexTypes(entry.types, true);
    renderDexStats(entry);
    $("dex-flavor-text").innerText = entry.flavor || "NO POKEDEX ENTRY AVAILABLE.";
  }
}

function selectedDexEntry(id) {
  id = Number(id) || 1;
  selectedDexId = id;
  document.querySelectorAll(".dex-row").forEach((row)=> {
    row.classList.toggle("selected", Number(row.dataset.id) ===id);
  });

  const item= catalog.find((m)=> m.id === id) || {id, name: "???"};
  const entry= dex.entries[String(id)];
  const isCaught = entry && entry.caught >0;
  const hasBeenSeen = entry && entry.seen >0;
  const isUnlocked = studyMode || hasBeenSeen;

  $("dex-detail-id").innerText = `#${padDexId(id)}`;
  $("dex-detail-name").innerText = isUnlocked ? item.name : "???";
  $("dex-cry-btn").classList.toggle("hidden", !isUnlocked);

  const cryBtn = $("dex-cry-btn");
  cryBtn.classList.toggle("hidden", !isUnlocked);

  const spriteEl = $("dex-detail-sprite");
  spriteEl.onerror = () => {
    spriteEl.onerror=null;
    spriteEl.src= getStaticSpriteUrl(id);
  };
  spriteEl.src=getDexSpriteUrl(id);
  spriteEl.classList.toggle("silhouette", !isUnlocked );

  const ballEl = $("dex-status-ball");
  if (isCaught) {
    ballEl.classList.remove("hidden", "seen-only");
  } else if (hasBeenSeen) {
    ballEl.classList.remove("hidden");
    ballEl.classList.add("seen-only");
  } else {
    ballEl.classList.add("hidden");
  }

  

  renderDexTypes(entry?.types, isUnlocked);
  renderDexStats(entry);

  if (!isUnlocked) {
    $("dex-flavor-text").innerText = "ENCOUNTER THIS POKEMON IN BATTLE TO UNLOCK POKEDEX DATA.";
  } else if (entry?.flavor) {
    $("dex-flavor-text").innerText = entry.flavor;
  } else {
    $("dex-flavor-text").innerText = "LOADING POKEDEX DATA...";
    fetchDexSpeciesData(id);
  }
}

let studyMode = false;

function toggleStudyMode() {
  studyMode = !studyMode;
  const btn = $("dex-study-btn");
  btn.innerText = studyMode ? "STUDY: ON" : "STUDY: OFF";
  btn.classList.toggle("active", studyMode);
  renderDexList();
  selectedDexEntry(selectedDexId);
}

function resetDexData() {
  if (!confirm("Reset all progress? This cannot be undone.")) return;
  dex= {entries: {} };
  saveDex();
  if (typeof updateDexCount === "function") updateDexCount();
  renderDexList();
  selectedDexEntry(selectedDexId);
}