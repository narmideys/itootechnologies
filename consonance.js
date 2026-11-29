document.addEventListener("DOMContentLoaded", () => {
	const reduceMotion = window.matchMedia(
		"(prefers-reduced-motion: reduce)"
	).matches;

	// 1. Reading scroll progress bar
	const progressBar = document.querySelector(".cn-progress__bar");
	if (progressBar) {
		const updateProgress = () => {
			const maxScroll =
				document.documentElement.scrollHeight - window.innerHeight;
			const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
			progressBar.style.transform = `scaleX(${ratio})`;
		};
		window.addEventListener("scroll", updateProgress, { passive: true });
		updateProgress();
	}

	// 2. Directional staggered scroll reveals
	const reveals = Array.from(document.querySelectorAll("[data-reveal]"));
	if (!reduceMotion && "IntersectionObserver" in window) {
		reveals.forEach((el) => {
			const siblings = el.parentElement
				? Array.from(el.parentElement.querySelectorAll(":scope > [data-reveal]"))
				: [];
			const localIndex = Math.max(0, siblings.indexOf(el));
			el.style.setProperty("--reveal-delay", `${Math.min(localIndex, 6) * 95}ms`);
		});

		const observer = new IntersectionObserver(
			(entries) => {
				entries.forEach((entry) => {
					if (!entry.isIntersecting) return;
					entry.target.classList.add("is-visible");
					observer.unobserve(entry.target);
				});
			},
			{ threshold: 0.14, rootMargin: "0px 0px -6% 0px" }
		);

		reveals.forEach((el) => observer.observe(el));
	} else {
		reveals.forEach((el) => el.classList.add("is-visible"));
	}

	// 3. Animated hero & benchmark counters
	const counters = Array.from(document.querySelectorAll("[data-cn-count]"));
	if (counters.length) {
		const runCounter = (el) => {
			const target = Number(el.dataset.cnCount) || 0;
			const prefix = el.dataset.cnPrefix || "";
			const suffix = el.dataset.cnSuffix || "";
			if (reduceMotion) {
				el.textContent = `${prefix}${target}${suffix}`;
				return;
			}
			const duration = 1350;
			const start = performance.now();
			const tick = (now) => {
				const p = Math.min(1, (now - start) / duration);
				const eased = 1 - Math.pow(1 - p, 3);
				el.textContent = `${prefix}${Math.round(target * eased)}${suffix}`;
				if (p < 1) requestAnimationFrame(tick);
			};
			requestAnimationFrame(tick);
		};

		if ("IntersectionObserver" in window) {
			const cObs = new IntersectionObserver(
				(entries, obs) => {
					entries.forEach((entry) => {
						if (!entry.isIntersecting) return;
						runCounter(entry.target);
						obs.unobserve(entry.target);
					});
				},
				{ threshold: 0.3 }
			);
			counters.forEach((el) => cObs.observe(el));
		} else {
			counters.forEach(runCounter);
		}
	}

	// 4. Subtle parallax on hero video
	const hero = document.querySelector(".cn-hero");
	if (hero && !reduceMotion) {
		const onScroll = () => {
			const y = Math.min(window.scrollY, 520);
			hero.style.setProperty("--cn-parallax", `${y * 0.14}px`);
		};
		window.addEventListener("scroll", onScroll, { passive: true });
		onScroll();
	}

	// 5. Mouse-tracking radial spotlight on Cipher dark cards
	document.querySelectorAll(".cn-cipher__card").forEach((card) => {
		card.addEventListener("pointermove", (e) => {
			const rect = card.getBoundingClientRect();
			card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
			card.style.setProperty("--my", `${e.clientY - rect.top}px`);
		});
	});
});
