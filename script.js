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

let dex = loadDex();
let catalog = [];

function loadDex() {
  try {
    const parsed = JSON.parse(localStorage.getItem(dexKey));
    if (parsed && typeof parsed.entries === "object") return parsed;
  } catch (e) {}
  return {entries: {}};
}

function saveDex() {
  localStorage.setItem(dexKey, JSON.stringify(dex));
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
      name: item.name.replace("-", ""),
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
        name: data.name.replace("-",""),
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
  ui.modalMsg.innerText = 
   `${rightMon.name.toUpperCase()} had ${rightVal} ${statLabel} vs ${leftMon.name.toUpperCase()}'s ${leftVal}.`;
  ui.finalScore.innerText = score;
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
