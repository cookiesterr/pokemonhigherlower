const STAT_NAMES = ["HP", "ATTACK", "DEFENSE", "SP. ATK", "SP. DEF", "SPEED"];

const $ = (id) => document.getElementById(id);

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
};

let leftMon = null;
let rightMon = null;
let currentStatIndex = 0;
let score = 0;
let isLocked = false;

async function fetchRandomPokemon() {
  const id = Math.floor(Math.random()*649)+1;
  const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
  const data = await response.json();

  const animatedSprite = data.sprites.versions?.["generation-v"]?.["black-white"]?.animated?.front_default;

  return {
    name: data.name.replace("-",""),
    sprite: animatedSprite || data.sprites.front_default,
    stats: data.stats.map((s) => s.base_stat),
    cry: data.cries?.latest || null
  };
}

function pickRandomStat() {
  currentStatIndex = Math.floor(Math.random()*STAT_NAMES.length);
}

function updateUI() {
  const statLabel = STAT_NAMES[currentStatIndex];
  ui.statName.innerText = statLabel;

  ui.leftName.innerText = leftMon.name;
  ui.leftImg.src = leftMon.sprite;
  ui.leftStatLabel.innerText = `BASE ${statLabel}`;
  ui.leftVal.innerText = leftMon.stats[currentStatIndex];

  ui.rightName.innerText = rightMon.name;
  ui.rightImg.src = rightMon.sprite;
  ui.rightStatLabel.innerText = `BASE ${statLabel}`;

  ui.actionMenu.classList.remove("hidden");
  ui.rightReadout.classList.add("hidden");

  ui.dialogue.innerText = 
   `Does ${rightMon.name.toUpperCase()} have HIGHER or LOWER ${statLabel} than ${leftMon.name.toUpperCase()}?`;
}

async function initGame() {
  isLocked = true;
  score = 0;
  ui.score.innerText = score;
  ui.dialogue.innerText = "Searching tall grass...";

  leftMon = await fetchRandomPokemon();
  rightMon = await fetchRandomPokemon();
  pickRandomStat();
  updateUI();
  isLOcked = false;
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

  const isCorrect= 
    (choice === "higher" && rightVal >= leftVal) ||
    (choice === "lower" && rightVal <= leftVal);

  if (isCorrect) {
    score++;
    ui.score.innerText = score;
    ui.dialogue.innerText = 
     `Super effective! ${rightMon.name.toUpperCase()} has ${rightVal} ${statLabel}!`;
    setTimeout(async () => {
      leftMon = rightMon;
      rightMon = await fetchRandomPokemon();
      pickRandomStat();
      updateUI();
      isLocked = false;
    }, 1500);
  } else {
    ui.dialogue.innerText =
     `Not Very Effective! ${rightMon.name.toUpperCase()} had ${rightVal} ${statLabel}. Restarting...`;
    setTimeout(() => initGame(), 1500);
  }
}

initGame();