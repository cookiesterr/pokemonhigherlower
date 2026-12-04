const STAT_NAMES = ["HP", "ATTACK", "DEFENSE", "SP. ATK", "SP. DEF", "SPEED"];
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
  document.getElementById("stat-name").innerText = statLabel;

  document.getElementById("left-name").innerText = leftMon.name;
  document.getElementById("left-img").src = leftMon.sprite;
  document.getElementById("left-stat-label").innerText = `BASE ${statLabel}`;
  document.getElementById("left-val").innerText = leftMon.stats[currentStatIndex];


  document.getElementById("right-name").innerText = rightMon.name;
  document.getElementById("right-img").src = rightMon.sprite;
  document.getElementById("right-stat-label").innerText = `BASE ${statLabel}`;

  document.getElementById("action-menu").classList.remove("hidden");
  document.getElementById("right-readout").classList.add("hidden");

  document.getElementById("dialogue-text").innerText = 
   `Does ${rightMon.name.toUpperCase()} have HIGHER or LOWER ${statLabel} than ${leftMon.name.toUpperCase()}?`;
}

async function initGame() {
  isLocked = true;
  score = 0;
  document.getElementById("score").innerText = score;
  document.getElementById("dialogue-text").innerText = "Searching tall grass...";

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

  document.getElementById("action-menu").classList.add("hidden");
  document.getElementById("right=val").innerText = rightVal;
  document.getElementById("right-readout").classList.remove("hidden");

  const isCorrect= 
    (choice === "higher" && rightVal >= leftVal) ||
    (choice === "lower" && rightVal <= leftVal);

  if (isCorrect) {
    score++;
    document.getElementById("score").innerText = score;
    document.getElementById("dialogue-text").innerText = 
     `Super effective! ${rightMon.name.toUpperCase()} has ${rightVal} ${statLabel}!`;
    setTimeout(async () => {
      leftMon = rightMon;
      rightMon = await fetchRandomPokemon();
      pickRandomStat();
      updateUI();
      isLocked = false;
    }, 1500);
  } else {
    document.getElementById("dialogue-text").innerText =
     `Not Very Effective! ${rightMon.name.toUpperCase()} had ${rightVal} ${statLabel}. Restarting...`;
    setTimeout(() => initGame(), 1500);
  }
}

initGame();