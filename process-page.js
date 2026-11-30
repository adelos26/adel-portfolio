// Process page: each entry rises and fades in when it comes onto the screen.
// Without JavaScript, or with motion turned off, the entries are simply there.

const processEntries = document.querySelectorAll(".process-entry");
const processReduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!processReduceMotion && "IntersectionObserver" in window) {
  const entryWatcher = new IntersectionObserver(function (entries, watcher) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        watcher.unobserve(entry.target); // it appears once, and then stays
      }
    });
  }, { rootMargin: "0px 0px -10% 0px" });

  processEntries.forEach(function (entry) {
    entry.classList.add("will-reveal"); // hidden until it comes onto the screen
    entryWatcher.observe(entry);
  });
}
