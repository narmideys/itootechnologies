document.addEventListener("DOMContentLoaded", () => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Scroll reading progress bar
  const progressBar = document.querySelector(".qf-progress__bar");
  const updateProgress = () => {
    if (!progressBar) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progressBar.style.transform = `scaleX(${ratio})`;
  };

  // 2. Subtle hero background parallax
  const heroBg = document.querySelector(".qf-hero__bg");
  const updateParallax = () => {
    if (!heroBg || reduceMotion) return;
    const y = Math.min(window.scrollY, window.innerHeight);
    heroBg.style.setProperty("--qf-parallax", `${(y * 0.14).toFixed(1)}px`);
  };

  if (progressBar || heroBg) {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        updateProgress();
        updateParallax();
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    updateProgress();
    updateParallax();
  }

  // 3. Staggered scroll reveals
  const reveals = Array.from(document.querySelectorAll(".qf-page [data-reveal]"));
  if (!reduceMotion && "IntersectionObserver" in window) {
    reveals.forEach((el) => {
      const siblings = el.parentElement
        ? Array.from(el.parentElement.querySelectorAll(":scope > [data-reveal]"))
        : [];
      const localIndex = Math.max(0, siblings.indexOf(el));
      el.style.setProperty("--reveal-delay", `${Math.min(localIndex, 5) * 75}ms`);
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -5% 0px" }
    );

    reveals.forEach((el) => observer.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  // 4. Animated metric counters
  const counters = Array.from(document.querySelectorAll("[data-qf-count]"));
  const animateCount = (el) => {
    const target = Number(el.dataset.qfCount);
    const prefix = el.dataset.qfPrefix || "";
    const suffix = el.dataset.qfSuffix || "";
    if (!Number.isFinite(target)) return;

    if (reduceMotion) {
      el.textContent = `${prefix}${target}${suffix}`;
      return;
    }

    const duration = 1200;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round(target * eased);
      el.textContent = `${prefix}${val}${suffix}`;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if ("IntersectionObserver" in window && counters.length) {
    const counterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          animateCount(entry.target);
          counterObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.4 }
    );
    counters.forEach((c) => counterObserver.observe(c));
  } else {
    counters.forEach(animateCount);
  }
});
