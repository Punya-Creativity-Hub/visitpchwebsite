// script.js (UPDATED FINAL)

(() => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ===== Preloader =====
  window.addEventListener("load", () => {
    const preloader = document.getElementById("preloader");
    if (!preloader) return;
    preloader.classList.add("hide");
    setTimeout(() => preloader.remove(), 650);
  });

  // ===== Mobile menu =====
  const menuBtn = document.getElementById("menuBtn");
  const navLinks = document.getElementById("navLinks");

  const closeMenu = () => {
    navLinks?.classList.remove("open");
    menuBtn?.classList.remove("open");
    menuBtn?.setAttribute("aria-expanded", "false");
    document.body.classList.remove("no-scroll");
  };

  menuBtn?.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    menuBtn.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("no-scroll", open);
  });

  navLinks?.querySelectorAll("a").forEach(a => a.addEventListener("click", closeMenu));

  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) closeMenu();
  });

  // ===== Navbar compact + progress bar + to-top =====
  const navbar = document.querySelector(".navbar");
  const progressBar = document.getElementById("scrollProgressBar");
  const toTop = document.getElementById("toTop");

  const onScrollUI = () => {
    const y = window.scrollY || 0;

    if (navbar) navbar.classList.toggle("compact", y > 10);

    if (progressBar) {
      const doc = document.documentElement;
      const scrollable = Math.max(1, doc.scrollHeight - doc.clientHeight);
      const pct = Math.min(100, Math.max(0, (y / scrollable) * 100));
      progressBar.style.width = pct + "%";
    }

    if (toTop) toTop.classList.toggle("show", y > 650);
  };

  window.addEventListener("scroll", onScrollUI, { passive: true });
  onScrollUI();

  toTop?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
  });

  // ===== Cursor glow follow (desktop only) =====
  const cursorGlow = document.getElementById("cursorGlow");
  const enableGlow = cursorGlow && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (enableGlow && !prefersReducedMotion) {
    window.addEventListener("mousemove", (e) => {
      cursorGlow.style.left = e.clientX + "px";
      cursorGlow.style.top = e.clientY + "px";
      cursorGlow.style.opacity = "1";
    });
    window.addEventListener("mouseleave", () => {
      cursorGlow.style.opacity = "0";
    });
  }

  // ===== Scroll reveal =====
  const revealSections = document.querySelectorAll(".reveal");
  const revealItems = document.querySelectorAll(".reveal-item");

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;

      entry.target.classList.add("active");

      const inner = entry.target.querySelectorAll(".reveal-item");
      inner.forEach((el, i) => {
        if (prefersReducedMotion) el.classList.add("active");
        else setTimeout(() => el.classList.add("active"), 70 * i);
      });

      io.unobserve(entry.target);
    });
  }, { threshold: 0.15 });

  revealSections.forEach(s => io.observe(s));

  const ioItems = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("active");
      ioItems.unobserve(entry.target);
    });
  }, { threshold: 0.2 });

  revealItems.forEach(i => ioItems.observe(i));

  // ===== Hero parallax =====
  const hero = document.querySelector(".hero");
  const parallaxEls = document.querySelectorAll(".hero .parallax");

  let ticking = false;
  const onParallax = () => {
    if (prefersReducedMotion || !hero || parallaxEls.length === 0) return;
    if (ticking) return;
    ticking = true;

    requestAnimationFrame(() => {
      const scrolled = window.scrollY;
      const heroTop = hero.offsetTop;
      const heroHeight = hero.offsetHeight;

      if (scrolled <= heroTop + heroHeight) {
        parallaxEls.forEach((el) => {
          const speed = parseFloat(el.dataset.speed || "0.25");
          el.style.transform = `translateY(${(scrolled - heroTop) * speed}px)`;
        });
      }
      ticking = false;
    });
  };

  window.addEventListener("scroll", onParallax, { passive: true });
  onParallax();

  // ===== Active nav highlight =====
  const navAnchors = document.querySelectorAll(".nav-link");
  const sections = Array.from(document.querySelectorAll("section[id]"));

  const setActiveLink = () => {
    const y = window.scrollY + 120;
    let currentId = "home";

    for (const sec of sections) {
      if (y >= sec.offsetTop) currentId = sec.id;
    }

    navAnchors.forEach(a => {
      const href = a.getAttribute("href") || "";
      a.classList.toggle("active", href === `#${currentId}`);
    });
  };

  window.addEventListener("scroll", setActiveLink, { passive: true });
  setActiveLink();

  // ===== Magnetic buttons =====
  const magnetic = document.querySelectorAll("[data-magnetic]");
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (canHover && !prefersReducedMotion) {
    magnetic.forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        btn.style.transform = `translate(${x * 0.12}px, ${y * 0.12}px)`;
      });
      btn.addEventListener("pointerleave", () => {
        btn.style.transform = "";
      });
    });
  }

  // ===== Gallery slider (no arrows; tap-zones + dots + swipe + autoplay) =====
  const slider = document.getElementById("slider");
  const slidesEl = document.getElementById("slides");
  const slideEls = slidesEl ? slidesEl.querySelectorAll(".slide") : [];
  const dotsEl = document.getElementById("dots");
  const tapPrev = document.getElementById("tapPrev");
  const tapNext = document.getElementById("tapNext");

  if (slider && slidesEl && slideEls.length > 0 && dotsEl) {
    let idx = 0;
    const total = slideEls.length;

    // dots
    const dots = [];
    for (let i = 0; i < total; i++) {
      const d = document.createElement("button");
      d.className = "dot" + (i === 0 ? " active" : "");
      d.type = "button";
      d.setAttribute("aria-label", `Go to slide ${i + 1}`);
      d.addEventListener("click", () => goTo(i, true));
      dotsEl.appendChild(d);
      dots.push(d);
    }

    const update = () => {
      slidesEl.style.transform = `translateX(-${idx * 100}%)`;
      dots.forEach((d, i) => d.classList.toggle("active", i === idx));
    };

    const next = (user = false) => {
      idx = (idx + 1) % total;
      update();
      if (user) restartAuto();
    };

    const prev = (user = false) => {
      idx = (idx - 1 + total) % total;
      update();
      if (user) restartAuto();
    };

    const goTo = (i, user = false) => {
      idx = Math.max(0, Math.min(total - 1, i));
      update();
      if (user) restartAuto();
    };

    tapNext?.addEventListener("click", () => next(true));
    tapPrev?.addEventListener("click", () => prev(true));

    // autoplay pause on hover/focus
    let timer = null;
    const startAuto = () => {
      if (prefersReducedMotion) return;
      stopAuto();
      timer = window.setInterval(() => next(false), 5000);
    };
    const stopAuto = () => {
      if (timer) window.clearInterval(timer);
      timer = null;
    };
    const restartAuto = () => { stopAuto(); startAuto(); };

    slider.addEventListener("mouseenter", stopAuto);
    slider.addEventListener("mouseleave", startAuto);
    slider.addEventListener("focusin", stopAuto);
    slider.addEventListener("focusout", startAuto);

    // swipe support
    let startX = 0;
    let tracking = false;

    slider.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") return;
      startX = e.clientX;
      tracking = true;
    });

    slider.addEventListener("pointerup", (e) => {
      if (!tracking) return;
      tracking = false;
      const dx = e.clientX - startX;
      if (Math.abs(dx) < 40) return;
      dx < 0 ? next(true) : prev(true);
    });

    slider.addEventListener("pointercancel", () => { tracking = false; });

    startAuto();
    update();
  }
})();
// ================= CONTACT FORM -> GOOGLE APPS SCRIPT =================
(() => {
  const form = document.getElementById("contactForm");
  if (!form) return;

  const toast = document.getElementById("formToast");
  const sendBtn = document.getElementById("sendBtn");

  const GOOGLE_SCRIPT_URL =
    "https://script.google.com/macros/s/AKfycbzmJGuH10fnorj22mBXj9Vv8j5zvimPekR5cLtexu3oMJHYovOknJjuMwogcz-SA8z5xg/exec";

  const show = (msg) => {
    if (!toast) return;
    toast.textContent = msg;
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Send as x-www-form-urlencoded (most reliable for Apps Script)
    const params = new URLSearchParams();
    params.append("name", form.name.value.trim());
    params.append("email", form.email.value.trim());
    params.append("subject", form.subject.value.trim());
    params.append("message", form.message.value.trim());
    params.append("hp", (form.hp?.value || "").trim());

    if (!params.get("name") || !params.get("email") || !params.get("subject") || !params.get("message")) {
      show("Please fill all fields.");
      return;
    }

    if (sendBtn) sendBtn.disabled = true;
    show("Sending...");

    try {
      const res = await fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        },
        body: params.toString(),
      });

      const text = await res.text();

      let data;
      try {
        data = JSON.parse(text);
      } catch {
        data = { ok: false, error: text };
      }

      if (!res.ok || !data.ok) throw new Error(data.error || "Request failed");

      show("✅ Message sent successfully!");
      form.reset();
    } catch (err) {
      console.log("Contact form error:", err);
      show("❌ Failed to send. Try again.");
    } finally {
      if (sendBtn) sendBtn.disabled = false;
    }
  });
})();