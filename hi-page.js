// The Hi page: Adel's drawing comes alive.
// 1. (The timeline was removed, 29.11.2026.)
// 2. Pointing at a thing with the mouse (or tapping it on a phone) plays its own little animation.
// 3. The portrait: its eyes follow the mouse (sideways only), and on the round picture itself
//    the real photo opens in a circle from the mouse (a tap on a phone).
// 4. The text: letters near the mouse jump and take a color, like the home page,
//    and the stars of a line turn while the mouse is on that line.

const hiStage = document.querySelector(".hi-stage");
const hiReduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hiPieces = Array.from(hiStage.querySelectorAll(".piece"));
const hiRoot = getComputedStyle(document.documentElement);

// ----- 2. Pointing at a thing (or tapping it on a phone) plays its own little animation (styles.css: "Set A"; Set B is kept as another option) -----
const THING_ANIMATIONS = {
  A: { glasses: "hi-glasses-peek", cursor: "hi-cursor-click", hourglass: "hi-hourglass-turn", key: "hi-key-press", icon: "hi-icon-jelly",
       award: "hi-award-swing", facetune: "hi-label-pulse", cv: "hi-cv-shake", bezalel: "hi-label-bounce" },
  B: { glasses: "hi-glasses-flip", cursor: "hi-spin", hourglass: "hi-squash", key: "hi-key-jump", icon: "hi-coin-flip",
       award: "hi-label-wobble", facetune: "hi-label-wobble", cv: "hi-spin", bezalel: "hi-squash" },
};
let animationSet = "A";
hiPieces.forEach(function (piece) {
  const hop = piece.querySelector(".hop");
  if (!hop) return; // the portrait shows the photo instead
  function play() {
    if (hiReduceMotion) return;
    hop.style.setProperty("--thing-animation", THING_ANIMATIONS[animationSet][piece.dataset.thing] || "hi-icon-jelly");
    hop.classList.remove("is-playing");
    void hop.offsetWidth; // plays again from the start
    hop.classList.add("is-playing");
  }
  // The mouse: when it comes onto the thing. A finger (no hover on a phone): a tap.
  piece.addEventListener("pointerenter", function (event) { if (event.pointerType === "mouse") play(); });
  piece.addEventListener("click", function (event) { if (event.pointerType !== "mouse") play(); });
  hop.addEventListener("animationend", function () { hop.classList.remove("is-playing"); });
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
const hiTextPhone = document.querySelector(".hi-text-phone"); // the phone has its own text (about.html)
const HOP_COLORS = ["--color-hi-pink", "--color-hi-orange", "--color-hi-yellow", "--color-hi-blue"].map(function (name) {
  return hiRoot.getPropertyValue(name).trim();
});
const textLetters = [];

// Each word becomes letters that can jump; the stars stay as they are
document.querySelectorAll(".hi-text .hi-text-line, .hi-text .phrase, .hi-text-phone .hi-text-line").forEach(function (holder) {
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

// Letters near the mouse (or a finger) jump and take a color for a moment
function lightLettersNear(x, y) {
  if (hiReduceMotion) return;
  textLetters.forEach(function (letter) {
    const box = letter.getBoundingClientRect();
    if (!box.width) return; // a hidden text (the other screen size)
    const reach = box.height * 0.8;
    const distance = Math.hypot(box.left + box.width / 2 - x, box.top + box.height / 2 - y);
    if (distance > reach) return;
    if (letter.classList.contains("is-lit")) {
      clearTimeout(letter.litTimer);
    } else {
      letter.style.setProperty("--letter-color", HOP_COLORS[Math.floor(Math.random() * HOP_COLORS.length)]);
      letter.classList.add("is-lit");
    }
    letter.litTimer = setTimeout(function () { letter.classList.remove("is-lit"); }, 450);
  });
}
hiText.addEventListener("pointermove", function (event) {
  if (event.pointerType === "mouse") lightLettersNear(event.clientX, event.clientY);
});
// A finger: a tap, and also dragging across the text (the page still scrolls as usual)
function lightLettersUnderFinger(event) {
  Array.from(event.touches).forEach(function (touch) { lightLettersNear(touch.clientX, touch.clientY); });
}
[hiText, hiTextPhone].forEach(function (text) {
  if (!text) return;
  text.addEventListener("touchstart", lightLettersUnderFinger, { passive: true });
  text.addEventListener("touchmove", lightLettersUnderFinger, { passive: true });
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
