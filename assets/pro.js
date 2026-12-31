/* Eusyra — World Studio Pro setup page. Handles post-checkout banners and local step progress. No key collection. */
(function () {
  "use strict";

  var successBanner = document.getElementById("checkout-banner");
  var canceledBanner = document.getElementById("checkout-canceled-banner");
  var preCheckoutCta = document.getElementById("pro-subscribe-cta");

  var params = null;
  try {
    params = new URLSearchParams(window.location.search);
  } catch (e) {
    params = null;
  }

  if (params) {
    var state = (params.get("checkout") || "").toLowerCase();
    if (state === "success" && successBanner) {
      successBanner.hidden = false;
      document.title = "World Studio Pro activated — Setup | Eusyra";
      if (preCheckoutCta) {
        preCheckoutCta.textContent = "Pass activated — start Step 01 ↓";
        preCheckoutCta.setAttribute("href", "#setup");
        preCheckoutCta.removeAttribute("target");
        preCheckoutCta.removeAttribute("rel");
      }
    } else if ((state === "canceled" || state === "cancel") && canceledBanner) {
      canceledBanner.hidden = false;
      document.title = "Checkout canceled — World Studio Pro | Eusyra";
    }
  }

  /* ---------- Interactive 3-step setup checklist (booleans only, never stores secrets) ---------- */
  var STORAGE_KEY = "eusyra_pro_steps_v1";
  var stepBtns = Array.prototype.slice.call(document.querySelectorAll("[data-step-check]"));
  var progressText = document.getElementById("pro-progress-text");
  var progressFill = document.getElementById("pro-progress-fill");

  if (!stepBtns.length) return;

  function loadDone() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveDone(map) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch (e) {
      // Private browsing / disabled storage: keep in-memory state cleanly.
    }
  }

  var doneMap = loadDone();

  function renderChecklist() {
    var count = 0;
    stepBtns.forEach(function (btn) {
      var id = btn.getAttribute("data-step-check");
      var isDone = Boolean(doneMap[id]);
      if (isDone) count += 1;
      btn.setAttribute("aria-pressed", isDone ? "true" : "false");
      btn.textContent = isDone ? "Done ✓" : "Mark done";
      var stepRow = btn.closest(".step");
      if (stepRow) stepRow.classList.toggle("is-done", isDone);
    });

    var total = stepBtns.length;
    var pct = Math.round((count / total) * 100);
    if (progressFill) progressFill.style.width = pct + "%";
    if (progressText) {
      progressText.textContent = count === total
        ? "All " + total + " steps complete — ready to launch World Studio"
        : count + " of " + total + " setup steps marked done";
    }
  }

  stepBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.getAttribute("data-step-check");
      doneMap[id] = !doneMap[id];
      saveDone(doneMap);
      renderChecklist();
    });
  });

  renderChecklist();
})();
