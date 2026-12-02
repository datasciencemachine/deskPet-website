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
      if (/^https?:\/\//i.test(build.url)) {
        link.removeAttribute("download");
        link.setAttribute("rel", "noopener noreferrer");
      } else {
        link.setAttribute("download", "");
      }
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
      src: "assets/webp/reactions/coding.webp",
      alt: "DeskPet cat typing along on a tiny keyboard",
      caption: "Typing along while you’re heads down in code.",
      duration: 5020
    },
    {
      src: "assets/webp/reactions/mailCheck.webp",
      alt: "DeskPet cat checking a stack of mail",
      caption: "Sorting through the inbox right beside you.",
      duration: 5200
    },
    {
      src: "assets/webp/reactions/stretchForward.webp",
      alt: "DeskPet cat doing a big stretch",
      caption: "Pausing for a well-earned afternoon stretch.",
      duration: 4400
    },
    {
      src: "assets/webp/reactions/blinking.webp",
      alt: "DeskPet cat sitting quietly and blinking",
      caption: "Keeping you quiet company between tasks.",
      duration: 5900
    },
    {
      src: "assets/webp/reactions/playinYarn.webp",
      alt: "DeskPet cat batting at a pink ball of yarn",
      caption: "Batting a ball of yarn between tasks.",
      duration: 3120
    },
    {
      src: "assets/webp/reactions/goingToSleep.webp",
      alt: "DeskPet cat getting sleepy and curling up",
      caption: "Getting sleepy as the workday winds down.",
      duration: 2300
    },
    {
      src: "assets/webp/reactions/sleeping.webp",
      alt: "DeskPet cat curled up sleeping peacefully",
      caption: "Curled up fast asleep for the night.",
      duration: 5450
    },
    {
      src: "assets/webp/reactions/wakingUp.webp",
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

    function inferAnimationMime(src) {
      const clean = src.split(/[?#]/)[0].toLowerCase();
      if (clean.endsWith(".webp")) return "image/webp";
      if (clean.endsWith(".avif")) return "image/avif";
      if (clean.endsWith(".png")) return "image/png";
      return "image/gif";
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
              const animBlob = rawBlob.type ? rawBlob : new Blob([rawBlob], { type: inferAnimationMime(src) });
              const tempUrl = URL.createObjectURL(animBlob);
              const ok = await verifyImageUrl(tempUrl);
              URL.revokeObjectURL(tempUrl);
              validSources.set(src, ok);
              return ok ? animBlob : null;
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
          // If decode rejects on an animated frame, fallback to naturalWidth check below.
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

  // Any optional animation slot falls back cleanly when the asset has not been added yet.
  document.querySelectorAll("[data-asset-image]").forEach((image) => {
    const slot = image.closest("[data-asset-slot]");
    if (!slot) return;
    const showFallback = () => slot.classList.add("is-fallback");
    image.addEventListener("error", showFallback);
    if (image.complete && image.naturalWidth === 0) showFallback();
    image.addEventListener("load", () => slot.classList.remove("is-fallback"));
  });

  // Play cards flip on click/tap or keyboard activation to show macOS & Windows instructions.
  const playCards = [...document.querySelectorAll("[data-play-card]")];
  function setCardFlipped(card, flipped, { moveFocus = false } = {}) {
    const front = card.querySelector(".play-card-front");
    const back = card.querySelector(".play-card-back");
    const frontBtn = front && front.querySelector(".card-flip-btn");
    const backBtn = back && back.querySelector(".card-flip-btn");
    card.classList.toggle("is-flipped", flipped);
    if (front) {
      front.setAttribute("aria-hidden", String(flipped));
      front.inert = flipped;
    }
    if (back) {
      back.setAttribute("aria-hidden", String(!flipped));
      back.inert = !flipped;
    }
    if (frontBtn) {
      frontBtn.setAttribute("aria-expanded", String(flipped));
    }
    if (moveFocus) {
      const targetBtn = flipped ? backBtn : frontBtn;
      if (targetBtn) targetBtn.focus({ preventScroll: true });
    } else {
      const hiddenFace = flipped ? front : back;
      if (hiddenFace && hiddenFace.contains(document.activeElement) && typeof document.activeElement.blur === "function") {
        document.activeElement.blur();
      }
    }
  }

  playCards.forEach((card) => {
    setCardFlipped(card, false);
    card.addEventListener("click", (event) => {
      const selection = window.getSelection ? String(window.getSelection()).trim() : "";
      if (selection.length > 0) return;
      const nextFlipped = !card.classList.contains("is-flipped");
      setCardFlipped(card, nextFlipped, { moveFocus: event.detail === 0 });
    });
    card.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && card.classList.contains("is-flipped")) {
        event.preventDefault();
        setCardFlipped(card, false, { moveFocus: true });
      }
    });
  });

  // OS setup tabs.
  const setupTabs = [...document.querySelectorAll("[data-os-tab]")];
  function activateSetupOs(platform) {
    if (!platform || setupTabs.length === 0) return;
    setupTabs.forEach((other) => {
      const active = other.dataset.osTab === platform;
      other.classList.toggle("is-active", active);
      other.setAttribute("aria-selected", String(active));
      other.tabIndex = active ? 0 : -1;
    });
    document.querySelectorAll("[data-os-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.osPanel !== platform;
    });
  }

  setupTabs.forEach((tab) => {
    tab.addEventListener("click", () => activateSetupOs(tab.dataset.osTab));
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const currentIndex = setupTabs.indexOf(tab);
      const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? setupTabs.length - 1 : (currentIndex + (event.key === "ArrowRight" ? 1 : -1) + setupTabs.length) % setupTabs.length;
      setupTabs[nextIndex].focus();
      setupTabs[nextIndex].click();
    });
  });

  // Dual-OS Companion Handbook (macOS & Windows) + accessible sub-tabs + copyable code blocks.
  const handbookOsButtons = [...document.querySelectorAll("[data-handbook-os]")];
  const handbookViews = [...document.querySelectorAll("[data-handbook-view]")];

  function activateHandbookOs(platform) {
    if (!platform || handbookOsButtons.length === 0) return;
    handbookOsButtons.forEach((btn) => {
      const active = btn.dataset.handbookOs === platform;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    handbookViews.forEach((view) => {
      view.hidden = view.dataset.handbookView !== platform;
    });
  }

  handbookOsButtons.forEach((btn) => {
    btn.addEventListener("click", () => activateHandbookOs(btn.dataset.handbookOs));
  });

  function wireTabGroup(tabSelector, tabAttr, panelSelector, panelAttr) {
    const tabs = [...document.querySelectorAll(tabSelector)];
    const panels = [...document.querySelectorAll(panelSelector)];
    function activate(targetGroup) {
      if (!targetGroup || tabs.length === 0) return;
      tabs.forEach((tab) => {
        const active = tab.getAttribute(tabAttr) === targetGroup;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
      });
      panels.forEach((panel) => {
        panel.hidden = panel.getAttribute(panelAttr) !== targetGroup;
      });
    }
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => activate(tab.getAttribute(tabAttr)));
      tab.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const currentIndex = tabs.indexOf(tab);
        const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (currentIndex + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
        tabs[nextIndex].focus();
        tabs[nextIndex].click();
      });
    });
    return activate;
  }

  const activateGuideTab = wireTabGroup("[data-guide-tab]", "data-guide-tab", "[data-guide-panel]", "data-guide-panel");
  const activateWinTab = wireTabGroup("[data-win-tab]", "data-win-tab", "[data-win-panel]", "data-win-panel");

  if (likelyPlatform === "win") {
    activateSetupOs("win");
    activateHandbookOs("win");
  }

  if (window.location.hash === "#windows-guide") {
    activateHandbookOs("win");
  }

  document.querySelectorAll("[data-open-guide-os], [data-open-guide-tab], [data-open-win-tab]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      if (trigger.dataset.openGuideOs) {
        activateHandbookOs(trigger.dataset.openGuideOs);
      }
      if (trigger.dataset.openGuideTab) {
        activateHandbookOs("mac");
        activateGuideTab(trigger.dataset.openGuideTab);
      }
      if (trigger.dataset.openWinTab) {
        activateHandbookOs("win");
        activateWinTab(trigger.dataset.openWinTab);
      }
    });
  });

  // Copy buttons for PowerShell / JSON / config.json code blocks.
  function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
        document.body.removeChild(area);
        resolve();
      } catch (err) {
        document.body.removeChild(area);
        reject(err);
      }
    });
  }

  document.querySelectorAll("[data-copy-code]").forEach((button) => {
    button.addEventListener("click", async () => {
      const codeEl = button.closest(".code-block")?.querySelector("pre code");
      if (!codeEl) return;
      try {
        await copyTextToClipboard(codeEl.textContent);
        button.textContent = "Copied ✓";
        button.classList.add("is-copied");
        window.setTimeout(() => {
          button.textContent = "Copy";
          button.classList.remove("is-copied");
        }, 1800);
      } catch {
        button.textContent = "Copy failed";
        window.setTimeout(() => {
          button.textContent = "Copy";
        }, 1800);
      }
    });
  });

  // Interactive + auto-looping avoidance demo showcasing typing, text, and cursor dodge.
  function initAvoidanceDemo() {
    const demoInput = document.getElementById("demo-typing-box");
    const demoAutoTyping = document.getElementById("demo-auto-typing");
    const demoCat = document.getElementById("demo-cat");
    const demoCatImg = document.getElementById("demo-cat-img");
    const demoCallout = document.getElementById("demo-callout");
    const demoStage = document.getElementById("demo-stage");
    const ghostCursor = document.getElementById("demo-ghost-cursor");
    if (!demoInput || !demoCat || !demoCatImg || !demoStage) return;

    const demoCfg = config.avoidanceDemo || {};
    const idleSrc = demoCfg.idleSrc || "assets/webp/reactions/blinking.webp";
    const scootSrc = demoCfg.scootSrc || "assets/webp/actions/avoid.webp";
    const scootDurationMs = Number(demoCfg.scootDurationMs) > 300 ? Number(demoCfg.scootDurationMs) : 1880;
    const scootFallbackSrc = demoCfg.scootFallbackSrc || "assets/webp/reactions/headTilt.webp";
    const settledSrc = demoCfg.settledSrc || "assets/webp/reactions/loafTuck.webp";

    let activeScootSrc = scootFallbackSrc;
    let scootBlob = null;
    let activeScootObjectUrl = null;
    let currentPos = demoCat.dataset.pos || "rest";
    let currentMode = "rest";
    let hopClassTimer = null;
    let scootSwapTimer = null;
    let returnTimer = null;
    let resumeAutoTimer = null;
    let autoTimers = [];
    let autoStep = 0;
    let isAutoRunning = false;
    let isStageVisible = !("IntersectionObserver" in window);

    function preloadImg(src) {
      const img = new Image();
      img.decoding = "async";
      img.src = src;
    }

    function revokeScootUrl() {
      if (activeScootObjectUrl) {
        URL.revokeObjectURL(activeScootObjectUrl);
        activeScootObjectUrl = null;
      }
    }

    async function resolveScootAsset() {
      preloadImg(idleSrc);
      preloadImg(scootFallbackSrc);
      preloadImg(settledSrc);
      if (!scootSrc || scootSrc === scootFallbackSrc) return;

      const isHttp = window.location.protocol === "http:" || window.location.protocol === "https:";
      if (isHttp && typeof fetch === "function") {
        try {
          const resp = await fetch(scootSrc);
          if (resp.ok) {
            const rawBlob = await resp.blob();
            const clean = scootSrc.split(/[?#]/)[0].toLowerCase();
            const fallbackType = clean.endsWith(".gif") ? "image/gif" : "image/webp";
            scootBlob = rawBlob.type ? rawBlob : new Blob([rawBlob], { type: fallbackType });
            activeScootSrc = scootSrc;
          }
          return;
        } catch {
          // Fall through to silent Image probe below.
        }
      }

      const probe = new Image();
      probe.decoding = "async";
      probe.onload = () => {
        if (probe.naturalWidth > 0) {
          activeScootSrc = scootSrc;
        }
      };
      probe.src = scootSrc;
    }

    resolveScootAsset();

    function scheduleAuto(fn, delay) {
      const id = window.setTimeout(fn, delay);
      autoTimers.push(id);
      return id;
    }

    function clearAutoTimers() {
      autoTimers.forEach((id) => window.clearTimeout(id));
      autoTimers = [];
    }

    function stopAutoLoop() {
      isAutoRunning = false;
      clearAutoTimers();
      demoStage.classList.remove("is-auto-typing");
      if (demoAutoTyping) demoAutoTyping.textContent = "";
      if (ghostCursor) {
        ghostCursor.classList.remove("is-visible", "is-approaching");
      }
    }

    function clearReturnAndResume() {
      if (returnTimer !== null) {
        window.clearTimeout(returnTimer);
        returnTimer = null;
      }
      if (resumeAutoTimer !== null) {
        window.clearTimeout(resumeAutoTimer);
        resumeAutoTimer = null;
      }
    }

    function setCatSrc(nextSrc) {
      revokeScootUrl();
      if (demoCatImg.getAttribute("src") !== nextSrc) {
        demoCatImg.src = nextSrc;
      }
    }

    function setScootCatSrc() {
      if (scootBlob) {
        const previousUrl = activeScootObjectUrl;
        const freshUrl = URL.createObjectURL(scootBlob);
        activeScootObjectUrl = freshUrl;
        demoCatImg.src = freshUrl;
        if (previousUrl) URL.revokeObjectURL(previousUrl);
      } else {
        setCatSrc(activeScootSrc);
      }
    }

    function transitionCat(nextPos, calloutText, mode) {
      const moved = nextPos !== currentPos || mode !== currentMode;
      currentPos = nextPos;
      currentMode = mode;
      demoCat.dataset.pos = nextPos;
      if (demoCallout && calloutText) {
        demoCallout.textContent = calloutText;
      }

      if (mode === "rest") {
        if (hopClassTimer !== null) {
          window.clearTimeout(hopClassTimer);
          hopClassTimer = null;
        }
        if (scootSwapTimer !== null) {
          window.clearTimeout(scootSwapTimer);
          scootSwapTimer = null;
        }
        demoCat.classList.remove("is-scooting");
        setCatSrc(idleSrc);
        return;
      }

      if (prefersReducedMotion) {
        demoCat.classList.remove("is-scooting");
        setCatSrc(settledSrc);
        return;
      }

      if (moved) {
        if (hopClassTimer !== null) {
          window.clearTimeout(hopClassTimer);
        }
        if (scootSwapTimer !== null) {
          window.clearTimeout(scootSwapTimer);
        }
        demoCat.classList.add("is-scooting");
        setScootCatSrc();
        hopClassTimer = window.setTimeout(() => {
          hopClassTimer = null;
          demoCat.classList.remove("is-scooting");
        }, 620);
        scootSwapTimer = window.setTimeout(() => {
          scootSwapTimer = null;
          if (currentMode === "dodge") {
            setCatSrc(settledSrc);
          }
        }, scootDurationMs);
      } else if (scootSwapTimer === null) {
        setCatSrc(settledSrc);
      }
    }

    function isUserEditing() {
      return document.activeElement === demoInput || demoInput.value.trim().length > 0;
    }

    function scheduleReturnAndAuto() {
      clearReturnAndResume();
      if (isUserEditing()) return;

      returnTimer = window.setTimeout(() => {
        returnTimer = null;
        if (!isUserEditing()) {
          demoStage.classList.remove("is-typing-active");
          transitionCat("rest", "Hanging out nearby…", "rest");
        }
      }, 950);

      resumeAutoTimer = window.setTimeout(() => {
        resumeAutoTimer = null;
        startAutoLoop();
      }, 2800);
    }

    function runTypingStory() {
      if (!isAutoRunning) return;
      transitionCat("rest", "Hanging out nearby…", "rest");

      const sampleText = "ship the early-access build ✨";
      scheduleAuto(() => {
        if (!isAutoRunning || isUserEditing()) return;
        demoStage.classList.add("is-auto-typing", "is-typing-active");
        if (demoAutoTyping) demoAutoTyping.textContent = "";

        for (let i = 1; i <= sampleText.length; i += 1) {
          scheduleAuto(() => {
            if (!isAutoRunning || isUserEditing()) return;
            if (demoAutoTyping) demoAutoTyping.textContent = sampleText.slice(0, i);
            if (i === 11) {
              transitionCat("away-top", "Making room for your typing!", "dodge");
            }
          }, i * 55);
        }

        const doneDelay = sampleText.length * 55 + 1900;
        scheduleAuto(() => {
          if (!isAutoRunning) return;
          demoStage.classList.remove("is-auto-typing", "is-typing-active");
          if (demoAutoTyping) demoAutoTyping.textContent = "";
          transitionCat("rest", "Hanging out nearby…", "rest");
          scheduleAuto(() => {
            if (!isAutoRunning) return;
            autoStep = 1;
            runNextStory();
          }, 900);
        }, doneDelay);
      }, 1700);
    }

    function runCursorStory() {
      if (!isAutoRunning) return;
      transitionCat("rest", "Hanging out nearby…", "rest");

      scheduleAuto(() => {
        if (!isAutoRunning || isUserEditing()) return;
        if (ghostCursor) {
          ghostCursor.classList.remove("is-approaching");
          ghostCursor.classList.add("is-visible");
        }

        scheduleAuto(() => {
          if (!isAutoRunning || isUserEditing()) return;
          if (ghostCursor) ghostCursor.classList.add("is-approaching");

          scheduleAuto(() => {
            if (!isAutoRunning || isUserEditing()) return;
            transitionCat("away-top", "Out of your cursor's way!", "dodge");

            scheduleAuto(() => {
              if (!isAutoRunning) return;
              if (ghostCursor) ghostCursor.classList.remove("is-visible", "is-approaching");
              transitionCat("rest", "Hanging out nearby…", "rest");

              scheduleAuto(() => {
                if (!isAutoRunning) return;
                autoStep = 0;
                runNextStory();
              }, 900);
            }, 2400);
          }, 480);
        }, 120);
      }, 1700);
    }

    function runNextStory() {
      if (!isAutoRunning) return;
      if (autoStep % 2 === 0) {
        runTypingStory();
      } else {
        runCursorStory();
      }
    }

    function startAutoLoop() {
      if (isAutoRunning || prefersReducedMotion || !isStageVisible || document.hidden || isUserEditing()) {
        return;
      }
      isAutoRunning = true;
      runNextStory();
    }

    // Real typing interaction always takes immediate priority.
    const handleTypingActive = () => {
      clearReturnAndResume();
      stopAutoLoop();
      demoStage.classList.add("is-typing-active");
      transitionCat("away-top", "I'll give you some room!", "dodge");
    };

    demoInput.addEventListener("focus", handleTypingActive);
    demoInput.addEventListener("input", handleTypingActive);
    demoInput.addEventListener("blur", () => {
      if (demoInput.value.trim().length > 0) {
        demoStage.classList.add("is-typing-active");
        transitionCat("away-top", "I'll keep out of your notes!", "dodge");
      } else {
        scheduleReturnAndAuto();
      }
    });

    // Real pointer proximity dodge inside #demo-stage.
    demoStage.addEventListener("pointermove", (event) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      const catRect = demoCat.getBoundingClientRect();
      const catCx = catRect.left + catRect.width / 2;
      const catCy = catRect.top + catRect.height / 2;
      const dist = Math.hypot(event.clientX - catCx, event.clientY - catCy);

      if (dist < 88) {
        clearReturnAndResume();
        stopAutoLoop();
        const stageRect = demoStage.getBoundingClientRect();
        const relY = event.clientY - stageRect.top;
        let targetSlot = "away-top";
        if (!isUserEditing() && relY <= stageRect.height / 2) {
          const topSlotDist = Math.hypot(event.clientX - (stageRect.right - 64), event.clientY - (stageRect.bottom - 160));
          const botSlotDist = Math.hypot(event.clientX - (stageRect.right - 62), event.clientY - (stageRect.bottom - 60));
          targetSlot = botSlotDist > topSlotDist ? "away-bottom" : "away-top";
        }
        transitionCat(targetSlot, "Scooting out of your cursor's way!", "dodge");
      }
    });

    demoStage.addEventListener("pointerleave", () => {
      if (!isUserEditing()) {
        scheduleReturnAndAuto();
      }
    });

    if ("IntersectionObserver" in window) {
      const demoObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          isStageVisible = entry.isIntersecting;
          if (isStageVisible) {
            startAutoLoop();
          } else {
            stopAutoLoop();
          }
        });
      }, { threshold: 0.25 });
      demoObserver.observe(demoStage);
    } else {
      startAutoLoop();
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopAutoLoop();
      } else {
        startAutoLoop();
      }
    });

    window.addEventListener("pagehide", revokeScootUrl);
  }

  initAvoidanceDemo();

  // Gentle reveal as sections enter the viewport.
  const revealItems = document.querySelectorAll(".section-intro, .companion-showcase, .play-card, .avoidance-panel, .download-card, .setup-card, .macos-intro-banner, .guide-shell, .integration-card, .faq-item");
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
