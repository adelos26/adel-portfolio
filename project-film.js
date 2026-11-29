// The film at the top of a project page, with the site's own player (29.11.2026):
// a thin round Play / Pause in the middle, and at the bottom a line of time with a dot,
// Play, sound, the time and full screen. (iPhone opens its own full-screen player.)

// Pages with a film (on Virtual Wandering, the film shows on phones; computers get the game, see project-game.js)
if (document.querySelector(".project-film .film-controls")) setUpFilm();

// The player: a thin round Play / Pause in the middle, and at the bottom a line of time with a dot,
// Play, sound, the time and full screen. While the film plays and the mouse rests, the buttons fade away.
function setUpFilm() {
  const projectFilm = document.querySelector(".project-film");
  const filmFrame = projectFilm.closest(".film-frame");
  const filmVideo = projectFilm.querySelector("video");
  const bigButton = projectFilm.querySelector(".film-big-button");
  const smallPlay = projectFilm.querySelector(".film-small-play");
  const soundButton = projectFilm.querySelector(".film-sound");
  const fullButton = projectFilm.querySelector(".film-full");
  const timeline = projectFilm.querySelector(".film-timeline");
  const timeText = projectFilm.querySelector(".film-time");
  const icons = projectFilm.querySelectorAll(".film-icon");
  const PLAY_ICON = "M8 5v14l11-7z";
  const PAUSE_ICON = "M7 5h4v14H7zM13 5h4v14h-4z";
  const REST_AFTER = 1800; // milliseconds without moving the mouse before the buttons fade, while the film plays
  let restTimer = null;

  function toggleFilm() {
    if (filmVideo.paused) filmVideo.play();
    else filmVideo.pause();
  }

  // Play turns into Pause while the film plays
  function drawState() {
    const playing = !filmVideo.paused;
    projectFilm.classList.toggle("is-playing", playing);
    icons.forEach(function (icon) { icon.setAttribute("d", playing ? PAUSE_ICON : PLAY_ICON); });
    [bigButton, smallPlay].forEach(function (button) { button.setAttribute("aria-label", (playing ? "Pause" : "Play") + " the film"); });
    wake();
  }

  // The time, as minutes:seconds
  function asTime(seconds) {
    const whole = Math.floor(seconds || 0);
    return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
  }
  function drawTime() {
    const share = filmVideo.duration ? filmVideo.currentTime / filmVideo.duration : 0;
    projectFilm.style.setProperty("--film-done", (share * 100).toFixed(2) + "%");
    timeline.setAttribute("aria-valuenow", Math.round(share * 100));
    timeText.textContent = asTime(filmVideo.currentTime) + " / " + asTime(filmVideo.duration);
  }

  // The buttons show, and while the film plays they fade after a moment without moving the mouse
  function wake() {
    projectFilm.classList.remove("is-resting");
    clearTimeout(restTimer);
    if (!filmVideo.paused) restTimer = setTimeout(function () { projectFilm.classList.add("is-resting"); }, REST_AFTER);
  }

  bigButton.addEventListener("click", toggleFilm);
  smallPlay.addEventListener("click", toggleFilm);
  filmVideo.addEventListener("click", toggleFilm);
  filmVideo.addEventListener("play", drawState);
  filmVideo.addEventListener("pause", drawState);
  filmVideo.addEventListener("timeupdate", drawTime);
  filmVideo.addEventListener("loadedmetadata", drawTime);
  projectFilm.addEventListener("pointermove", wake);
  projectFilm.addEventListener("focusin", wake);

  // The line of time: click or drag to jump; the arrow keys move 5 seconds
  let isDragging = false;
  function jumpTo(event) {
    const box = timeline.getBoundingClientRect();
    const share = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
    if (filmVideo.duration) filmVideo.currentTime = share * filmVideo.duration;
  }
  timeline.addEventListener("pointerdown", function (event) {
    isDragging = true;
    timeline.setPointerCapture(event.pointerId);
    jumpTo(event);
  });
  timeline.addEventListener("pointermove", function (event) { if (isDragging) jumpTo(event); });
  timeline.addEventListener("pointerup", function () { isDragging = false; });
  timeline.addEventListener("keydown", function (event) {
    if (event.key === "ArrowRight") filmVideo.currentTime += 5;
    if (event.key === "ArrowLeft") filmVideo.currentTime -= 5;
  });

  // Sound on and off
  soundButton.addEventListener("click", function () {
    filmVideo.muted = !filmVideo.muted;
    projectFilm.classList.toggle("is-muted", filmVideo.muted);
    soundButton.setAttribute("aria-label", filmVideo.muted ? "Sound on" : "Sound off");
  });

  // Full screen: the whole frame (with the player), or the iPhone's own player; the same button, or Esc, comes back
  fullButton.addEventListener("click", function () {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(function () {});
    } else if (filmFrame.requestFullscreen) {
      filmFrame.requestFullscreen().catch(function () {}); // if the browser refuses, the film simply plays on the page
      if (filmVideo.paused) filmVideo.play();
    } else if (filmVideo.webkitEnterFullscreen) {
      filmVideo.webkitEnterFullscreen();
    }
  });
  document.addEventListener("fullscreenchange", function () {
    filmFrame.classList.toggle("is-full", document.fullscreenElement === filmFrame);
    fullButton.setAttribute("aria-label", document.fullscreenElement ? "Exit full screen" : "Full screen");
  });
}

// ----- Opening the page: the title rises, then the film rises out of a mask (styles.css) -----
// The page waits, hidden, until the loading screen is gone and the cream columns of the
// page change have gone all the way down (so the entrance isn't hidden behind them).
// People who turned off animations see it at once.
const projectPage = document.querySelector(".project");
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  projectPage.classList.add("is-waiting");
  const waitToOpen = setInterval(function () {
    const root = document.documentElement.classList;
    if (root.contains("is-loading") || root.contains("is-arriving") || root.contains("is-transitioning")) return;
    clearInterval(waitToOpen);
    // Two frames later: the hidden start has surely been drawn, so the browser animates from it
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { projectPage.classList.remove("is-waiting"); });
    });
  }, 50);
}
