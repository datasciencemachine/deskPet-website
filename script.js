(() => {
  "use strict";

  const config = window.DESKPET_CONFIG || {};
  const builds = config.builds || {};
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Keep displayed release information in one place.
  document.querySelectorAll("[data-version]").forEach((node) => {
    node.textContent = config.version || "Early access";
  });
  const year = document.getElementById("footer-year");
  if (year) year.textContent = String(new Date().getFullYear());

  // Turn download links on only when a real installer has been added.
  document.querySelectorAll("[data-download]").forEach((link) => {
    const platform = link.dataset.download;
    const build = builds[platform];
    const label = link.querySelector(".download-label");
    if (build && build.available && build.url) {
      link.href = build.url;
      link.removeAttribute("aria-disabled");
      link.classList.remove("is-unavailable");
      if (label) label.textContent = platform === "mac" ? "Download for macOS" : "Download for Windows";
      link.setAttribute("download", "");
      const status = document.querySelector(`[data-download-status="${platform}"]`);
      if (status) status.textContent = "Ready to download · " + (build.label || "Installer available");
    } else {
      link.href = "#download";
      link.setAttribute("aria-disabled", "true");
      link.classList.add("is-unavailable");
      if (label) label.textContent = platform === "mac" ? "macOS build coming soon" : "Windows build coming soon";
      link.addEventListener("click", (event) => {
        event.preventDefault();
        const status = document.querySelector(`[data-download-status="${platform}"]`);
        if (status) {
          status.textContent = "This installer has not been published yet. Please check back for the first public build.";
          status.classList.add("status-attention");
        }
      });
    }
  });

  // Recommend the visitor's likely operating system without hiding the other build.
  const ua = navigator.userAgent.toLowerCase();
  const likelyPlatform = ua.includes("mac") ? "mac" : (ua.includes("win") ? "win" : null);
  if (likelyPlatform) {
    document.querySelectorAll(`[data-os-card="${likelyPlatform}"]`).forEach((card) => card.classList.add("is-recommended"));
    document.querySelectorAll(`[data-os-group="${likelyPlatform}"]`).forEach((group) => group.classList.add("is-recommended"));
  }

  // Mobile navigation.
  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".primary-nav");
  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      const expanded = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!expanded));
      navToggle.setAttribute("aria-label", expanded ? "Open navigation" : "Close navigation");
      nav.classList.toggle("is-open", !expanded);
      document.body.classList.toggle("nav-open", !expanded);
    });
    nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.setAttribute("aria-label", "Open navigation");
      nav.classList.remove("is-open");
      document.body.classList.remove("nav-open");
    }));
  }

  // Continuous companion animation showcase with preloading, crossfade, viewport pause, and reduced-motion support.
  const DEFAULT_SHOWCASE_SEQUENCE = [
    {
      src: "assets/gifs/reactions/blinkingMov.gif",
      alt: "DeskPet cat sitting quietly and blinking",
      caption: "Keeping you quiet company while the day begins.",
      duration: 4800
    },
    {
      src: "assets/gifs/reactions/coding.gif",
      alt: "DeskPet cat typing along on a tiny keyboard",
      caption: "Typing along while you’re heads down in code.",
      duration: 5400
    },
    {
      src: "assets/gifs/reactions/mailCheck.gif",
      alt: "DeskPet cat checking a stack of mail",
      caption: "Sorting through the inbox right beside you.",
      duration: 6000
    },
    {
      src: "assets/gifs/reactions/stretchForward.gif",
      alt: "DeskPet cat doing a big stretch",
      caption: "Pausing for a well-earned afternoon stretch.",
      duration: 3940
    },
    {
      src: "assets/gifs/reactions/playinYarn.gif",
      alt: "DeskPet cat batting at a pink ball of yarn",
      caption: "Batting a ball of yarn between tasks.",
      duration: 5040
    },
    {
      src: "assets/gifs/reactions/goingToSleep.gif",
      alt: "DeskPet cat getting sleepy and curling up",
      caption: "Getting sleepy as the workday winds down.",
      duration: 2300
    },
    {
      src: "assets/gifs/reactions/sleeping.gif",
      alt: "DeskPet cat curled up sleeping peacefully",
      caption: "Curled up fast asleep for the night.",
      duration: 5450
    },
    {
      src: "assets/gifs/reactions/wakingUp.gif",
      alt: "DeskPet cat waking up refreshed",
      caption: "Waking up ready to do it all over again.",
      duration: 2300
    }
  ];

  function initCompanionShowcase() {
    const root = document.getElementById("companion-showcase");
    const stage = document.getElementById("showcase-stage");
    if (!root || !stage) return;

    const layers = [
      stage.querySelector('[data-showcase-layer="0"]'),
      stage.querySelector('[data-showcase-layer="1"]')
    ];
    if (!layers[0] || !layers[1]) return;

    const captionWrap = document.getElementById("showcase-caption-wrap");
    const captions = captionWrap
      ? [
          captionWrap.querySelector('[data-showcase-caption="0"]'),
          captionWrap.querySelector('[data-showcase-caption="1"]')
        ]
      : [null, null];

    const rawSequence = Array.isArray(config.showcaseSequence) && config.showcaseSequence.length > 0
      ? config.showcaseSequence
      : DEFAULT_SHOWCASE_SEQUENCE;
    const sequence = rawSequence.filter((item) => item && typeof item.src === "string" && item.src.trim().length > 0);
    if (sequence.length === 0) {
      stage.classList.add("is-fallback");
      return;
    }

    const parsedFade = Number(config.showcaseCrossfadeMs);
    const crossfadeMs = Number.isFinite(parsedFade) && parsedFade >= 0 ? Math.min(parsedFade, 1000) : 380;
    root.style.setProperty("--showcase-fade", `${crossfadeMs}ms`);

    const hasAnyCaptions = sequence.some((item) => typeof item.caption === "string" && item.caption.trim().length > 0);
    if (captionWrap && !hasAnyCaptions) {
      captionWrap.classList.add("has-no-captions");
    }

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const blobPromises = new Map();
    const validSources = new Map();
    const layerObjectUrls = [null, null];

    let activeSlot = 0;
    let currentIndex = 0;
    let timerId = null;
    let timerStartedAt = 0;
    let remainingMs = getDuration(sequence[0]);
    let isInViewport = !("IntersectionObserver" in window);
    let isTransitioning = false;
    let isDestroyed = false;

    function getDuration(item) {
      const value = Number(item && item.duration);
      return Number.isFinite(value) && value >= 800 ? value : 4500;
    }

    function revokeObjectUrl(slotIndex) {
      if (layerObjectUrls[slotIndex]) {
        URL.revokeObjectURL(layerObjectUrls[slotIndex]);
        layerObjectUrls[slotIndex] = null;
      }
    }

    function verifyImageUrl(url) {
      return new Promise((resolve) => {
        const probe = new Image();
        probe.decoding = "async";
        probe.onload = () => {
          const valid = probe.naturalWidth > 0;
          if (typeof probe.decode === "function") {
            probe.decode().then(() => resolve(valid), () => resolve(valid));
          } else {
            resolve(valid);
          }
        };
        probe.onerror = () => resolve(false);
        probe.src = url;
      });
    }

    function preloadAnimation(src) {
      if (blobPromises.has(src)) return blobPromises.get(src);

      const promise = (async () => {
        const canFetchBlob = window.location.protocol === "http:" || window.location.protocol === "https:";
        if (canFetchBlob && typeof fetch === "function") {
          try {
            const response = await fetch(src);
            if (response.ok) {
              const rawBlob = await response.blob();
              const gifBlob = rawBlob.type ? rawBlob : new Blob([rawBlob], { type: "image/gif" });
              const tempUrl = URL.createObjectURL(gifBlob);
              const ok = await verifyImageUrl(tempUrl);
              URL.revokeObjectURL(tempUrl);
              validSources.set(src, ok);
              return ok ? gifBlob : null;
            }
            validSources.set(src, false);
            return null;
          } catch {
            // Fall through to standard Image preloading if fetch is blocked.
          }
        }

        const ok = await verifyImageUrl(src);
        validSources.set(src, ok);
        return null;
      })();

      blobPromises.set(src, promise);
      return promise;
    }

    function renderCaption(slotIndex, text) {
      if (!captionWrap || !hasAnyCaptions) return;
      const clean = typeof text === "string" ? text.trim() : "";
      captionWrap.classList.toggle("is-empty", clean.length === 0);
      const target = captions[slotIndex];
      const other = captions[1 - slotIndex];
      if (target) {
        target.textContent = clean;
        target.classList.add("is-active");
        target.removeAttribute("aria-hidden");
      }
      if (other) {
        other.classList.remove("is-active");
        other.setAttribute("aria-hidden", "true");
      }
    }

    function setStaticFirstFrame(imgEl) {
      if (!imgEl || !imgEl.complete || imgEl.naturalWidth === 0) return;
      try {
        const canvas = document.createElement("canvas");
        canvas.width = imgEl.naturalWidth;
        canvas.height = imgEl.naturalHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(imgEl, 0, 0);
        const staticUrl = canvas.toDataURL("image/png");
        if (staticUrl) {
          imgEl.src = staticUrl;
        }
      } catch {
        // Ignore canvas export errors on restricted origins; CSS reduced-motion rules still apply.
      }
    }

    async function prepareLayer(imgEl, item, slotIndex) {
      const cachedBlob = await preloadAnimation(item.src);
      if (validSources.get(item.src) === false) return false;

      let nextUrl = item.src;
      let nextObjectUrl = null;
      if (cachedBlob && !reducedMotionQuery.matches) {
        nextObjectUrl = URL.createObjectURL(cachedBlob);
        nextUrl = nextObjectUrl;
      }

      imgEl.alt = item.alt || "DeskPet animation";
      imgEl.src = nextUrl;

      if (typeof imgEl.decode === "function") {
        try {
          await imgEl.decode();
        } catch {
          // If decode rejects on an animated GIF frame, fallback to naturalWidth check below.
        }
      }

      if (imgEl.complete && imgEl.naturalWidth === 0) {
        if (nextObjectUrl) URL.revokeObjectURL(nextObjectUrl);
        validSources.set(item.src, false);
        return false;
      }

      const previousUrl = layerObjectUrls[slotIndex];
      layerObjectUrls[slotIndex] = nextObjectUrl;
      if (previousUrl && previousUrl !== nextObjectUrl) {
        URL.revokeObjectURL(previousUrl);
      }

      return true;
    }

    function clearTimer() {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    }

    function pauseLoop() {
      if (timerId === null) return;
      clearTimer();
      const elapsed = performance.now() - timerStartedAt;
      remainingMs = Math.max(600, remainingMs - elapsed);
    }

    function resumeLoop() {
      if (isDestroyed || timerId !== null || isTransitioning) return;
      if (!isInViewport || document.hidden || reducedMotionQuery.matches || sequence.length <= 1) {
        return;
      }
      timerStartedAt = performance.now();
      timerId = window.setTimeout(advance, remainingMs);
    }

    async function advance() {
      clearTimer();
      if (isDestroyed || isTransitioning || !isInViewport || document.hidden || reducedMotionQuery.matches) {
        return;
      }

      isTransitioning = true;
      let foundIndex = -1;
      const incomingSlot = 1 - activeSlot;
      const incomingLayer = layers[incomingSlot];
      const outgoingLayer = layers[activeSlot];

      for (let offset = 1; offset <= sequence.length; offset += 1) {
        const candidateIndex = (currentIndex + offset) % sequence.length;
        const candidate = sequence[candidateIndex];
        const ready = await prepareLayer(incomingLayer, candidate, incomingSlot);
        if (isDestroyed) {
          isTransitioning = false;
          return;
        }
        if (ready) {
          foundIndex = candidateIndex;
          break;
        }
      }

      if (foundIndex === -1) {
        stage.classList.add("is-fallback");
        isTransitioning = false;
        return;
      }

      stage.classList.remove("is-fallback");
      const nextItem = sequence[foundIndex];

      // Check again after async decode in case the user scrolled offscreen or enabled reduced motion.
      if (reducedMotionQuery.matches) {
        isTransitioning = false;
        return;
      }

      incomingLayer.removeAttribute("aria-hidden");
      incomingLayer.classList.add("is-active");
      outgoingLayer.classList.remove("is-active");
      outgoingLayer.setAttribute("aria-hidden", "true");
      renderCaption(incomingSlot, nextItem.caption);

      const outgoingSlot = activeSlot;
      window.setTimeout(() => {
        if (!layers[outgoingSlot].classList.contains("is-active")) {
          revokeObjectUrl(outgoingSlot);
        }
      }, crossfadeMs + 80);

      activeSlot = incomingSlot;
      currentIndex = foundIndex;
      remainingMs = getDuration(nextItem);
      isTransitioning = false;

      if (sequence.length > 1) {
        const lookahead = sequence[(currentIndex + 1) % sequence.length];
        preloadAnimation(lookahead.src);
      }

      resumeLoop();
    }

    // Initialize first slide cleanly.
    const initialItem = sequence[0];
    renderCaption(activeSlot, initialItem.caption);
    layers[0].addEventListener("error", () => {
      if (activeSlot === 0 && !isTransitioning) {
        stage.classList.add("is-fallback");
      }
    });

    (async () => {
      const ready = await prepareLayer(layers[0], initialItem, 0);
      if (!ready) {
        if (sequence.length > 1) {
          isTransitioning = false;
          advance();
        } else {
          stage.classList.add("is-fallback");
        }
        return;
      }

      stage.classList.remove("is-fallback");
      if (reducedMotionQuery.matches) {
        setStaticFirstFrame(layers[0]);
      } else if (sequence.length > 1) {
        preloadAnimation(sequence[1].src);
        resumeLoop();
      }
    })();

    if ("IntersectionObserver" in window) {
      const visibilityObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          isInViewport = entry.isIntersecting;
          if (isInViewport) {
            if (!reducedMotionQuery.matches && sequence.length > 1) {
              preloadAnimation(sequence[(currentIndex + 1) % sequence.length].src);
            }
            resumeLoop();
          } else {
            pauseLoop();
          }
        });
      }, { threshold: 0.15 });
      visibilityObserver.observe(root);
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        pauseLoop();
      } else {
        resumeLoop();
      }
    });

    const handleReducedMotionChange = async (event) => {
      if (event.matches) {
        pauseLoop();
        setStaticFirstFrame(layers[activeSlot]);
      } else {
        const currentItem = sequence[currentIndex];
        await prepareLayer(layers[activeSlot], currentItem, activeSlot);
        if (sequence.length > 1) {
          preloadAnimation(sequence[(currentIndex + 1) % sequence.length].src);
        }
        remainingMs = getDuration(currentItem);
        resumeLoop();
      }
    };

    if (typeof reducedMotionQuery.addEventListener === "function") {
      reducedMotionQuery.addEventListener("change", handleReducedMotionChange);
    } else if (typeof reducedMotionQuery.addListener === "function") {
      reducedMotionQuery.addListener(handleReducedMotionChange);
    }

    window.addEventListener("pagehide", () => {
      isDestroyed = true;
      clearTimer();
      revokeObjectUrl(0);
      revokeObjectUrl(1);
    });
  }

  initCompanionShowcase();

  // Any optional GIF slot falls back cleanly when the asset has not been added yet.
  document.querySelectorAll("[data-asset-image]").forEach((image) => {
    const slot = image.closest("[data-asset-slot]");
    if (!slot) return;
    const showFallback = () => slot.classList.add("is-fallback");
    image.addEventListener("error", showFallback);
    if (image.complete && image.naturalWidth === 0) showFallback();
    image.addEventListener("load", () => slot.classList.remove("is-fallback"));
  });

  // OS setup tabs.
  const setupTabs = [...document.querySelectorAll("[data-os-tab]")];
  setupTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const platform = tab.dataset.osTab;
      setupTabs.forEach((other) => {
        const active = other.dataset.osTab === platform;
        other.classList.toggle("is-active", active);
        other.setAttribute("aria-selected", String(active));
        other.tabIndex = active ? 0 : -1;
      });
      document.querySelectorAll("[data-os-panel]").forEach((panel) => {
        panel.hidden = panel.dataset.osPanel !== platform;
      });
    });
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const currentIndex = setupTabs.indexOf(tab);
      const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? setupTabs.length - 1 : (currentIndex + (event.key === "ArrowRight" ? 1 : -1) + setupTabs.length) % setupTabs.length;
      setupTabs[nextIndex].focus();
      setupTabs[nextIndex].click();
    });
  });

  // Small in-page typing demo. This is only a website demonstration, not the desktop app's detection engine.
  const demoInput = document.getElementById("demo-typing-box");
  const demoCat = document.getElementById("demo-cat");
  const demoCallout = document.getElementById("demo-callout");
  const demoStage = document.getElementById("demo-stage");
  if (demoInput && demoCat && demoStage) {
    const moveCat = (active) => {
      demoStage.classList.toggle("is-typing", active);
      demoCat.classList.toggle("is-away", active);
      if (demoCallout) demoCallout.textContent = active ? "I'll give you some room!" : "I'll hang out over here.";
    };
    demoInput.addEventListener("focus", () => moveCat(true));
    demoInput.addEventListener("input", () => moveCat(true));
    demoInput.addEventListener("blur", () => moveCat(false));
  }

  // Gentle reveal as sections enter the viewport.
  const revealItems = document.querySelectorAll(".section-intro, .companion-showcase, .play-card, .avoidance-panel, .download-card, .setup-card, .integration-card, .faq-item");
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const observer = new IntersectionObserver((entries, activeObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          activeObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach((item) => {
      item.classList.add("will-reveal");
      observer.observe(item);
    });
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  // If a feedback destination is configured later, expose a small footer link without inventing an address.
  if (config.feedbackUrl) {
    const footerBottom = document.querySelector(".footer-bottom");
    if (footerBottom) {
      const feedback = document.createElement("a");
      feedback.href = config.feedbackUrl;
      feedback.textContent = "Send feedback";
      feedback.rel = "noopener noreferrer";
      footerBottom.prepend(feedback);
    }
  }
})();
