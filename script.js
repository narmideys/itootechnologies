window.addEventListener("DOMContentLoaded", () => {
	const burger = document.querySelector(".header__burger");
	const navWrapper = document.querySelector(".header__navigation-wrapper");
	const navRoot = document.querySelector(".base-template");

	const backTop = document.createElement("button");
	backTop.type = "button";
	backTop.className = "itoo-back-top";
	backTop.setAttribute("aria-label", "Go to top");
	backTop.innerHTML =
		'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
	document.body.appendChild(backTop);

	const toggleBackTop = () => {
		const y = window.scrollY;
		backTop.classList.toggle("is-visible", y > 320);
		if (navRoot) navRoot.classList.toggle("is-scrolled", y > 24);
	};

	backTop.addEventListener("click", () => {
		window.scrollTo({ top: 0, behavior: "smooth" });
	});

	window.addEventListener("scroll", toggleBackTop, { passive: true });
	toggleBackTop();

	if (burger && navWrapper) {
		burger.addEventListener("click", () => {
			const isOpen = burger.classList.toggle("active");
			navWrapper.classList.toggle("open", isOpen);
			document.body.style.overflow = isOpen ? "hidden" : "";
		});
	}

	document.querySelectorAll(".header__list-item.has-submenu").forEach((item) => {
		const trigger = item.querySelector(":scope > a");

		if (!trigger) return;

		trigger.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();

			const willOpen = !item.classList.contains("active");

			document.querySelectorAll(".header__list-item.has-submenu").forEach((other) => {
				if (other === item) return;

				other.classList.remove("active");

				const otherMenu = other.querySelector(".submenu-wrapper");

				if (otherMenu) otherMenu.style.maxHeight = null;
			});

			item.classList.toggle("active", willOpen);

			const submenuWrapper = item.querySelector(".submenu-wrapper");

			if (!submenuWrapper) return;

			if (window.innerWidth <= 1024) {
				if (willOpen) {
					submenuWrapper
						.querySelectorAll(".submenu-list__item.has-submenu.active")
						.forEach((sub) => sub.classList.remove("active"));
				}
				submenuWrapper.style.maxHeight = willOpen
					? `${submenuWrapper.scrollHeight}px`
					: null;
			} else {
				submenuWrapper.style.maxHeight = null;
			}
		});
	});

	document.addEventListener("click", (event) => {
		if (event.target.closest(".header__list-item.has-submenu")) return;

		document.querySelectorAll(".header__list-item.has-submenu.active").forEach((item) => {
			item.classList.remove("active");

			const submenuWrapper = item.querySelector(".submenu-wrapper");

			if (submenuWrapper) submenuWrapper.style.maxHeight = null;
		});
	});

	window.addEventListener("resize", () => {
		if (window.innerWidth <= 1025) {
			document
				.querySelectorAll(".header__list-item.has-submenu.active")
				.forEach((item) => {
					const submenuWrapper = item.querySelector(".submenu-wrapper");

					if (submenuWrapper) {
						submenuWrapper.style.maxHeight = `${submenuWrapper.scrollHeight}px`;
					}
				});
		} else {
			document.body.style.overflow = "";
			if (burger) burger.classList.remove("active");
			if (navWrapper) navWrapper.classList.remove("open");
			document.querySelectorAll(".submenu-wrapper").forEach((wrapper) => {
				wrapper.style.maxHeight = null;
			});
		}
	});

	document.querySelectorAll('a[href="#"]').forEach((link) => {
		link.addEventListener("click", (e) => {
			e.preventDefault();
		});
	});

	const submenuWrappers = document.querySelectorAll(".submenu-wrapper");

	submenuWrappers.forEach((submenuWrapper) => {
		const submenuItems = submenuWrapper.querySelectorAll(
			".submenu-list__item.has-submenu"
		);
		const defaultActiveItem = submenuWrapper.querySelector(
			".submenu-list__item.has-submenu.active"
		);

		let returnTimeout;

		submenuItems.forEach((item) => {
			item.addEventListener("mouseenter", () => {
				if (window.innerWidth <= 1024) return;
				clearTimeout(returnTimeout);

				submenuItems.forEach((i) => i.classList.remove("active"));

				item.classList.add("active");
			});

			const triggerWrap = item.querySelector(".submenu-list__item-wrapper");
			if (triggerWrap) {
				triggerWrap.addEventListener("click", (event) => {
					if (window.innerWidth > 1024) return;
					event.preventDefault();
					event.stopPropagation();

					const wasActive = item.classList.contains("active");
					submenuItems.forEach((i) => i.classList.remove("active"));
					if (!wasActive) item.classList.add("active");

					submenuWrapper.style.maxHeight = `${submenuWrapper.scrollHeight}px`;
				});
			}
		});
		submenuWrapper.addEventListener("mouseleave", () => {
			if (window.innerWidth <= 1024) return;
			submenuItems.forEach((i) => i.classList.remove("active"));

			returnTimeout = setTimeout(() => {
				if (defaultActiveItem) {
					defaultActiveItem.classList.add("active");
				}
			}, 300);
		});
	});

	const counterBand = document.querySelector(".counter-band");
	const counterValues = document.querySelectorAll(".counter-band__value[data-count]");

	if (counterBand && counterValues.length) {
		const animateCount = (el) => {
			const target = Number(el.dataset.count) || 0;
			const suffix = el.dataset.suffix || "";
			const duration = 1400;
			const start = performance.now();

			const tick = (now) => {
				const progress = Math.min((now - start) / duration, 1);
				const eased = 1 - Math.pow(1 - progress, 3);
				el.textContent = `${Math.round(target * eased)}${suffix}`;

				if (progress < 1) {
					requestAnimationFrame(tick);
				}
			};

			requestAnimationFrame(tick);
		};

		const observer = new IntersectionObserver(
			(entries, obs) => {
				entries.forEach((entry) => {
					if (!entry.isIntersecting) return;

					counterValues.forEach(animateCount);
					obs.disconnect();
				});
			},
			{ threshold: 0.35 }
		);

		observer.observe(counterBand);
	}

	const story = document.querySelector("#itooStory");
	const storyMark = document.querySelector("[data-parallax-mark]");
	const reduceMotion = window.matchMedia(
		"(prefers-reduced-motion: reduce)"
	).matches;

	if (story && storyMark && !reduceMotion) {
		let ticking = false;

		const updateParallax = () => {
			const rect = story.getBoundingClientRect();
			const viewH = window.innerHeight || 1;
			const travel = Math.max(rect.height - viewH, 1);
			const progress = Math.min(Math.max(-rect.top / travel, 0), 1);
			const shift = (progress - 0.5) * 180;
			const drift = (progress - 0.5) * 80;

			storyMark.style.transform =
				`translate3d(${drift}px, ${shift}px, 0) scale(${1 + progress * 0.08})`;
			ticking = false;
		};

		const onScroll = () => {
			if (ticking) return;
			ticking = true;
			requestAnimationFrame(updateParallax);
		};

		window.addEventListener("scroll", onScroll, { passive: true });
		window.addEventListener("resize", onScroll);
		updateParallax();
	}

	const qafiSpotlight = document.querySelector(".qafi-spotlight");
	if (qafiSpotlight) {
		if (reduceMotion) {
			qafiSpotlight.classList.add("is-inview");
		} else if ("IntersectionObserver" in window) {
			const spotlightObserver = new IntersectionObserver(
				(entries) => {
					entries.forEach((entry) => {
						if (!entry.isIntersecting) return;
						entry.target.classList.add("is-inview");
						spotlightObserver.unobserve(entry.target);
					});
				},
				{ threshold: 0.28 }
			);
			spotlightObserver.observe(qafiSpotlight);
		} else {
			qafiSpotlight.classList.add("is-inview");
		}
	}

	const caseShell = document.getElementById("caseStudiesSlider");
	if (caseShell) {
		const track = caseShell.querySelector(".case-studies__track");
		const slider = caseShell.querySelector(".case-studies__slider");
		const btnPrev = caseShell.querySelector('[data-dir="prev"]');
		const btnNext = caseShell.querySelector('[data-dir="next"]');

		if (track && btnPrev && btnNext) {
			let slides = Array.from(track.children);
			const slideCount = slides.length;

			const firstClone = slides[0].cloneNode(true);
			const lastClone = slides[slides.length - 1].cloneNode(true);
			firstClone.classList.add("clone");
			lastClone.classList.add("clone");
			track.insertBefore(lastClone, slides[0]);
			track.appendChild(firstClone);

			slides = Array.from(track.children);

			let currentIndex = 1;
			let slideWidth = 0;
			let isAnimating = false;
			let autoplayTimer = null;
			let animSafetyTimer = null;
			const autoplayMs = 3500;
			const canAutoplay = !reduceMotion;

			const getSlideWidth = () => {
				const slide = slides[0];
				if (!slide) return 0;
				const styles = window.getComputedStyle(slide);
				const width = slide.getBoundingClientRect().width;
				const marginRight = parseFloat(styles.marginRight || "0");
				return width + marginRight;
			};

			const refreshWidth = () => {
				slideWidth = getSlideWidth();
				return slideWidth > 0;
			};

			const updateTrackPosition = (animate = true) => {
				if (!refreshWidth()) return;
				track.style.transition = animate
					? "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)"
					: "none";
				track.style.transform = `translateX(${-currentIndex * slideWidth}px)`;
			};

			const unlock = () => {
				isAnimating = false;
				if (animSafetyTimer) {
					clearTimeout(animSafetyTimer);
					animSafetyTimer = null;
				}
			};

			const stopAutoplay = () => {
				if (autoplayTimer) {
					clearTimeout(autoplayTimer);
					autoplayTimer = null;
				}
			};

			const startAutoplay = () => {
				if (!canAutoplay || document.hidden) return;
				stopAutoplay();
				autoplayTimer = setTimeout(() => {
					goTo(currentIndex + 1);
					startAutoplay();
				}, autoplayMs);
			};

			const goTo = (index) => {
				if (isAnimating) return;
				if (!refreshWidth()) {
					requestAnimationFrame(() => goTo(index));
					return;
				}
				isAnimating = true;
				currentIndex = index;
				updateTrackPosition(true);
				if (animSafetyTimer) clearTimeout(animSafetyTimer);
				animSafetyTimer = setTimeout(unlock, 700);
			};

			btnNext.addEventListener("click", () => {
				goTo(currentIndex + 1);
				startAutoplay();
			});
			btnPrev.addEventListener("click", () => {
				goTo(currentIndex - 1);
				startAutoplay();
			});

			track.addEventListener("transitionend", (event) => {
				if (event.target !== track || event.propertyName !== "transform") {
					return;
				}
				if (slides[currentIndex].classList.contains("clone")) {
					if (currentIndex === slides.length - 1) {
						currentIndex = 1;
					} else if (currentIndex === 0) {
						currentIndex = slideCount;
					}
					updateTrackPosition(false);
				}
				unlock();
			});

			window.addEventListener("resize", () => {
				updateTrackPosition(false);
			});

			let startX = 0;
			let isDragging = false;

			track.addEventListener(
				"touchstart",
				(e) => {
					startX = e.touches[0].clientX;
					isDragging = true;
					stopAutoplay();
				},
				{ passive: true }
			);

			track.addEventListener("touchend", (e) => {
				if (!isDragging) return;
				isDragging = false;
				const endX = e.changedTouches[0].clientX;
				const delta = endX - startX;
				const threshold = 40;
				if (delta > threshold) goTo(currentIndex - 1);
				else if (delta < -threshold) goTo(currentIndex + 1);
				startAutoplay();
			});

			const pauseTarget = slider || track;
			pauseTarget.addEventListener("mouseenter", stopAutoplay);
			pauseTarget.addEventListener("mouseleave", startAutoplay);
			document.addEventListener("visibilitychange", () => {
				if (document.hidden) stopAutoplay();
				else startAutoplay();
			});

			const boot = () => {
				updateTrackPosition(false);
				startAutoplay();
			};

			requestAnimationFrame(() => {
				requestAnimationFrame(boot);
			});
			window.addEventListener("load", () => {
				updateTrackPosition(false);
				startAutoplay();
			});
		}
	}

	const expertiseSection = document.querySelector(".expertise");
	const expertiseCards = document.querySelectorAll(".expertise-card");

	if (expertiseSection && expertiseCards.length) {
		const reduceMotion = window.matchMedia(
			"(prefers-reduced-motion: reduce)"
		).matches;

		if (!reduceMotion && "IntersectionObserver" in window) {
			expertiseSection.classList.add("is-reveal-ready");

			const cardObserver = new IntersectionObserver(
				(entries, obs) => {
					entries.forEach((entry) => {
						if (!entry.isIntersecting) return;
						entry.target.classList.add("is-visible");
						obs.unobserve(entry.target);
					});
				},
				{ threshold: 0.25, rootMargin: "0px 0px -60px 0px" }
			);

			expertiseCards.forEach((card, i) => {
				const colDelay = i < 3 ? i * 140 : (i - 3) * 150;
				card.style.setProperty("--card-delay", `${colDelay}ms`);
				cardObserver.observe(card);
			});
		}
	}

	const impactSection = document.querySelector("#globalImpact");
	if (impactSection) {
		const reduceMotion = window.matchMedia(
			"(prefers-reduced-motion: reduce)"
		).matches;

		if (!reduceMotion && "IntersectionObserver" in window) {
			impactSection.classList.add("is-reveal-ready");
			impactSection
				.querySelectorAll(".counter-band__stat")
				.forEach((stat, idx) => {
					stat.style.setProperty("--stat-delay", `${180 + idx * 90}ms`);
				});

			const impactObserver = new IntersectionObserver(
				(entries, obs) => {
					entries.forEach((entry) => {
						if (!entry.isIntersecting) return;
						impactSection.classList.add("is-visible");
						obs.unobserve(entry.target);
					});
				},
				{ threshold: 0.22, rootMargin: "0px 0px -50px 0px" }
			);
			impactObserver.observe(impactSection);
		}
	}

	const globeCanvas = document.querySelector("#impactGlobe");
	if (globeCanvas) {
		const reduceMotion = window.matchMedia(
			"(prefers-reduced-motion: reduce)"
		).matches;

		let phi = 4.25; // Start facing Middle East, Europe, Asia & Africa
		let pointerInteracting = null;
		let pointerInteractionMovement = 0;
		let currentWidth = 0;
		let globeInstance = null;

		const updateSize = () => {
			const rect = globeCanvas.getBoundingClientRect();
			currentWidth = Math.max(260, Math.round(rect.width));
		};
		updateSize();
		window.addEventListener("resize", updateSize);

		globeCanvas.addEventListener("pointerdown", (e) => {
			pointerInteracting = e.clientX - pointerInteractionMovement;
			globeCanvas.setPointerCapture(e.pointerId);
		});

		globeCanvas.addEventListener("pointermove", (e) => {
			if (pointerInteracting === null) return;
			const delta = e.clientX - pointerInteracting;
			pointerInteractionMovement = delta;
		});

		const releasePointer = () => {
			pointerInteracting = null;
		};
		globeCanvas.addEventListener("pointerup", releasePointer);
		globeCanvas.addEventListener("pointercancel", releasePointer);

		import("https://cdn.jsdelivr.net/npm/cobe@0.6.3/+esm")
			.then(({ default: createGlobe }) => {
				const dpr = Math.min(window.devicePixelRatio || 1, 2);
				globeInstance = createGlobe(globeCanvas, {
					devicePixelRatio: dpr,
					width: currentWidth * dpr,
					height: currentWidth * dpr,
					phi,
					theta: 0.25,
					dark: 0,
					diffuse: 1.35,
					mapSamples: 16000,
					mapBrightness: 6,
					baseColor: [0.95, 0.93, 0.99],
					markerColor: [0.38, 0.15, 0.62],
					glowColor: [0.91, 0.86, 0.99],
					scale: 1.05,
					markers: [
						{ location: [25.2048, 55.2708], size: 0.085 }, // Dubai
						{ location: [25.2854, 51.531], size: 0.085 },  // Doha
						{ location: [24.8607, 67.0011], size: 0.065 }, // Karachi
						{ location: [51.5074, -0.1278], size: 0.065 }, // London
						{ location: [40.7128, -74.006], size: 0.065 }, // New York
						{ location: [1.3521, 103.8198], size: 0.065 }, // Singapore
						{ location: [-26.2041, 28.0473], size: 0.06 }, // Johannesburg
					],
					onRender: (state) => {
						if (!reduceMotion && pointerInteracting === null) {
							phi += 0.0045;
						}
						state.phi = phi + pointerInteractionMovement / 180;
						state.width = currentWidth * dpr;
						state.height = currentWidth * dpr;
					},
				});

				window.addEventListener("beforeunload", () => {
					if (globeInstance) globeInstance.destroy();
				});
			})
			.catch(() => {
				// Graceful fallback if offline
			});
	}

	const productFilters = document.querySelectorAll("[data-product-filter]");
	const productBento = document.querySelector("#productBento");
	const bentoCards = productBento
		? Array.from(productBento.querySelectorAll(".bento-card"))
		: [];

	if (productFilters.length && productBento && bentoCards.length) {
		productFilters.forEach((btn) => {
			btn.addEventListener("click", () => {
				const category = btn.dataset.productFilter;
				productFilters.forEach((b) => {
					const active = b === btn;
					b.classList.toggle("is-active", active);
					b.setAttribute("aria-selected", active ? "true" : "false");
				});

				productBento.classList.toggle("is-filtered", category !== "all");

				bentoCards.forEach((card) => {
					const match =
						category === "all" || card.dataset.category === category;
					card.classList.toggle("is-hidden", !match);
				});
			});
		});
	}

	const innovationSection = document.querySelector("#innovation");
	if (innovationSection) {
		const reduceMotion = window.matchMedia(
			"(prefers-reduced-motion: reduce)"
		).matches;

		if (!reduceMotion && "IntersectionObserver" in window) {
			innovationSection.classList.add("is-reveal-ready");
			innovationSection
				.querySelectorAll(".innovation-card")
				.forEach((card, idx) => {
					card.style.setProperty("--inno-delay", `${idx * 120}ms`);
				});

			const innoObserver = new IntersectionObserver(
				(entries, obs) => {
					entries.forEach((entry) => {
						if (!entry.isIntersecting) return;
						innovationSection.classList.add("is-visible");
						obs.unobserve(entry.target);
					});
				},
				{ threshold: 0.2, rootMargin: "0px 0px -40px 0px" }
			);
			innoObserver.observe(innovationSection);
		}
	}

	const parseYouTubeId = (href) => {
		if (!href) return null;
		try {
			const url = new URL(href, window.location.href);
			const host = url.hostname.replace(/^www\./, "");
			if (host === "youtu.be") {
				const id = url.pathname.split("/").filter(Boolean)[0];
				return id && /^[\w-]{11}$/.test(id) ? id : null;
			}
			if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
				if (url.pathname.startsWith("/embed/")) {
					const id = url.pathname.split("/")[2];
					return id && /^[\w-]{11}$/.test(id) ? id : null;
				}
				const id = url.searchParams.get("v");
				return id && /^[\w-]{11}$/.test(id) ? id : null;
			}
		} catch (_) {
			return null;
		}
		return null;
	};

	const ytLightbox = document.createElement("div");
	ytLightbox.className = "yt-lightbox";
	ytLightbox.setAttribute("hidden", "");
	ytLightbox.innerHTML =
		'<div class="yt-lightbox__dialog" role="dialog" aria-modal="true" aria-label="Video player">' +
		'<button type="button" class="yt-lightbox__close" aria-label="Close video">&times;</button>' +
		'<div class="yt-lightbox__frame-wrap"><iframe title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen playsinline></iframe></div>' +
		"</div>";
	document.body.appendChild(ytLightbox);

	const ytDialog = ytLightbox.querySelector(".yt-lightbox__dialog");
	const ytFrame = ytLightbox.querySelector("iframe");
	const ytCloseBtn = ytLightbox.querySelector(".yt-lightbox__close");
	let ytLastFocus = null;

	const closeYtLightbox = () => {
		if (!ytLightbox.classList.contains("is-open")) return;
		ytLightbox.classList.remove("is-open");
		ytLightbox.setAttribute("hidden", "");
		document.body.classList.remove("yt-lightbox-open");
		ytFrame.removeAttribute("src");
		if (ytLastFocus && typeof ytLastFocus.focus === "function") {
			ytLastFocus.focus();
		}
		ytLastFocus = null;
	};

	const openYtLightbox = (videoId, trigger) => {
		ytLastFocus = trigger || document.activeElement;
		ytFrame.src =
			"https://www.youtube-nocookie.com/embed/" +
			encodeURIComponent(videoId) +
			"?autoplay=1&rel=0&modestbranding=1&playsinline=1";
		ytLightbox.removeAttribute("hidden");
		requestAnimationFrame(() => {
			ytLightbox.classList.add("is-open");
			document.body.classList.add("yt-lightbox-open");
			ytCloseBtn.focus();
		});
	};

	document.addEventListener("click", (event) => {
		const link = event.target.closest("a[href]");
		if (!link) return;
		const videoId = parseYouTubeId(link.getAttribute("href"));
		if (!videoId) return;
		event.preventDefault();
		event.stopPropagation();
		openYtLightbox(videoId, link);
	});

	ytCloseBtn.addEventListener("click", closeYtLightbox);
	ytLightbox.addEventListener("click", (event) => {
		if (event.target === ytLightbox) closeYtLightbox();
	});
	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape") closeYtLightbox();
	});
	ytDialog.addEventListener("click", (event) => event.stopPropagation());

	const showToast = (message, type = "success") => {
		let host = document.querySelector(".itoo-toast-host");
		if (!host) {
			host = document.createElement("div");
			host.className = "itoo-toast-host";
			host.setAttribute("aria-live", "polite");
			document.body.appendChild(host);
		}
		const toast = document.createElement("div");
		toast.className = `itoo-toast itoo-toast--${type}`;
		toast.textContent = message;
		host.appendChild(toast);
		requestAnimationFrame(() => toast.classList.add("is-visible"));
		window.setTimeout(() => {
			toast.classList.remove("is-visible");
			window.setTimeout(() => toast.remove(), 280);
		}, 4200);
	};

	// Contact forms → AJAX submit + toast (no thank-you page)
	document.querySelectorAll('form[action="send-mail.php"]').forEach((form) => {
		if (!form.querySelector('input[name="website"]')) {
			const pot = document.createElement("input");
			pot.type = "text";
			pot.name = "website";
			pot.value = "";
			pot.tabIndex = -1;
			pot.autocomplete = "off";
			pot.setAttribute("aria-hidden", "true");
			pot.style.cssText =
				"position:absolute;left:-9999px;width:1px;height:1px;opacity:0;";
			form.appendChild(pot);
		}

		form.addEventListener("submit", async (event) => {
			event.preventDefault();
			if (!form.checkValidity()) {
				form.reportValidity();
				return;
			}

			const resumeInput = form.querySelector('input[type="file"][name="resume"]');
			if (resumeInput && resumeInput.files && resumeInput.files[0]) {
				const file = resumeInput.files[0];
				const maxBytes = 5 * 1024 * 1024;
				const okExt = /\.(pdf|doc|docx)$/i.test(file.name || "");
				if (!okExt) {
					showToast("Resume must be PDF, DOC, or DOCX.", "error");
					return;
				}
				if (file.size > maxBytes) {
					showToast("Resume must be 5 MB or smaller.", "error");
					return;
				}
			}

			const submitBtn = form.querySelector('[type="submit"]');
			const prevLabel = submitBtn ? submitBtn.textContent : "";
			if (submitBtn) {
				submitBtn.disabled = true;
				submitBtn.textContent = "Sending…";
			}


			const formData = new FormData(form);
			formData.append("access_key", "40343eb7-462f-4b9b-b74b-dea474262223");
			formData.append("from_name", "ITOO Technologies");
			if (!formData.get("subject")) {
				formData.append("subject", "ITOO website enquiry");
			}

			try {
				const response = await fetch("https://api.web3forms.com/submit", {
					method: "POST",
					body: formData,
					headers: { Accept: "application/json" },
				});
				let data = {};
				try {
					data = await response.json();
				} catch (_) {
					data = {};
				}

				if (!response.ok || !data.success) {
					throw new Error(
						data.message || data.error || "Unable to send right now. Please try again."
					);
				}

				form.reset();
				showToast(
					data.message || "Message sent. We’ll get back to you soon.",
					"success"
				);
			} catch (err) {
				showToast(
					err && err.message
						? err.message
						: "Unable to send right now. Please try again.",
					"error"
				);
			} finally {
				if (submitBtn) {
					submitBtn.disabled = false;
					submitBtn.textContent = prevLabel;
				}
			}
		});
	});

});
