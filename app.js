// Pure Manual PPT Slide Navigation Controller
// Keeps EVERY 3D animation and smooth cinematic transition — ZERO video player UI!

(function () {
  const stage = document.getElementById("stage");
  const canvas = document.getElementById("scene-canvas");
  const ctx = canvas.getContext("2d");
  const overlayLayer = document.getElementById("overlay-layer");
  const lensFlash = document.getElementById("lens-flash");
  const btnPrev = document.getElementById("nav-prev");
  const btnNext = document.getElementById("nav-next");
  const dotsWrap = document.getElementById("slide-dots");
  const counter = document.getElementById("slide-counter");
  const fullscreenButton = document.querySelector(".fullscreen-button");
  const backgroundAudio = document.getElementById("background-audio");

  const scenes = window.CINEMA_SCENES;
  let currentIdx = 0;
  let slideStartTime = performance.now();
  let transitioning = false;
  let transitionStart = 0;
  let transitionDuration = 520; // ms smooth camera zoom/exit before swapping
  let pendingIdx = null;
  let lastFrame = performance.now();
  let elapsedAnim = 0;

  function startBackgroundAudio() {
    backgroundAudio.play().catch(() => {});
  }
  startBackgroundAudio();
  window.addEventListener("pointerdown", startBackgroundAudio, { once: true });
  window.addEventListener("keydown", startBackgroundAudio, { once: true });

  // Build minimal bottom dots
  const dots = scenes.map((_, i) => {
    const dot = document.createElement("button");
    dot.className = i === 0 ? "slide-dot active" : "slide-dot";
    dot.setAttribute("aria-label", `Slide ${i + 1}`);
    dot.addEventListener("click", (e) => {
      e.stopPropagation();
      goToSlide(i);
    });
    dotsWrap.appendChild(dot);
    return dot;
  });

  function updateNavUI() {
    dots.forEach((d, i) => d.classList.toggle("active", i === currentIdx));
    counter.textContent = `${currentIdx + 1} / ${scenes.length}`;
    btnPrev.disabled = currentIdx === 0;
    btnNext.disabled = currentIdx === scenes.length - 1;
    fullscreenButton.hidden = currentIdx !== 0;
  }

  function getFullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement;
  }

  async function toggleFullscreen() {
    if (getFullscreenElement()) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
      if (exit) await exit.call(document);
      return;
    }
    const enter = stage.requestFullscreen || stage.webkitRequestFullscreen || stage.msRequestFullscreen;
    if (enter) await enter.call(stage);
  }

  function updateFullscreenButton() {
    if (!fullscreenButton) return;
    const isFullscreen = Boolean(getFullscreenElement());
    fullscreenButton.textContent = "⛶";
    fullscreenButton.setAttribute("aria-label", isFullscreen ? "Exit fullscreen" : "Enter fullscreen");
    fullscreenButton.title = isFullscreen ? "Exit fullscreen" : "Fullscreen";
  }

  fullscreenButton.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleFullscreen().catch(() => {});
  });
  document.addEventListener("fullscreenchange", updateFullscreenButton);
  document.addEventListener("webkitfullscreenchange", updateFullscreenButton);
  document.addEventListener("MSFullscreenChange", updateFullscreenButton);

  function triggerFlash() {
    lensFlash.style.opacity = "0.72";
    setTimeout(() => { lensFlash.style.opacity = "0"; }, 220);
  }

  function mountOverlay(idx) {
    const prevUI = overlayLayer.querySelector(".scene-ui");
    if (prevUI) {
      prevUI.classList.remove("active");
      prevUI.classList.add("exiting");
      setTimeout(() => prevUI.remove(), 520);
    }

    const holder = document.createElement("div");
    holder.innerHTML = scenes[idx].overlay().trim();
    const nextUI = holder.firstChild;
    overlayLayer.appendChild(nextUI);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => nextUI.classList.add("active"));
    });
  }

  function goToSlide(targetIdx) {
    const clamped = Math.max(0, Math.min(scenes.length - 1, targetIdx));
    if (clamped === currentIdx || transitioning) return;

    const currentScene = scenes[currentIdx];
    transitioning = true;
    transitionStart = performance.now();
    pendingIdx = clamped;

    // Fade current text overlay outward smoothly while camera zooms
    const prevUI = overlayLayer.querySelector(".scene-ui");
    if (prevUI) {
      prevUI.classList.remove("active");
      prevUI.classList.add("exiting");
    }

    if (currentScene.transition === "lens") {
      setTimeout(triggerFlash, Math.floor(transitionDuration * 0.65));
    }
  }

  // Click navigation (left 22% goes back, anywhere else advances)
  stage.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    if (e.clientX < window.innerWidth * 0.22) goToSlide(currentIdx - 1);
    else goToSlide(currentIdx + 1);
  });

  btnPrev.addEventListener("click", (e) => {
    e.stopPropagation();
    goToSlide(currentIdx - 1);
  });
  btnNext.addEventListener("click", (e) => {
    e.stopPropagation();
    goToSlide(currentIdx + 1);
  });

  // Keyboard PPT navigation
  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter" || e.key === "PageDown") {
      e.preventDefault();
      goToSlide(currentIdx + 1);
    } else if (e.key === "ArrowLeft" || e.key === "Backspace" || e.key === "PageUp") {
      e.preventDefault();
      goToSlide(currentIdx - 1);
    } else if (e.key === "Home") {
      goToSlide(0);
    } else if (e.key === "End") {
      goToSlide(scenes.length - 1);
    } else if (e.key.toLowerCase() === "f") {
      toggleFullscreen().catch(() => {});
    }
  });

  // Touch swipe navigation
  let startX = 0;
  window.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
  window.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) goToSlide(dx < 0 ? currentIdx + 1 : currentIdx - 1);
  }, { passive: true });

  // Mount Slide 1 immediately with live 3D animation
  mountOverlay(0);
  updateNavUI();

  function frame(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    elapsedAnim += dt;

    let exitP = 0;
    if (transitioning) {
      exitP = Math.min(1, (now - transitionStart) / transitionDuration);
      if (exitP >= 1) {
        currentIdx = pendingIdx;
        pendingIdx = null;
        transitioning = false;
        slideStartTime = now;
        exitP = 0;
        mountOverlay(currentIdx);
        updateNavUI();
      }
    }

    // Continuous live 3D animation while parked on any slide
    const localSec = (now - slideStartTime) / 1000;
    const progress = Math.min(1, localSec / 10);
    scenes[currentIdx].render(ctx, elapsedAnim, progress, exitP);

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
