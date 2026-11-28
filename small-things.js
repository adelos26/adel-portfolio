// The small things on the home page: clicking one opens it big, like a story.
// - Bars on top show where you are; the current one fills as it plays.
//   A video plays for its own length (with sound), a picture stays for --story-picture-time.
// - The left and right halves of the story (or the arrow keys) go back and forward.
// - After the last one it closes by itself; × or Esc close it too, and so does a click around it.

const smallStrip = document.querySelector(".small-strip");
const storyViewer = document.querySelector(".story-viewer");

if (smallStrip && storyViewer) {
  const storyStyles = getComputedStyle(document.documentElement);
  const PICTURE_TIME = parseFloat(storyStyles.getPropertyValue("--story-picture-time")) * 1000; // milliseconds
  const smallTrack = smallStrip.querySelector(".small-strip-track");

  // Every small thing, in order (projects-strip.js already copied them; the copies are the same things again)
  const allButtons = Array.from(smallTrack.querySelectorAll(".small-thing"));
  const originals = allButtons.filter(function (button) { return !button.hasAttribute("aria-hidden"); });
  const things = originals.map(function (button) {
    const video = button.querySelector("video");
    const picture = button.querySelector("img");
    return {
      video: video ? video.getAttribute("src") : null,
      picture: picture ? picture.getAttribute("src") : null,
      alt: picture ? picture.alt : "",
      ratio: button.style.getPropertyValue("--ratio"),
    };
  });
  allButtons.forEach(function (button, index) { button.dataset.index = index % things.length; });

  const frame = storyViewer.querySelector(".story-frame");
  const storyVideo = storyViewer.querySelector(".story-video");
  const storyPicture = storyViewer.querySelector(".story-image");
  const bars = storyViewer.querySelector(".story-bars");
  const closeButton = storyViewer.querySelector(".story-close");
  let current = 0;
  let openedFrom = null;
  let pictureStart = 0; // when the current picture appeared

  // One bar for each small thing
  bars.innerHTML = things.map(function () {
    return '<span class="story-bar"><span class="story-bar-fill"></span></span>';
  }).join("");
  const fills = bars.querySelectorAll(".story-bar-fill");

  function showThing(index) {
    current = index;
    const thing = things[index];
    frame.style.setProperty("--ratio", thing.ratio);
    // Bars before this one are full, the ones after are empty
    fills.forEach(function (fill, n) { fill.style.setProperty("--progress", n < index ? 1 : 0); });

    if (thing.video) {
      storyPicture.hidden = true;
      storyVideo.hidden = false;
      storyVideo.src = thing.video;
      storyVideo.muted = false;
      storyVideo.play().catch(function () {
        // If the browser doesn't allow sound yet, it plays without it
        storyVideo.muted = true;
        storyVideo.play().catch(function () {});
      });
    } else {
      storyVideo.pause();
      storyVideo.hidden = true;
      storyPicture.hidden = false;
      storyPicture.src = thing.picture;
      storyPicture.alt = thing.alt;
      pictureStart = performance.now();
    }
  }

  function next() {
    if (current < things.length - 1) showThing(current + 1);
    else closeStory(); // after the last one, back to the strip
  }

  function back() {
    showThing(Math.max(current - 1, 0));
  }

  // The × is black on light pictures and cream on dark ones.
  // A few times a second, the corner under the × is shrunk to a few pixels and its brightness is measured.
  const corner = document.createElement("canvas");
  corner.width = 8;
  corner.height = 8;
  const cornerPaint = corner.getContext("2d", { willReadFrequently: true });
  const LIGHT_ENOUGH = 0.6; // brightness from 0 (black) to 1 (white) where the × turns black
  let lastCheck = 0;

  function checkCornerBrightness(now) {
    if (now - lastCheck < 250) return;
    const source = things[current].video ? storyVideo : storyPicture;
    const width = source.videoWidth || source.naturalWidth;
    const height = source.videoHeight || source.naturalHeight;
    if (!width || !height) return; // not loaded yet
    lastCheck = now;
    // The top right corner: the last fifth of the width, the first fifth of the height
    cornerPaint.drawImage(source, width * 0.8, 0, width * 0.2, height * 0.2, 0, 0, 8, 8);
    const pixels = cornerPaint.getImageData(0, 0, 8, 8).data;
    let brightness = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      brightness += (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]) / 255;
    }
    brightness /= pixels.length / 4;
    storyViewer.classList.toggle("is-on-light", brightness > LIGHT_ENOUGH);
  }

  // The current bar fills as the video plays, or as the picture's time goes by
  function drawProgress(now) {
    if (!storyViewer.classList.contains("is-open")) return;
    checkCornerBrightness(now);
    const thing = things[current];
    if (thing.video) {
      if (storyVideo.duration) fills[current].style.setProperty("--progress", storyVideo.currentTime / storyVideo.duration);
    } else {
      const share = Math.min((now - pictureStart) / PICTURE_TIME, 1);
      fills[current].style.setProperty("--progress", share);
      if (share >= 1) next();
    }
    requestAnimationFrame(drawProgress);
  }
  storyVideo.addEventListener("ended", next);

  // The little videos in the strip rest while the story is open
  const stripVideos = smallTrack.querySelectorAll("video");

  function openStory(index, button) {
    openedFrom = button;
    stripVideos.forEach(function (video) { video.pause(); });
    // Only the story can be used while it is open
    document.querySelectorAll("main, header").forEach(function (part) { part.inert = true; });
    storyViewer.inert = false;
    storyViewer.classList.add("is-open");
    showThing(index);
    closeButton.focus();
    requestAnimationFrame(drawProgress);
  }

  function closeStory() {
    storyViewer.classList.remove("is-open");
    storyViewer.inert = true;
    storyVideo.pause();
    document.querySelectorAll("main, header").forEach(function (part) { part.inert = false; });
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      stripVideos.forEach(function (video) { video.play().catch(function () {}); });
    }
    if (openedFrom) openedFrom.focus({ preventScroll: true });
  }

  // One listener on the strip covers every thing, the copies too (a drag never opens one: projects-strip.js)
  smallStrip.addEventListener("click", function (event) {
    const button = event.target.closest(".small-thing");
    if (button) openStory(Number(button.dataset.index), button);
  });
  storyViewer.querySelector(".story-tap.is-back").addEventListener("click", back);
  storyViewer.querySelector(".story-tap.is-next").addEventListener("click", next);
  closeButton.addEventListener("click", closeStory);
  // A click on the dark area around the story closes it
  storyViewer.addEventListener("click", function (event) {
    if (event.target === storyViewer) closeStory();
  });
  document.addEventListener("keydown", function (event) {
    if (!storyViewer.classList.contains("is-open")) return;
    if (event.key === "Escape") closeStory();
    if (event.key === "ArrowRight") next();
    if (event.key === "ArrowLeft") back();
  });
}
