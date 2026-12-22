(function () {
  "use strict";

  var WAITLIST_KEY = "quietbrief.waitlist.v1";

  var navToggle = document.getElementById("nav-toggle");
  var siteNav = document.getElementById("site-nav");
  var previewCard = document.querySelector(".preview-card");
  var previewBtn = document.getElementById("preview-enhance");
  var waitlistForm = document.getElementById("waitlist-form");
  var waitlistSuccess = document.getElementById("waitlist-success");
  var waitlistError = document.getElementById("waitlist-error");

  function setNav(open) {
    if (!siteNav || !navToggle) return;
    siteNav.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  }

  if (navToggle) {
    navToggle.addEventListener("click", function () {
      setNav(!siteNav.classList.contains("is-open"));
    });
  }

  if (siteNav) {
    siteNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setNav(false);
      });
    });
  }

  function enhancePreview() {
    if (!previewCard) return;
    previewCard.classList.add("is-enhanced");
    if (previewBtn) previewBtn.textContent = "Replay preview";
  }

  if (previewBtn) {
    previewBtn.addEventListener("click", function () {
      previewCard.classList.remove("is-enhanced");
      window.setTimeout(enhancePreview, 180);
    });
  }

  window.setTimeout(enhancePreview, 700);

  function readWaitlist() {
    try {
      var raw = localStorage.getItem(WAITLIST_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (err) {
      return [];
    }
  }

  function showFormMessage(el, text) {
    waitlistSuccess.hidden = true;
    waitlistError.hidden = true;
    if (!el) return;
    el.hidden = false;
    el.textContent = text;
  }

  if (waitlistForm) {
    waitlistForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(waitlistForm);
      var name = String(data.get("name") || "").trim();
      var email = String(data.get("email") || "").trim();
      var role = String(data.get("role") || "").trim();
      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      if (!name || !emailOk || !role) {
        showFormMessage(waitlistError, "Please enter your name, a valid email, and a role.");
        return;
      }

      var entries = readWaitlist();
      entries.push({
        name: name,
        email: email,
        role: role,
        savedAt: new Date().toISOString()
      });

      try {
        localStorage.setItem(WAITLIST_KEY, JSON.stringify(entries));
      } catch (err) {
        showFormMessage(waitlistError, "This browser blocked localStorage, so the entry could not be saved.");
        return;
      }

      waitlistForm.reset();
      showFormMessage(
        waitlistSuccess,
        "You are on the list, " + name + ". This entry is saved locally in this browser only."
      );
    });
  }

  function openModal(id) {
    var modal = document.getElementById(id);
    if (!modal) return;
    modal.hidden = false;
    var closeBtn = modal.querySelector("[data-close-modal].btn");
    if (closeBtn) closeBtn.focus();
  }

  function closeModals() {
    document.querySelectorAll(".modal").forEach(function (modal) {
      modal.hidden = true;
    });
  }

  document.querySelectorAll("[data-modal]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      openModal(btn.getAttribute("data-modal"));
    });
  });

  document.querySelectorAll("[data-close-modal]").forEach(function (el) {
    el.addEventListener("click", closeModals);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeModals();
  });
})();
