(() => {
  const hero = document.querySelector("#kalliHero");
  if (!hero || hero.dataset.ready) return;
  hero.dataset.ready = "true";

  const slides = Array.from(hero.querySelectorAll("[data-hero-slide]"));
  const dots = Array.from(hero.querySelectorAll("[data-hero-tab]"));
  const prevBtn = hero.querySelector("[data-hero-prev]");
  const nextBtn = hero.querySelector("[data-hero-next]");
  const counter = hero.querySelector(".kalli-hero__counter");
  const bar = hero.querySelector(".kalli-hero__bar");

  if (!slides.length) return;

  const AUTOPLAY_MS = 5500;
  hero.style.setProperty("--hero-duration", `${AUTOPLAY_MS}ms`);

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  let index = 0;
  let timer = null;

  function setSlide(nextIdx) {
    index = ((nextIdx % slides.length) + slides.length) % slides.length;

    slides.forEach((slide, i) => {
      const active = i === index;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", active ? "false" : "true");
    });

    dots.forEach((dot, i) => {
      const active = i === index;
      dot.classList.remove("is-active");
      dot.setAttribute("aria-selected", active ? "true" : "false");
      if (active) {
        void dot.offsetWidth;
        dot.classList.add("is-active");
      }
    });

    if (counter) {
      counter.textContent = `${String(index + 1).padStart(2, "0")} / ${String(
        slides.length
      ).padStart(2, "0")}`;
    }
  }

  function stopAutoplay() {
    if (timer) {
      window.clearTimeout(timer);
      timer = null;
    }
  }

  function startAutoplay() {
    stopAutoplay();
    hero.classList.remove("is-paused");
    if (reduceMotion || document.hidden) return;
    timer = window.setTimeout(() => {
      setSlide(index + 1);
      startAutoplay();
    }, AUTOPLAY_MS);
  }

  dots.forEach((dot) => {
    dot.addEventListener("click", () => {
      setSlide(Number(dot.dataset.heroTab));
      startAutoplay();
    });
  });

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      setSlide(index - 1);
      startAutoplay();
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      setSlide(index + 1);
      startAutoplay();
    });
  }

  if (bar) {
    bar.addEventListener("mouseenter", () => {
      hero.classList.add("is-paused");
      stopAutoplay();
    });
    bar.addEventListener("mouseleave", startAutoplay);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      hero.classList.add("is-paused");
      stopAutoplay();
    } else {
      startAutoplay();
    }
  });

  hero.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") {
      setSlide(index + 1);
      startAutoplay();
    } else if (event.key === "ArrowLeft") {
      setSlide(index - 1);
      startAutoplay();
    }
  });

  let touchStartX = 0;
  hero.addEventListener(
    "touchstart",
    (e) => {
      touchStartX = e.changedTouches[0].clientX;
    },
    { passive: true }
  );

  hero.addEventListener(
    "touchend",
    (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) < 48) return;
      setSlide(dx < 0 ? index + 1 : index - 1);
      startAutoplay();
    },
    { passive: true }
  );

  setSlide(0);
  startAutoplay();
})();
