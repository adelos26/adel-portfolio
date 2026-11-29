// The Archive page: clicking a work enlarges it in the middle of the screen (one at a time, not a story).
// The video plays with sound, again and again; ×, Esc or a click around it closes it.

const archiveViewer = document.querySelector(".archive-viewer");
const archiveWall = document.querySelector(".archive-wall");

if (archiveViewer && archiveWall) {
  const frame = archiveViewer.querySelector(".story-frame");
  const bigVideo = archiveViewer.querySelector(".story-video");
  const closeButton = archiveViewer.querySelector(".story-close");
  const wallVideos = archiveWall.querySelectorAll("video");
  let openedFrom = null;

  function openWork(work) {
    openedFrom = work;
    frame.style.setProperty("--ratio", work.style.getPropertyValue("--ratio"));
    bigVideo.src = work.querySelector("video").getAttribute("src");
    bigVideo.muted = false;
    bigVideo.play().catch(function () {
      bigVideo.muted = true; // if the browser doesn't allow sound yet, it plays without it
      bigVideo.play().catch(function () {});
    });
    wallVideos.forEach(function (video) { video.pause(); });
    // Only the enlarged work can be used while it is open
    document.querySelectorAll("main, header").forEach(function (part) { part.inert = true; });
    archiveViewer.inert = false;
    archiveViewer.classList.add("is-open");
    closeButton.focus();
  }

  function closeWork() {
    if (!archiveViewer.classList.contains("is-open")) return;
    archiveViewer.classList.remove("is-open");
    archiveViewer.inert = true;
    bigVideo.pause();
    document.querySelectorAll("main, header").forEach(function (part) { part.inert = false; });
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      wallVideos.forEach(function (video) { video.play().catch(function () {}); });
    }
    if (openedFrom) openedFrom.focus({ preventScroll: true });
  }

  archiveWall.addEventListener("click", function (event) {
    const work = event.target.closest(".archive-thing");
    if (work) openWork(work);
  });
  closeButton.addEventListener("click", closeWork);
  archiveViewer.addEventListener("click", function (event) {
    if (event.target === archiveViewer) closeWork();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeWork();
  });
}
