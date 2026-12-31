/* Eusyra — progressive enhancements: nav, showreel, work filters & lightbox, interactive studio preview. No dependencies. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Header scroll & mobile drawer ---------- */
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".site-nav");

  function closeNav(restoreFocus) {
    if (!toggle || !nav) return;
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    if (restoreFocus) toggle.focus();
  }

  function onScroll() {
    if (!header) return;
    header.classList.toggle("scrolled", window.scrollY > 24);
  }

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeNav(false);
    });

    document.addEventListener("click", function (event) {
      if (nav.classList.contains("open") && !nav.contains(event.target) && !toggle.contains(event.target)) {
        closeNav(false);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("open")) {
        closeNav(true);
      }
    });
  }

  /* ---------- Active nav scroll-spy ---------- */
  var navLinks = nav ? Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]')) : [];
  if (navLinks.length && "IntersectionObserver" in window) {
    var linkById = {};
    navLinks.forEach(function (a) {
      var id = a.getAttribute("href").slice(1);
      if (id) linkById[id] = a;
    });
    var spyObserver = new IntersectionObserver(function (entries) {
      if (window.scrollY < 160) {
        navLinks.forEach(function (a) { a.classList.remove("is-active"); });
        return;
      }
      entries.forEach(function (entry) {
        if (entry.isIntersecting && linkById[entry.target.id]) {
          navLinks.forEach(function (a) { a.classList.remove("is-active"); });
          linkById[entry.target.id].classList.add("is-active");
        }
      });
    }, { rootMargin: "-35% 0px -55% 0px", threshold: 0 });

    window.addEventListener("scroll", function () {
      if (window.scrollY < 160) {
        navLinks.forEach(function (a) { a.classList.remove("is-active"); });
      }
    }, { passive: true });

    Object.keys(linkById).forEach(function (id) {
      var sec = document.getElementById(id);
      if (sec) spyObserver.observe(sec);
    });
  }

  /* ---------- Hero interactive showreel ---------- */
  var reelFrames = Array.prototype.slice.call(document.querySelectorAll(".hero-reel img"));
  var reelSegs = Array.prototype.slice.call(document.querySelectorAll("[data-reel-index]"));
  var reelTitleEl = document.getElementById("reel-title");
  var reelSpecEl = document.getElementById("reel-spec");
  var reelToggleBtn = document.getElementById("reel-toggle");

  var REEL_ITEMS = [
    { title: "01 · Pay Me Not To", spec: "Music video · 90 BPM · Local GPU" },
    { title: "02 · Lighthouse", spec: "Short film · Storm ballad · 24 fps" },
    { title: "03 · Broken Record", spec: "Music video · Character-locked" },
    { title: "04 · Closed Weights (429 IPO)", spec: "DarkMatter 3D WebGPU · ACE-Step 1.5" }
  ];

  if (reelFrames.length && reelSegs.length) {
    var reelIdx = 0;
    var reelPaused = Boolean(reduceMotion);
    var reelTimer = null;

    function renderReel(index) {
      reelIdx = (index + reelFrames.length) % reelFrames.length;
      reelFrames.forEach(function (img, i) {
        img.classList.toggle("is-active", i === reelIdx);
      });
      reelSegs.forEach(function (btn, i) {
        btn.setAttribute("aria-pressed", i === reelIdx ? "true" : "false");
      });
      var meta = REEL_ITEMS[reelIdx];
      if (meta && reelTitleEl) reelTitleEl.textContent = meta.title;
      if (meta && reelSpecEl) reelSpecEl.textContent = meta.spec;
    }

    function syncReelTimer() {
      if (reelTimer) {
        clearInterval(reelTimer);
        reelTimer = null;
      }
      if (!reelPaused) {
        reelTimer = setInterval(function () {
          renderReel(reelIdx + 1);
        }, 6500);
      }
      if (reelToggleBtn) {
        reelToggleBtn.setAttribute("aria-pressed", reelPaused ? "true" : "false");
        reelToggleBtn.textContent = reelPaused ? "Play" : "Pause";
        reelToggleBtn.setAttribute("aria-label", reelPaused ? "Resume showreel cycling" : "Pause showreel cycling");
      }
    }

    reelSegs.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.getAttribute("data-reel-index"), 10);
        if (!isNaN(idx)) {
          renderReel(idx);
          syncReelTimer();
        }
      });
    });

    if (reelToggleBtn) {
      reelToggleBtn.addEventListener("click", function () {
        reelPaused = !reelPaused;
        syncReelTimer();
      });
    }

    renderReel(0);
    syncReelTimer();
  }

  /* ---------- Selected work filters & production lightbox ---------- */
  var filterBtns = Array.prototype.slice.call(document.querySelectorAll("[data-work-filter]"));
  var workCards = Array.prototype.slice.call(document.querySelectorAll(".work-grid .card"));
  var workCountEl = document.getElementById("work-count");

  if (filterBtns.length && workCards.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var category = btn.getAttribute("data-work-filter");
        filterBtns.forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        var visible = 0;
        workCards.forEach(function (card) {
          var cardCat = card.getAttribute("data-category");
          var match = category === "all" || cardCat === category;
          card.hidden = !match;
          if (match) visible += 1;
        });
        if (workCountEl) {
          workCountEl.textContent = "Showing " + visible + " of " + workCards.length + " productions";
        }
      });
    });
  }

  var WORK_DATA = [
    {
      id: "pay",
      title: "Pay Me Not To",
      year: "2026",
      tag: "Music video",
      image: "assets/poster-pay.jpg",
      alt: "Two figures on a rain-soaked neon boardroom floor, seen from above.",
      desc: "A rain-soaked boardroom flip, cut to a 90 BPM trap score. Locked twin choreography across overhead crane and low-angle tracking shots.",
      specs: ["16:9 · 24 fps", "90 BPM trap score", "Character-locked", "Local GPU render"],
      steps: [
        { stage: "Brief & beat sheet", detail: "90 BPM bar-accurate cue map built before first keyframe." },
        { stage: "Identity lock", detail: "Dual wardrobe and silhouette locked across overhead and close takes." },
        { stage: "Lighting & rain pass", detail: "Cyan neon floor bounce matched to practical dark reflections." },
        { stage: "Final cut & grade", detail: "Hard-cut editorial mastered to 1080p BT.709 stereo." }
      ],
      mailto: "mailto:eusyra@aitherium.com?subject=Commission%20inquiry%20—%20Music%20video%20(Pay%20Me%20Not%20To%20style)"
    },
    {
      id: "broken",
      title: "Broken Record",
      year: "2026",
      tag: "Music video",
      image: "assets/poster-broken.jpg",
      alt: "A masked figure in a dark hooded coat plays a chrome violin against black.",
      desc: "One character, a chrome violin, and a loop that will not close. Minimal obsidian soundstage with metallic rim highlights and precision bow timing.",
      specs: ["16:9 · 24 fps", "Solo character study", "Chrome shader pass", "Original — Aither"],
      steps: [
        { stage: "Character design", detail: "Single masked performer silhouette with articulated chrome gauntlets." },
        { stage: "Performance keyframes", detail: "Continuous pose transitions matched to string phrasing." },
        { stage: "Monochrome stage grade", detail: "High-contrast cold steel key light against pure black void." },
        { stage: "Loop editorial", detail: "Seamless match-cut ending built for social and full-track delivery." }
      ],
      mailto: "mailto:eusyra@aitherium.com?subject=Commission%20inquiry%20—%20Music%20video%20(Broken%20Record%20style)"
    },
    {
      id: "lighthouse",
      title: "Lighthouse",
      year: "2026",
      tag: "Short film",
      image: "assets/poster-lighthouse.jpg",
      alt: "A storm breaks between black cliffs, lit from within by ember-orange fissures.",
      desc: "A storm-lit ballad in a single visual language. Basalt sea cliffs, glacial sea spray, and internal ember fissures held to one coherent LUT.",
      specs: ["16:9 · 24 fps", "Single visual language", "Ember & sea palette", "Original — Aither"],
      steps: [
        { stage: "Visual bible", detail: "Strict basalt, glacial foam, and volcanic ember color script." },
        { stage: "Atmosphere & fluid motion", detail: "Wave surges and mist scaled for widescreen theatrical framing." },
        { stage: "Camera re-shoots", detail: "Re-framed key storm beats from alternate lenses without losing terrain." },
        { stage: "Score & mix", detail: "Dynamic storm foley layered beneath an original orchestral ballad." }
      ],
      mailto: "mailto:eusyra@aitherium.com?subject=Commission%20inquiry%20—%20Short%20film%20(Lighthouse%20style)"
    },
    {
      id: "holiday",
      title: "Personalised holiday film",
      year: "2027",
      tag: "Holiday film",
      image: "assets/poster-holiday.jpg",
      alt: "A snow-covered family home at blue hour glowing with warm ember hearth light beneath a cyan aurora.",
      desc: "Your names, your house, and a Santa who knows the family. Warm blue-hour cinematography tailored from your photos and notes — 2027 seasonal slots open early.",
      specs: ["16:9 · Family keepsake", "Your home & names", "Private local render", "2027 bookings open"],
      steps: [
        { stage: "Family brief", detail: "Share names, ages, favourite memories, and optional home reference photos." },
        { stage: "Private storyboard", detail: "Approve every beat and hearth-lit frame before rendering begins." },
        { stage: "Sovereign local render", detail: "Family photos stay on our local hardware and are never shared." },
        { stage: "TV & mobile masters", detail: "Delivered ready for living-room screens with optional captions." }
      ],
      mailto: "mailto:eusyra@aitherium.com?subject=2027%20Personalised%20Holiday%20Film%20booking"
    },
    {
      id: "explainer",
      title: "Explainer series",
      year: "2026",
      tag: "Brand",
      image: "assets/poster-explainer.jpg",
      alt: "A dark studio tabletop lit by cyan glass storyboards and warm ember-lit architectural miniatures.",
      desc: "A product story told in three short episodes. Architectural tabletop miniatures paired with crisp holographic diagrams for technical launches.",
      specs: ["3-episode arc", "Brand look-dev", "Tabletop miniatures", "Studio release"],
      steps: [
        { stage: "Narrative script", detail: "Complex infrastructure distilled into three tight 90-second chapters." },
        { stage: "Set & diagram system", detail: "Consistent tabletop lighting and cyan glass overlay grammar." },
        { stage: "Multi-aspect masters", detail: "16:9 hero cuts plus square and vertical launch cutdowns." },
        { stage: "Voice & sound design", detail: "Clean studio narration mastered with tactile foley beds." }
      ],
      mailto: "mailto:eusyra@aitherium.com?subject=Commission%20inquiry%20—%20Brand%20explainer%20series"
    },
    {
      id: "closed-weights",
      title: "Closed Weights (429 IPO)",
      year: "2026",
      tag: "Local GPU proof",
      image: "assets/poster-closed-weights.jpg",
      alt: "A futuristic 3D performer surrounded by luminous cyan and ember holographic audio waveform rings on a dark reflective soundstage.",
      desc: "One 98-second satirical track rendered 100% locally on an RTX 5090 in two full 1080p editions — DarkMatter 3D WebGPU (20ms wav2vec2 phoneme lip-sync, 2,352 RGBA frames) and Wan 2.2 Diffusion (26 beat-matched cuts) — locked to an ACE-Step 1.5 -13 LUFS master. Marginal cloud render spend: $0.00.",
      specs: ["1080p · 1:38", "ACE-Step 1.5 (-13 LUFS)", "DarkMatter 3D + Wan 2.2", "$0.00 cloud render"],
      steps: [
        { stage: "ACE-Step 1.5 master", detail: "Single-shot 98s stereo track rendered locally and mastered to -13 LUFS." },
        { stage: "Word & phoneme sync", detail: "284 word timestamps + 20ms wav2vec2 phoneme timelines across 7 segments." },
        { stage: "Dual visual pipelines", detail: "DarkMatter 3D WebGPU VRM performer AND 26-cut Wan 2.2 i2v diffusion edition." },
        { stage: "NVENC BT.709 delivery", detail: "1080p h264_nvenc faststart MP4 streamed directly from eusyra.com/watch." }
      ],
      mailto: "mailto:eusyra@aitherium.com?subject=Commission%20inquiry%20—%20Local%20GPU%20music%20video",
      watchDarkmatter: "https://eusyra.com/watch/closed-weights-429-ipo-darkmatter",
      watchDiffusion: "https://eusyra.com/watch/closed-weights-429-ipo"
    }
  ];

  var dialog = document.getElementById("work-modal");
  var dialogClose = document.getElementById("dialog-close");
  var dialogPrev = document.getElementById("dialog-prev");
  var dialogNext = document.getElementById("dialog-next");
  var dialogKicker = document.getElementById("dialog-kicker");
  var dialogImg = document.getElementById("dialog-img");
  var dialogTitle = document.getElementById("dialog-title");
  var dialogSpecs = document.getElementById("dialog-specs");
  var dialogDesc = document.getElementById("dialog-desc");
  var dialogPipeline = document.getElementById("dialog-pipeline");
  var dialogActions = document.getElementById("dialog-actions");

  var activeWorkIdx = 0;
  var lastTriggerEl = null;

  function renderWorkModal(idx) {
    activeWorkIdx = (idx + WORK_DATA.length) % WORK_DATA.length;
    var item = WORK_DATA[activeWorkIdx];
    if (!item) return;

    if (dialogKicker) dialogKicker.textContent = item.tag + " · " + item.year + " · " + (activeWorkIdx + 1) + " / " + WORK_DATA.length;
    if (dialogImg) {
      dialogImg.src = item.image;
      dialogImg.alt = item.alt;
    }
    if (dialogTitle) dialogTitle.textContent = item.title;
    if (dialogDesc) dialogDesc.textContent = item.desc;

    if (dialogSpecs) {
      dialogSpecs.textContent = "";
      item.specs.forEach(function (spec) {
        var li = document.createElement("li");
        li.textContent = spec;
        dialogSpecs.appendChild(li);
      });
    }

    if (dialogPipeline) {
      dialogPipeline.textContent = "";
      item.steps.forEach(function (step, i) {
        var li = document.createElement("li");
        var num = document.createElement("span");
        num.className = "dialog-step-n";
        num.textContent = "0" + (i + 1);
        var box = document.createElement("div");
        var strong = document.createElement("strong");
        strong.textContent = step.stage;
        var span = document.createElement("span");
        span.textContent = step.detail;
        box.appendChild(strong);
        box.appendChild(span);
        li.appendChild(num);
        li.appendChild(box);
        dialogPipeline.appendChild(li);
      });
    }

    if (dialogActions) {
      dialogActions.textContent = "";
      if (item.watchDarkmatter) {
        var dm = document.createElement("a");
        dm.className = "btn btn--solid";
        dm.href = item.watchDarkmatter;
        dm.target = "_blank";
        dm.rel = "noopener noreferrer";
        dm.textContent = "Watch DarkMatter 3D (1080p) ↗";
        dialogActions.appendChild(dm);
      }
      if (item.watchDiffusion) {
        var wan = document.createElement("a");
        wan.className = "btn";
        wan.href = item.watchDiffusion;
        wan.target = "_blank";
        wan.rel = "noopener noreferrer";
        wan.textContent = "Watch Wan 2.2 Edition ↗";
        dialogActions.appendChild(wan);
      }
      var comm = document.createElement("a");
      comm.className = item.watchDarkmatter ? "btn btn--quiet" : "btn btn--solid";
      comm.href = item.mailto;
      comm.textContent = "Commission similar →";
      dialogActions.appendChild(comm);
    }
  }

  function openWorkModal(idx, trigger) {
    if (!dialog) return;
    lastTriggerEl = trigger || document.activeElement;
    renderWorkModal(idx);
    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  }

  function closeWorkModal() {
    if (!dialog) return;
    if (typeof dialog.close === "function" && dialog.open) {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
    }
    if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
      lastTriggerEl.focus();
    }
  }

  var inspectBtns = Array.prototype.slice.call(document.querySelectorAll("[data-work-open]"));
  inspectBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var idx = parseInt(btn.getAttribute("data-work-open"), 10);
      if (!isNaN(idx)) openWorkModal(idx, btn);
    });
  });

  if (dialog) {
    if (dialogClose) dialogClose.addEventListener("click", closeWorkModal);
    if (dialogPrev) dialogPrev.addEventListener("click", function () { renderWorkModal(activeWorkIdx - 1); });
    if (dialogNext) dialogNext.addEventListener("click", function () { renderWorkModal(activeWorkIdx + 1); });

    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) closeWorkModal();
    });

    dialog.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        renderWorkModal(activeWorkIdx - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        renderWorkModal(activeWorkIdx + 1);
      }
    });

    dialog.addEventListener("close", function () {
      if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
        lastTriggerEl.focus();
      }
    });
  }

  /* ---------- Interactive Eusyra Studio Workbench Preview ---------- */
  var studioTabs = Array.prototype.slice.call(document.querySelectorAll("[data-studio-shot]"));
  var studioClips = Array.prototype.slice.call(document.querySelectorAll("[data-studio-clip]"));
  var studioImg = document.getElementById("studio-img");
  var studioBarTitle = document.getElementById("studio-bar-title");
  var studioBarStatus = document.getElementById("studio-bar-status");
  var studioHudRig = document.getElementById("studio-hud-rig");
  var studioHudAudio = document.getElementById("studio-hud-audio");
  var studioMetaShot = document.getElementById("studio-meta-shot");
  var studioMetaEngine = document.getElementById("studio-meta-engine");
  var studioMetaTimecode = document.getElementById("studio-meta-timecode");
  var studioPlayBtn = document.getElementById("studio-play-btn");

  var STUDIO_SHOTS = [
    {
      label: "Shot 01 · Cold open",
      image: "assets/poster-explainer.jpg",
      alt: "Studio storyboard tabletop with cyan glass frames and architectural miniatures.",
      rig: "Rig: Overhead macro 50mm",
      audio: "Audio: Studio narration · 48 kHz",
      shot: "Shot 01 / 05",
      engine: "ComfyUI · Look-Dev",
      timecode: "00:00:04:12",
      status: "Approved"
    },
    {
      label: "Shot 02 · Boardroom",
      image: "assets/poster-pay.jpg",
      alt: "Two figures on a rain-soaked neon boardroom floor seen from above.",
      rig: "Rig: Crane high-angle 28mm",
      audio: "Audio: 90 BPM trap stem · -13 LUFS",
      shot: "Shot 02 / 05",
      engine: "RTX 5090 · Char Lock",
      timecode: "00:00:26:08",
      status: "Character locked"
    },
    {
      label: "Shot 03 · Soundstage",
      image: "assets/poster-closed-weights.jpg",
      alt: "3D performer standing inside holographic cyan and ember waveform rings on a dark soundstage.",
      rig: "Rig: Orbital dolly 35mm",
      audio: "Audio: ACE-Step 1.5 · 20ms lip-sync",
      shot: "Shot 03 / 05",
      engine: "DarkMatter 3D WebGPU",
      timecode: "00:00:52:19",
      status: "Rendering · 24 fps"
    },
    {
      label: "Shot 04 · Storm cliff",
      image: "assets/poster-lighthouse.jpg",
      alt: "Storm waves crashing between black cliffs lit by ember fissures.",
      rig: "Rig: Anamorphic wide 24mm",
      audio: "Audio: Orchestral ballad + foley",
      shot: "Shot 04 / 05",
      engine: "Wan 2.2 · BT.709 LUT",
      timecode: "00:01:18:04",
      status: "Graded"
    },
    {
      label: "Shot 05 · Hearth light",
      image: "assets/poster-holiday.jpg",
      alt: "Snow-covered family home glowing warmly at blue hour beneath a cyan aurora.",
      rig: "Rig: Steadicam push 40mm",
      audio: "Audio: Eusyra Sound · Stereo master",
      shot: "Shot 05 / 05",
      engine: "Private Local GPU",
      timecode: "00:01:36:22",
      status: "Master ready"
    }
  ];

  if (studioTabs.length && studioImg) {
    var studioIdx = 2;
    var studioPlaying = false;
    var studioTimer = null;

    function selectShot(index) {
      studioIdx = (index + STUDIO_SHOTS.length) % STUDIO_SHOTS.length;
      var s = STUDIO_SHOTS[studioIdx];
      studioTabs.forEach(function (tab, i) {
        var active = i === studioIdx;
        tab.setAttribute("aria-selected", active ? "true" : "false");
        tab.tabIndex = active ? 0 : -1;
      });
      studioClips.forEach(function (clip, i) {
        clip.classList.toggle("is-active", i === studioIdx);
        clip.setAttribute("aria-pressed", i === studioIdx ? "true" : "false");
      });
      studioImg.src = s.image;
      studioImg.alt = s.alt;
      if (studioBarTitle) studioBarTitle.textContent = "Eusyra Studio — " + s.label;
      if (studioBarStatus) studioBarStatus.textContent = studioPlaying ? "Playing sequence" : s.status;
      if (studioHudRig) studioHudRig.textContent = s.rig;
      if (studioHudAudio) studioHudAudio.textContent = s.audio;
      if (studioMetaShot) studioMetaShot.textContent = s.shot;
      if (studioMetaEngine) studioMetaEngine.textContent = s.engine;
      if (studioMetaTimecode) studioMetaTimecode.textContent = s.timecode;
    }

    function setStudioPlaying(playing) {
      studioPlaying = playing;
      if (studioTimer) {
        clearInterval(studioTimer);
        studioTimer = null;
      }
      if (studioPlaying) {
        studioTimer = setInterval(function () {
          selectShot(studioIdx + 1);
        }, 2800);
      }
      if (studioPlayBtn) {
        studioPlayBtn.setAttribute("aria-pressed", studioPlaying ? "true" : "false");
        studioPlayBtn.textContent = studioPlaying ? "❚❚ Pause sequence" : "▶ Preview sequence";
      }
      if (studioBarStatus) {
        studioBarStatus.textContent = studioPlaying ? "Playing sequence" : STUDIO_SHOTS[studioIdx].status;
      }
    }

    studioTabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var i = parseInt(tab.getAttribute("data-studio-shot"), 10);
        if (!isNaN(i)) selectShot(i);
      });
      tab.addEventListener("keydown", function (event) {
        var next = null;
        if (event.key === "ArrowDown" || event.key === "ArrowRight") next = studioIdx + 1;
        else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = studioIdx - 1;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = STUDIO_SHOTS.length - 1;
        if (next !== null) {
          event.preventDefault();
          selectShot(next);
          studioTabs[studioIdx].focus();
        }
      });
    });

    studioClips.forEach(function (clip) {
      clip.addEventListener("click", function () {
        var i = parseInt(clip.getAttribute("data-studio-clip"), 10);
        if (!isNaN(i)) selectShot(i);
      });
    });

    if (studioPlayBtn) {
      studioPlayBtn.addEventListener("click", function () {
        setStudioPlaying(!studioPlaying);
      });
    }

    selectShot(studioIdx);
  }

  /* ---------- 1-click Copy Email ---------- */
  var copyBtns = Array.prototype.slice.call(document.querySelectorAll("[data-copy-email]"));
  copyBtns.forEach(function (btn) {
    var originalLabel = btn.textContent;
    var resetTimer = null;

    function flashStatus(label) {
      if (resetTimer) clearTimeout(resetTimer);
      btn.textContent = label;
      resetTimer = setTimeout(function () {
        btn.textContent = originalLabel;
        resetTimer = null;
      }, 2200);
    }

    function fallbackCopy(text) {
      try {
        var el = document.createElement("textarea");
        el.value = text;
        el.setAttribute("readonly", "");
        el.className = "sr-only";
        document.body.appendChild(el);
        el.select();
        var ok = typeof document.execCommand === "function" && document.execCommand("copy");
        document.body.removeChild(el);
        return Boolean(ok);
      } catch (e) {
        return false;
      }
    }

    btn.addEventListener("click", function () {
      var addr = btn.getAttribute("data-copy-email") || "eusyra@aitherium.com";
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(addr).then(function () {
          flashStatus("Copied");
        }).catch(function () {
          flashStatus(fallbackCopy(addr) ? "Copied" : "Copy failed");
        });
      } else {
        flashStatus(fallbackCopy(addr) ? "Copied" : "Copy failed");
      }
    });
  });

  /* ---------- Scroll reveals (fail-open) ---------- */
  var reveals = document.querySelectorAll("[data-reveal]");

  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("in"); });
    return;
  }

  function reveal(el) {
    el.classList.add("in");
    if (observer) observer.unobserve(el);
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) reveal(entry.target);
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });

  function sweep() {
    var limit = window.scrollY + window.innerHeight + 240;
    reveals.forEach(function (el) {
      if (!el.classList.contains("in") && el.getBoundingClientRect().top + window.scrollY < limit) {
        reveal(el);
      }
    });
  }

  reveals.forEach(function (el) { observer.observe(el); });
  window.addEventListener("scroll", sweep, { passive: true });
  window.addEventListener("beforeprint", function () {
    reveals.forEach(reveal);
  });
  sweep();
})();
