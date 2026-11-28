// The Hi page: Adel's drawing comes alive.
// 1. The timeline: the playhead runs slowly from 00s to 20s and back, again and again.
//    On the first run each thing pops in as the playhead passes it; after that, each thing gives a little hop.
// 2. Pointing at a thing makes it hop.
// 3. The portrait: its eyes follow the mouse (sideways only), and on the round picture itself
//    the real photo opens in a circle from the mouse (a tap on a phone).
// 4. The text: letters near the mouse jump and take a color, like the home page,
//    and the stars of a line turn while the mouse is on that line.

const hiStage = document.querySelector(".hi-stage");
const hiReduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hiPieces = Array.from(hiStage.querySelectorAll(".piece"));
const hiRoot = getComputedStyle(document.documentElement);

// ----- 1. The timeline -----
const playhead = hiStage.querySelector(".playhead");
const PLAYHEAD_START = 127;  // in drawing pixels: from 00s...
const PLAYHEAD_END = 2391;   // ...to the blue end of the bar
const PLAYHEAD_HALF = 29;    // half the playhead's width
const RUN_TIME = 7000;       // one way, in milliseconds
const RUN_PAUSE = 600;       // a short rest at each end

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function placePlayhead(x) {
  playhead.style.left = "calc(" + (x - PLAYHEAD_HALF) + " * var(--hi-unit))";
}

function playTimeline() {
  if (hiReduceMotion) {
    hiPieces.forEach(function (piece) { piece.classList.add("is-in"); });
    return;
  }
  let isFirstRun = true;
  let isForward = true;
  let runStart = performance.now();
  let lastX = PLAYHEAD_START;

  function frame(now) {
    const t = Math.min(1, (now - runStart) / RUN_TIME);
    const eased = easeInOut(t);
    const x = isForward
      ? PLAYHEAD_START + (PLAYHEAD_END - PLAYHEAD_START) * eased
      : PLAYHEAD_END - (PLAYHEAD_END - PLAYHEAD_START) * eased;
    placePlayhead(x);

    // The things whose middle the playhead just crossed
    const low = Math.min(lastX, x);
    const high = Math.max(lastX, x);
    hiPieces.forEach(function (piece) {
      const middle = Number(piece.dataset.cx);
      if (middle < low || middle > high) return;
      if (isFirstRun) {
        piece.classList.add("is-in");
      } else {
        piece.classList.remove("is-key");
        void piece.offsetWidth; // starts the hop again
        piece.classList.add("is-key");
      }
    });
    lastX = x;

    if (t < 1) {
      requestAnimationFrame(frame);
      return;
    }
    // At the end of a run: rest a moment, then turn around
    setTimeout(function () {
      if (isFirstRun) hiPieces.forEach(function (piece) { piece.classList.add("is-in"); });
      isFirstRun = false;
      isForward = !isForward;
      runStart = performance.now();
      requestAnimationFrame(frame);
    }, RUN_PAUSE);
  }
  requestAnimationFrame(frame);
}

// The timeline starts once the loading screen and the page change are gone
function pageIsReady() {
  const classes = document.documentElement.classList;
  return !classes.contains("is-loading") && !classes.contains("is-arriving") && !classes.contains("is-transitioning");
}

if (pageIsReady()) {
  playTimeline();
} else {
  const readyWatcher = new MutationObserver(function () {
    if (!pageIsReady()) return;
    readyWatcher.disconnect();
    playTimeline();
  });
  readyWatcher.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
}

// ----- 2. Pointing at a thing makes it hop -----
hiPieces.forEach(function (piece) {
  const hop = piece.querySelector(".hop");
  if (!hop) return; // the portrait shows the photo instead
  piece.addEventListener("pointerenter", function () {
    if (!hiReduceMotion) hop.classList.add("is-hopping");
  });
  hop.addEventListener("animationend", function () { hop.classList.remove("is-hopping"); });
});

// ----- 3. The portrait -----
const portrait = hiStage.querySelector(".portrait");
let photoTapped = false;

// The photo opens from where the mouse is, only while the mouse is on the round picture itself
window.addEventListener("pointermove", function (event) {
  if (event.pointerType !== "mouse") return;
  const box = portrait.getBoundingClientRect();
  const fromMiddleX = event.clientX - (box.left + box.width / 2);
  const fromMiddleY = event.clientY - (box.top + box.height / 2);
  const isInside = Math.hypot(fromMiddleX, fromMiddleY) < (box.width / 2) * 0.96;
  if (isInside) {
    portrait.style.setProperty("--photo-x", ((event.clientX - box.left) / box.width * 100).toFixed(1) + "%");
    portrait.style.setProperty("--photo-y", ((event.clientY - box.top) / box.height * 100).toFixed(1) + "%");
  }
  portrait.classList.toggle("is-photo", isInside || photoTapped);
});

// Phones and tablets: a tap opens the photo, another tap closes it
portrait.addEventListener("click", function (event) {
  if (event.pointerType === "mouse") return;
  photoTapped = !photoTapped;
  portrait.classList.toggle("is-photo", photoTapped);
});

// The eyes follow the mouse sideways (the eyes are thin, so up and down would cut the pupils)
const portraitPupils = Array.from(portrait.querySelectorAll(".hi-pupil"));
const EYE_SIDE = 6; // how far the pupils slide, in the portrait's own units
portraitPupils.forEach(function (pupil, index) {
  pupil.lastElementChild.classList.add("sparkle"); // the little star in each eye twinkles (styles.css)
  if (index === 1) pupil.classList.add("hi-pupil-left");
});

window.addEventListener("pointermove", function (event) {
  const box = portrait.getBoundingClientRect();
  const fromMiddle = event.clientX - (box.left + box.width / 2);
  const slide = Math.max(-1, Math.min(1, fromMiddle / (box.width * 0.6))) * EYE_SIDE;
  portraitPupils.forEach(function (pupil) {
    pupil.style.transform = "translate(" + slide.toFixed(1) + "px, 0)";
  });
});

// ----- 4. The text -----
const hiText = hiStage.querySelector(".hi-text");
const HOP_COLORS = ["--color-hi-pink", "--color-hi-orange", "--color-hi-yellow", "--color-hi-blue"].map(function (name) {
  return hiRoot.getPropertyValue(name).trim();
});
const textLetters = [];

// Each word becomes letters that can jump; the stars stay as they are
hiText.querySelectorAll(".hi-text-line, .phrase").forEach(function (holder) {
  Array.from(holder.childNodes).forEach(function (node) {
    if (node.nodeType !== Node.TEXT_NODE) return;
    const pieces = document.createDocumentFragment();
    const words = node.textContent.split(" ");
    words.forEach(function (word, index) {
      if (word) {
        const wordBox = document.createElement("span");
        wordBox.className = "word";
        wordBox.setAttribute("aria-hidden", "true"); // the whole text is read from the aria-label
        for (const character of word) {
          const letter = document.createElement("span");
          letter.className = "ch";
          letter.textContent = character;
          wordBox.appendChild(letter);
          textLetters.push(letter);
        }
        pieces.appendChild(wordBox);
      }
      if (index < words.length - 1) pieces.appendChild(document.createTextNode(" "));
    });
    holder.replaceChild(pieces, node);
  });
});

// Letters near the mouse jump and take a color for a moment
hiText.addEventListener("pointermove", function (event) {
  if (hiReduceMotion) return;
  const reach = parseFloat(getComputedStyle(hiText).fontSize) * 0.8;
  textLetters.forEach(function (letter) {
    const box = letter.getBoundingClientRect();
    const distance = Math.hypot(box.left + box.width / 2 - event.clientX, box.top + box.height / 2 - event.clientY);
    if (distance > reach) return;
    if (letter.classList.contains("is-lit")) {
      clearTimeout(letter.litTimer);
    } else {
      letter.style.setProperty("--letter-color", HOP_COLORS[Math.floor(Math.random() * HOP_COLORS.length)]);
      letter.classList.add("is-lit");
    }
    letter.litTimer = setTimeout(function () { letter.classList.remove("is-lit"); }, 450);
  });
});

// The stars of a line turn while the mouse is on that line; every other star turns the other way.
// When the mouse leaves, each star finishes its quarter turn softly and rests (a star looks the same every 90°).
hiText.querySelectorAll(".spark").forEach(function (star, index) {
  if (index % 2) star.classList.add("turn-back");
});

hiText.querySelectorAll(".hi-text-line").forEach(function (line) {
  const stars = line.querySelectorAll(".spark");
  line.addEventListener("pointerenter", function () {
    if (hiReduceMotion) return;
    stars.forEach(function (star) {
      star.style.transition = "none";
      star.style.rotate = "";
    });
    line.classList.add("is-spinning");
  });
  line.addEventListener("pointerleave", function () {
    if (!line.classList.contains("is-spinning")) return;
    const turns = Array.from(stars).map(function (star) {
      const style = getComputedStyle(star);
      return { angle: parseFloat(style.rotate) || 0, isBack: style.animationDirection === "reverse" };
    });
    line.classList.remove("is-spinning");
    stars.forEach(function (star, index) {
      const turn = turns[index];
      star.style.transition = "none";
      star.style.rotate = turn.angle + "deg"; // stays where the turning left it...
      void star.offsetWidth;
      star.style.transition = "";            // ...then settles (styles.css)
      const rest = (turn.isBack ? Math.floor(turn.angle / 90) : Math.ceil(turn.angle / 90)) * 90;
      star.style.rotate = rest + "deg";
    });
  });
});
