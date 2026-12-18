// ==========================================================
// Xpress Fuel: site behaviour
// ==========================================================

(function () {
  "use strict";

  // ---------- Mobile navigation ----------
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");

  function setNav(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("open", open);
  }

  toggle.addEventListener("click", function () {
    setNav(toggle.getAttribute("aria-expanded") !== "true");
  });

  // ---------- Mobile sub-menus ----------
  document.querySelectorAll(".sub-toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const sub = btn.nextElementSibling;
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      sub.classList.toggle("open", open);
    });
  });

  // ---------- Header: large logo on arrival, compact once scrolled ----------
  // The header is fixed. The page reserves its *expanded* height (--header-h) so that
  // shrinking the logo never shifts the content. The expanded height is measured for
  // real (with transitions off), with the mobile menu's open panel excluded.
  const header = document.querySelector(".site-header");

  function reserveHeaderSpace() {
    const wasCompact = header.classList.contains("is-compact");
    const menuOpen = nav.classList.contains("open");
    header.classList.add("measuring");
    header.classList.remove("is-compact");
    nav.classList.remove("open");
    const expanded = header.getBoundingClientRect().height;
    if (wasCompact) header.classList.add("is-compact");
    if (menuOpen) nav.classList.add("open");
    void header.offsetHeight; // apply the restored state before re-enabling transitions
    header.classList.remove("measuring");
    document.documentElement.style.setProperty("--header-h", Math.ceil(expanded) + "px");
  }

  let compact = false;
  function onScroll() {
    // hysteresis: shrink after 60px, grow back only near the very top
    const next = compact ? window.scrollY > 20 : window.scrollY > 60;
    if (next !== compact) {
      compact = next;
      header.classList.toggle("is-compact", compact);
    }
  }

  reserveHeaderSpace();
  onScroll();
  window.addEventListener("resize", reserveHeaderSpace);
  window.addEventListener("scroll", onScroll, { passive: true });

  // ---------- Service search ----------
  // The searchable list is built from the menu itself (so new menu items are found
  // automatically), plus extra keywords so people find things by everyday names,
  // e.g. "gas oil" → Red Diesel, "heating oil" → Kerosene, "EV charging" → Shell Electric.
  const KEYWORDS = {
    "/bulkfuels": "bulk fuel delivery deliveries tank top up diesel supply",
    "/bulkfuels/hvorenewablefuel": "hvo renewable biofuel green diesel sustainable low carbon net zero",
    "/hvo": "hvo renewable biofuel green diesel sustainable low carbon net zero", // local hvo.html
    "/bulkfuels/diesel": "white diesel derv road diesel ulsd",
    "/diesel": "white diesel derv road diesel ulsd", // local diesel.html
    "/bulkfuels/ultra35": "ultra 35 iho industrial heating oil",
    "/ultra35": "ultra 35 iho industrial heating oil furnace flame flame35 prima35 boiler", // local ultra35.html
    "/bulkfuels/gtl": "shell gtl gas to liquid cleaner diesel",
    "/gtl": "shell gtl gas to liquid cleaner diesel greener alternative fuel nox particulates drop in", // local gtl.html
    "/bulkfuels/kerosene": "kerosene heating oil burning oil 28 second boiler home heating",
    "/kerosene": "kerosene heating oil burning oil 28 second boiler home heating kero", // local kerosene.html
    "/bulkfuels/reddiesel": "red diesel gas oil 35 second agricultural farm off road rebated plant machinery",
    "/reddiesel": "red diesel gas oil 35 second agricultural farm tractor rebated marked en590 eligibility hmrc rdco", // local reddiesel.html
    "/bulkfuels/lubricants": "oils lubricants engine oil grease hydraulic oil gear oil coolant",
    "/adblue": "adblue ad blue def diesel exhaust fluid emissions",
    "/fuelcards": "fuel cards fleet card fuel card",
    "/esso": "esso fuel card",
    "/shellmultifleet": "shell fuel card multifleet",
    "/shell": "shell fuel card multifleet multi-fleet", // local shell.html
    "/copy-of-shell-international": "shell electric ev charging electric vehicle recharge",
    "/shellelectric": "shell electric ev charging electric vehicle recharge charge point rapid charger", // local shellelectric.html
    "/ukfuels": "uk fuels fuel card",
    "/xpressprimecard": "xpress prime card fuel card",
    "/prime": "xpress prime card fuel card uk fuels no site surcharges", // local prime.html
    "/keyfuels": "keyfuels fuel card bunker pricing hgv m6 toll", // local keyfuels.html
    "/texaco": "fastfuel texaco fuel card fixed weekly prices tesco loyalty points", // local texaco.html
    "/apply": "apply application sign up open an account",
    "/creditapplication": "credit application account", // local creditapplication.html
    "/fuelcardapplication": "fuel card application apply for a card", // local fuelcardapplication.html
    "/referafriend": "refer a friend referral reward", // local referafriend.html
    "/rdco": "rdco form red diesel kerosene gas oil declaration rebated", // local rdco.html
    "/contact": "contact us phone call email enquiry quote get a quote",
    "/about-8": "about us company who we are",
    "/copy-of-linkedin-ad-form": "careers jobs vacancies work for us",
    "/careers": "careers jobs vacancies work for us cv apply recruitment", // local careers.html
    "/xpresshub": "online portal login log in account xpress hub order online",
    "/sitelocator/locations": "locations site locator forecourt near me find a station map",
    "/xpressconnectfueltelemetry": "xpress connect telemetry tank monitoring fuel level sensor",
    "/onlineportal": "xpress connect online platform portal login log in account xpress hub invoices transactions reports", // local onlineportal.html (Xpress Connect)
    "/xpressconnect": "tank telemetry tank monitoring fuel level sensor radar alerts" // local xpressconnect.html (Tank Telemetry)
  };

  // nudges for the most common intent when several results match equally
  const BOOST = { "/bulkfuels/kerosene": 5, "/kerosene": 5, "/fuelcards": 5, "/bulkfuels": 2 };
  // labels for top-level menu items
  const SERVICES = ["/bulkfuels", "/adblue", "/fuelcards"];

  const searchToggle = document.querySelector(".search-toggle");
  const searchPanel = document.getElementById("site-search");
  const searchInput = document.getElementById("search-input");
  const searchResults = document.getElementById("search-results");
  const searchClose = searchPanel.querySelector(".search-close");

  const index = [];
  nav.querySelectorAll("a").forEach(function (a) {
    // local pages (e.g. bulkfuels.html) use the same keywords as their live-site addresses
    const path = new URL(a.href).pathname
      .replace(/\.html$/, "").replace(/\/index$/, "/").replace(/\/$/, "") || "/";
    const parentLi = a.closest(".sub") ? a.closest(".has-sub") : null;
    const category = parentLi ? parentLi.querySelector(":scope > a").textContent.trim()
      : (SERVICES.indexOf(path) >= 0 ? "Service" : "Page");
    if (index.some(function (item) { return item.href === a.href; })) return;
    index.push({
      title: a.textContent.trim(),
      href: a.href,
      category: category,
      boost: BOOST[path] || 0,
      haystack: (a.textContent + " " + (KEYWORDS[path] || "")).toLowerCase()
    });
  });

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // matches only at the start of a word, so "red" finds "Red Diesel" but not "Credit"
  function startsWord(text, term) {
    return new RegExp("(^|[^a-z0-9])" + term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(text);
  }

  function search(query) {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const words = q.split(/\s+/);
    return index
      .map(function (item) {
        const title = item.title.toLowerCase();
        let score = 0;
        if (title === q) score += 120;
        else if (title.startsWith(q)) score += 90;
        else if (startsWord(title, q)) score += 60;
        if (startsWord(item.haystack, q)) score += 40;
        // every word must appear somewhere for a partial match to count
        if (words.every(function (w) { return startsWord(item.haystack, w); })) score += 10 * words.length;
        else if (score < 60) score = 0;
        if (score > 0) score += item.boost;
        return { item: item, score: score };
      })
      .filter(function (r) { return r.score > 0; })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, 8)
      .map(function (r) { return r.item; });
  }

  let active = -1;
  function render() {
    const query = searchInput.value;
    const results = search(query);
    active = results.length ? 0 : -1;
    if (!query.trim()) {
      searchResults.innerHTML = "";
      return;
    }
    if (!results.length) {
      searchResults.innerHTML = '<li class="r-empty">No services match “' + escapeHtml(query.trim()) +
        '”. Call our team on <a href="tel:02038295889">02038 295 889</a> or ' +
        '<a href="https://www.xpressfuel.co.uk/contact">contact us</a>.</li>';
      return;
    }
    const re = new RegExp("(" + query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig");
    searchResults.innerHTML = results.map(function (item, i) {
      return '<li><a href="' + item.href + '"' + (i === 0 ? ' class="is-active"' : "") + '>' +
        '<span class="r-title">' + escapeHtml(item.title).replace(re, "<mark>$1</mark>") + "</span>" +
        '<span class="r-cat">' + escapeHtml(item.category) + "</span></a></li>";
    }).join("");
  }

  function setActive(i) {
    const links = searchResults.querySelectorAll("li:not(.r-empty) > a");
    if (!links.length) return;
    active = (i + links.length) % links.length;
    links.forEach(function (l, n) { l.classList.toggle("is-active", n === active); });
    links[active].scrollIntoView({ block: "nearest" });
  }

  function setSearch(open) {
    searchPanel.hidden = !open;
    searchToggle.setAttribute("aria-expanded", String(open));
    if (open) {
      setNav(false); // close the mobile menu if it's open
      searchInput.focus();
    } else {
      searchToggle.focus();
    }
  }

  searchToggle.addEventListener("click", function () {
    setSearch(searchPanel.hidden);
  });
  searchClose.addEventListener("click", function () { setSearch(false); });
  searchInput.addEventListener("input", render);

  searchPanel.querySelectorAll(".search-hint button").forEach(function (b) {
    b.addEventListener("click", function () {
      searchInput.value = b.textContent.trim();
      render();
      searchInput.focus();
    });
  });

  searchPanel.querySelector(".search-form").addEventListener("submit", function (e) {
    e.preventDefault();
    const links = searchResults.querySelectorAll("li:not(.r-empty) > a");
    if (links[Math.max(active, 0)]) window.location.href = links[Math.max(active, 0)].href;
  });

  searchInput.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !searchPanel.hidden) setSearch(false);
  });

  document.addEventListener("click", function (e) {
    if (!searchPanel.hidden && !searchPanel.contains(e.target) && !searchToggle.contains(e.target)) {
      searchPanel.hidden = true;
      searchToggle.setAttribute("aria-expanded", "false");
    }
  });

  // ---------- Benefit cards: same heading size as the product cards, titles on one line ----------
  // 1. Copy the product card heading size (it changes with screen width) onto the benefit titles.
  // 2. Make every benefit card the same width: just wide enough for the longest title.
  const productTitle = document.querySelector(".service-card h2 span");
  const root = document.documentElement;
  function syncBenefitCards() {
    if (!productTitle) return;
    root.style.setProperty("--svc-title-size", getComputedStyle(productTitle).fontSize);
    const originals = document.querySelectorAll(".marquee-track > .benefit:not([aria-hidden])");
    if (!originals.length) return;
    const card = originals[0];
    const cs = getComputedStyle(card);
    const icon = card.querySelector("svg").getBoundingClientRect().width;
    let longest = 0;
    originals.forEach(function (c) {
      longest = Math.max(longest, c.querySelector("h3 span").scrollWidth);
    });
    const width = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + icon +
      parseFloat(cs.columnGap) + longest + 4; // +4px breathing room
    root.style.setProperty("--benefit-w", Math.ceil(width) + "px");
  }
  syncBenefitCards();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncBenefitCards);
  window.addEventListener("resize", syncBenefitCards);

  // ---------- Benefits marquee ----------
  // Duplicate the cards once so the scrolling strip loops seamlessly. The copies are
  // hidden from screen readers so each benefit is only announced once.
  const track = document.querySelector(".marquee-track");
  if (track && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    Array.from(track.children).forEach(function (card) {
      const copy = card.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      track.appendChild(copy);
    });
  }

  // ---------- Hero slideshow (Bulk Fuels page) ----------
  // Next slide every 6 seconds. Waits while hovered or focused, and while the tab is hidden.
  // With reduced motion it doesn't change by itself; the arrows, dots and swipe still work.
  var sh = document.querySelector(".slide-hero");
  if (sh) {
    var shSlides = sh.querySelectorAll(".sh-slide");
    var shDots = sh.querySelectorAll(".sh-dots button");
    var shIndex = 0, shTimer = null, shHeld = false;
    var shAuto = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var shShow = function (n) {
      shIndex = (n + shSlides.length) % shSlides.length;
      Array.prototype.forEach.call(shSlides, function (s, i) {
        var on = i === shIndex;
        s.classList.toggle("is-active", on);
        s.setAttribute("aria-hidden", on ? "false" : "true");
        // keep links in hidden slides out of the tab order
        Array.prototype.forEach.call(s.querySelectorAll("a"), function (a) { a.tabIndex = on ? 0 : -1; });
      });
      Array.prototype.forEach.call(shDots, function (d, i) {
        d.classList.toggle("is-active", i === shIndex);
        if (i === shIndex) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current");
      });
      shStart();
    };
    // the tab's progress bar runs in step with the 6-second timer: restarted on every
    // change, and shown full (not running) while the slideshow is held
    var shStop = function () {
      clearTimeout(shTimer);
      Array.prototype.forEach.call(shDots, function (d) { d.classList.remove("is-running"); });
    };
    var shStart = function () {
      shStop();
      if (shAuto && !shHeld && !document.hidden) {
        var bar = shDots[shIndex];
        if (bar) { void bar.offsetWidth; bar.classList.add("is-running"); }
        shTimer = setTimeout(function () { shShow(shIndex + 1); }, 6000);
      }
    };

    sh.querySelector(".sh-prev").addEventListener("click", function () { shShow(shIndex - 1); });
    sh.querySelector(".sh-next").addEventListener("click", function () { shShow(shIndex + 1); });
    Array.prototype.forEach.call(shDots, function (d, i) { d.addEventListener("click", function () { shShow(i); }); });
    sh.addEventListener("mouseenter", function () { shHeld = true; shStop(); });
    sh.addEventListener("mouseleave", function () { shHeld = false; shStart(); });
    sh.addEventListener("focusin", function () { shHeld = true; shStop(); });
    sh.addEventListener("focusout", function (e) { if (!sh.contains(e.relatedTarget)) { shHeld = false; shStart(); } });
    document.addEventListener("visibilitychange", shStart);

    // swipe on touch screens
    var shX = null;
    sh.addEventListener("touchstart", function (e) { shX = e.touches[0].clientX; }, { passive: true });
    sh.addEventListener("touchend", function (e) {
      if (shX === null) return;
      var dx = e.changedTouches[0].clientX - shX;
      if (Math.abs(dx) > 40) shShow(shIndex + (dx < 0 ? 1 : -1));
      shX = null;
    });

    shShow(0);
  }

  // ---------- Product tiles entrance (Bulk Fuels page) ----------
  // Hides the tiles (pt-anim) only when the animation can play, then plays it (pt-in) once
  // when the band scrolls into view. The CSS in pages.css does the animation.
  var ptBand = document.querySelector(".products-band");
  if (ptBand && "IntersectionObserver" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    ptBand.classList.add("pt-anim");
    var ptObserver = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        ptBand.classList.add("pt-in");
        ptObserver.disconnect();
      }
    }, { threshold: 0.25 });
    ptObserver.observe(ptBand);
  }

  // ---------- Benefit cards motion (Esso page) ----------
  // Hides the cards (eb-anim) only when the animation can play, then starts it (eb-in)
  // when the cards scroll into view. The CSS in pages.css does the animation.
  var ebSection = document.querySelector(".ec-benefits");
  if (ebSection && ebSection.querySelector(".ec-benefit-grid") && "IntersectionObserver" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    ebSection.classList.add("eb-anim");
    var ebObserver = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        ebSection.classList.add("eb-in");
        ebObserver.disconnect();
      }
    }, { threshold: 0.2 });
    ebObserver.observe(ebSection.querySelector(".ec-benefit-grid"));
  }

  // ---------- Esso / Shell / BP logos pop out (Esso page) ----------
  // Hides the logos (nl-anim) only when the animation can play, then pops them in (nl-in)
  // when the network section scrolls into view. The CSS in pages.css does the animation.
  var nlSection = document.querySelector(".ec-network");
  if (nlSection && nlSection.querySelector(".ec-logos") && "IntersectionObserver" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    nlSection.classList.add("nl-anim");
    var nlObserver = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        nlSection.classList.add("nl-in");
        nlObserver.disconnect();
      }
    }, { threshold: 0.35 });
    nlObserver.observe(nlSection.querySelector(".ec-logos"));
  }

  // ---------- Reveal on scroll (Fuel Cards page grids) ----------
  // Any element with data-reveal: its children are hidden (rv-anim) only when the
  // animation can play, then rise in one after another (rv-in) when it scrolls into view.
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    Array.prototype.forEach.call(document.querySelectorAll("[data-reveal]"), function (grid) {
      grid.classList.add("rv-anim");
      var rvObserver = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          grid.classList.add("rv-in");
          rvObserver.disconnect();
        }
      }, { threshold: 0.15 });
      rvObserver.observe(grid);
    });
  }

  // ---------- Fuel card pages: "Up and running in three steps" ----------
  // The rail joining the steps fills (--p from 0 to 1) as the list scrolls up the screen, and
  // each step lights up (is-on) once the fill reaches it. Reduced motion shows it full and lit.
  Array.prototype.forEach.call(document.querySelectorAll(".fcx-steps"), function (list) {
    var steps = list.children;
    var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var queued = false;
    var update = function () {
      queued = false;
      var p = 1;
      if (!still) {
        var r = list.getBoundingClientRect(), vh = window.innerHeight;
        p = (vh * 0.82 - r.top) / (r.height * 0.6 + vh * 0.3);
        p = Math.max(0, Math.min(1, p));
      }
      list.style.setProperty("--p", p.toFixed(3));
      for (var i = 0; i < steps.length; i++) {
        var at = steps.length > 1 ? i / (steps.length - 1) : 0;
        steps[i].classList.toggle("is-on", p > 0 && p >= at - 0.02);
      }
    };
    var queue = function () { if (!queued) { queued = true; window.requestAnimationFrame(update); } };
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    update();
  });

  // ---------- White Diesel: "Any quantity" scroll story ----------
  // While the tall .dzf section scrolls past, its contents stick under the header and the scroll
  // position (--p, 0 to 1) picks one of four stages: that picture fills with fuel, the readout
  // counts to its litres and its size lights up in the list. Clicking a size scrolls to its stage.
  // At 900px and below the CSS shows a plain list instead, so this only runs on wider screens.
  var dzf = document.querySelector(".dzf");
  if (dzf) {
    var dzfArts = dzf.querySelectorAll(".dzf-art");
    var dzfSteps = dzf.querySelectorAll(".dzf-step");
    var dzfNum = dzf.querySelector(".dzf-num");
    var dzfWide = window.matchMedia("(min-width: 901px)");
    var dzfStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var dzfStage = -1, dzfShown = 20, dzfAnim = 0, dzfQueued = false;
    var dzfFmt = function (n) { return Math.round(n).toLocaleString("en-GB"); };
    var dzfCount = function (to) {
      window.cancelAnimationFrame(dzfAnim);
      var from = dzfShown, t0 = null, dur = dzfStill ? 0 : 900;
      var tick = function (ts) {
        if (t0 === null) t0 = ts;
        var k = dur ? Math.min(1, (ts - t0) / dur) : 1;
        dzfShown = from + (to - from) * (1 - Math.pow(1 - k, 3));
        dzfNum.textContent = dzfFmt(dzfShown);
        if (k < 1) dzfAnim = window.requestAnimationFrame(tick);
      };
      dzfAnim = window.requestAnimationFrame(tick);
    };
    var dzfSet = function (i) {
      if (i === dzfStage) return;
      dzfStage = i;
      for (var k = 0; k < dzfArts.length; k++) {
        dzfArts[k].classList.toggle("is-on", k === i);
        dzfArts[k].classList.toggle("is-past", k < i);
        dzfSteps[k].classList.toggle("is-on", k === i);
      }
      dzfCount(parseInt(dzfSteps[i].getAttribute("data-litres"), 10) || 0);
    };
    var dzfUpdate = function () {
      dzfQueued = false;
      if (!dzfWide.matches) return;
      var header = document.querySelector(".site-header");
      var top = header ? Math.round(header.getBoundingClientRect().bottom) : 108;
      dzf.style.setProperty("--dzf-top", Math.max(0, top) + "px");
      var r = dzf.getBoundingClientRect();
      var run = dzf.offsetHeight - (window.innerHeight - top);
      var p = run > 0 ? Math.max(0, Math.min(1, (top - r.top) / run)) : 0;
      dzf.style.setProperty("--p", p.toFixed(3));
      dzfSet(Math.min(dzfArts.length - 1, Math.floor(p * dzfArts.length * 0.999)));
    };
    var dzfQueue = function () { if (!dzfQueued) { dzfQueued = true; window.requestAnimationFrame(dzfUpdate); } };
    Array.prototype.forEach.call(dzfSteps, function (step, i) {
      step.querySelector(".dzf-btn").addEventListener("click", function () {
        if (!dzfWide.matches) return;
        var header = document.querySelector(".site-header");
        var top = header ? header.getBoundingClientRect().bottom : 108;
        var run = dzf.offsetHeight - (window.innerHeight - top);
        var y = dzf.getBoundingClientRect().top + window.pageYOffset - top + run * (i + 0.5) / dzfArts.length;
        window.scrollTo({ top: y, behavior: dzfStill ? "auto" : "smooth" });
      });
    });
    // the fill and the pump nozzle only start once the picture is on screen
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        dzf.classList.toggle("is-live", entries[0].isIntersecting);
      }, { threshold: 0.4 }).observe(dzf.querySelector(".dzf-stage"));
    } else {
      dzf.classList.add("is-live");
    }
    window.addEventListener("scroll", dzfQueue, { passive: true });
    window.addEventListener("resize", dzfQueue);
    dzfUpdate();
  }

  // ---------- Odometer figures ----------
  // Each [data-odo] number becomes columns of digits (0 to 9) that roll up to its value, the
  // last digits turning furthest, once it is well into view. Screen readers read the dt's label.
  Array.prototype.forEach.call(document.querySelectorAll("[data-odo]"), function (el) {
    var text = parseInt(el.getAttribute("data-odo"), 10).toLocaleString("en-GB");
    var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !("IntersectionObserver" in window)) return;
    el.textContent = "";
    el.classList.add("odo");
    el.setAttribute("aria-hidden", "true");
    var cols = [], n = 0;
    text.split("").forEach(function (ch) {
      if (!/\d/.test(ch)) { var s = document.createElement("span"); s.className = "odo-sep"; s.textContent = ch; el.appendChild(s); return; }
      var d = document.createElement("span"); d.className = "odo-d";
      var col = document.createElement("span"); col.className = "odo-col";
      // two full turns then the digit, so even a 0 rolls
      for (var k = 0; k < 30; k++) { var c = document.createElement("span"); c.textContent = String(k % 10); col.appendChild(c); }
      col.style.setProperty("--dl", (n * 0.08) + "s");
      col.setAttribute("data-to", String(20 + parseInt(ch, 10)));
      n++;
      d.appendChild(col); el.appendChild(d); cols.push(col);
    });
    var obs = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      obs.disconnect();
      window.setTimeout(function () {
        cols.forEach(function (col) { col.style.transform = "translateY(" + (-parseInt(col.getAttribute("data-to"), 10)) + "em)"; });
      }, 150);
    }, { threshold: 0.6 });
    obs.observe(el);
  });

  // ---------- Conveyor belt (AdBlue pumps) ----------
  // The pump cards glide slowly to the right in an endless loop. Copies of the set are
  // added (hidden from screen readers) until the belt is wider than the screen, and the
  // track moves exactly one set's width per loop. Reduced motion keeps a still grid.
  var beltTrack = document.querySelector(".ad-belt-track");
  if (beltTrack && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var beltSet = Array.prototype.slice.call(beltTrack.children);
    var beltFill = function () {
      Array.prototype.forEach.call(beltTrack.querySelectorAll("[data-belt-copy]"), function (c) { c.remove(); });
      beltTrack.parentNode.classList.add("is-moving"); // one row before measuring
      var first = beltSet[0], last = beltSet[beltSet.length - 1];
      var gap = parseFloat(getComputedStyle(beltTrack).columnGap) || 0;
      var setW = last.offsetLeft + last.offsetWidth + gap - first.offsetLeft;
      if (!setW) return;
      var copies = Math.ceil(window.innerWidth / setW) + 1;
      for (var n = 1; n < copies; n++) {
        beltSet.forEach(function (card) {
          var c = card.cloneNode(true);
          c.setAttribute("data-belt-copy", "");
          c.setAttribute("aria-hidden", "true");
          c.setAttribute("inert", "");
          beltTrack.appendChild(c);
        });
      }
      beltTrack.style.setProperty("--belt-w", setW + "px");
      beltTrack.style.setProperty("--belt-time", Math.round(setW / 32) + "s");
      beltTrack.parentNode.classList.add("is-moving");
    };
    beltFill();
    var beltW = window.innerWidth, beltTimer;
    window.addEventListener("resize", function () {
      if (window.innerWidth === beltW) return;
      beltW = window.innerWidth;
      clearTimeout(beltTimer);
      beltTimer = setTimeout(beltFill, 200);
    });
  }
  // ---------- Why Xpress logo intro (Fuel Cards page) ----------
  // Hides the four cards and readies the logo (wi-anim) only when motion is allowed,
  // then plays the logo pulse and zoom followed by the cards (wi-play) once in view.
  var wiSection = document.querySelector(".fc-why");
  if (wiSection && wiSection.querySelector(".fc-why-intro") && "IntersectionObserver" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    wiSection.classList.add("wi-anim");
    var wiObserver = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        wiSection.classList.add("wi-play");
        wiObserver.disconnect();
      }
    }, { rootMargin: "0px 0px -35% 0px" }); // once the top of the cards is a third of the way up the screen (works however tall the stacked cards are)
    wiObserver.observe(wiSection.querySelector(".fc-why-stage"));
  }

  // ---------- Card description panel (fuel card pages) ----------
  // [data-desc] rises in once it is well into view; its brand logos follow one by one (CSS),
  // and its figures count up through the data-count code further down.
  Array.prototype.forEach.call(document.querySelectorAll("[data-desc]"), function (panel) {
    if (!("IntersectionObserver" in window) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    panel.classList.add("desc-anim");
    var descObserver = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        descObserver.disconnect();
        panel.classList.add("desc-play");
      }
    }, { rootMargin: "0px 0px -25% 0px" });
    descObserver.observe(panel);
  });
  // ---------- Flip panels (fuel card pages: Features) ----------
  // Each [data-flip] panel shows the Xpress logo first (flip-anim), then, once it is well into
  // view and has held for a moment, turns over to the features (flip-play). Once only.
  Array.prototype.forEach.call(document.querySelectorAll("[data-flip]"), function (card) {
    if (!("IntersectionObserver" in window) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    card.classList.add("flip-anim");
    var flipObserver = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        flipObserver.disconnect();
        // panels side by side turn one after the other, left first
        var idx = Array.prototype.indexOf.call(card.parentNode.querySelectorAll("[data-flip]"), card);
        setTimeout(function () { card.classList.add("flip-play"); }, 650 + idx * 320);
      }
    }, { rootMargin: "0px 0px -25% 0px" });
    flipObserver.observe(card);
  });
  // ---------- Logo reveal (Kerosene "who uses it" tiles) ----------
  // A section with data-logo-reveal: a large Xpress logo appears, rushes towards the screen
  // and fades, then the tiles rise in behind it. The tiles are only hidden (lr-anim) when
  // motion is allowed; lr-play starts it once the tiles are well into view.
  Array.prototype.forEach.call(document.querySelectorAll("[data-logo-reveal]"), function (sec) {
    var stage = sec.querySelector(".lr-stage");
    if (!stage || !("IntersectionObserver" in window) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    sec.classList.add("lr-anim");
    var lrObserver = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        sec.classList.add("lr-play");
        lrObserver.disconnect();
      }
    }, { rootMargin: "0px 0px -30% 0px" });
    lrObserver.observe(stage);
  });
  // ---------- Count-up figures (Fuel Cards and About heroes, homepage figures band) ----------
  // Numbers with data-count start at 0 and count up to their value once, easing out, when
  // they come into view (straight away for a hero). The real number is in the HTML, so
  // without JS (or with reduced motion) it just shows.
  var counters = document.querySelectorAll("[data-count]");
  if (counters.length && "IntersectionObserver" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var runCounter = function (el, delay) {
      var target = parseInt(el.getAttribute("data-count"), 10) || 0;
      var fmt = function (n) { return n.toLocaleString("en-GB"); };
      var start = null, duration = 1600;
      var step = function (ts) {
        if (start === null) start = ts;
        var p = Math.min(1, (ts - start) / duration);
        el.textContent = fmt(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) window.requestAnimationFrame(step);
      };
      window.setTimeout(function () { window.requestAnimationFrame(step); }, delay);
    };
    var countObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        countObserver.unobserve(entry.target);
        var i = Array.prototype.indexOf.call(counters, entry.target);
        // figures already on screen at load wait for the hero to fade in; later ones go sooner
        var delay = (performance.now() < 1500 ? 700 : 200) + (i % 4) * 120;
        runCounter(entry.target, delay);
      });
    }, { threshold: 0.6 });
    Array.prototype.forEach.call(counters, function (el) {
      el.textContent = "0";
      countObserver.observe(el);
    });
  }

  // ---------- Fuel card tiles: tilt towards the mouse (Fuel Cards page) ----------
  // Sets --rx / --ry (-0.5 to 0.5) on the tile from the pointer position over its card
  // panel; the CSS turns them into a gentle 3D tilt while hovered.
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    Array.prototype.forEach.call(document.querySelectorAll(".fc-card"), function (card) {
      var media = card.querySelector(".fc-card-media");
      if (!media) return;
      card.addEventListener("pointermove", function (e) {
        var r = media.getBoundingClientRect();
        var x = Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5));
        var y = Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5));
        card.style.setProperty("--rx", x.toFixed(3));
        card.style.setProperty("--ry", y.toFixed(3));
      });
      card.addEventListener("pointerleave", function () {
        card.style.removeProperty("--rx");
        card.style.removeProperty("--ry");
      });
    });
  }

  // ---------- Fuel Cards hero: the fanned cards shuffle ----------
  // The three cards around the figures panel move round one place every 3.6 seconds
  // (data-pos 1 > 2 > 3 > 1; the positions are in pages.css). Only while the hero is on
  // screen, and not with reduced motion. Nothing follows the mouse.
  var fchFan = document.querySelector(".fch-fan");
  if (fchFan && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var fchCards = fchFan.querySelectorAll(".fch-fan-card");
    var fchOnScreen = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) { fchOnScreen = entries[0].isIntersecting; }).observe(fchFan);
    }
    window.setTimeout(function () {
      window.setInterval(function () {
        if (!fchOnScreen || document.hidden) return;
        Array.prototype.forEach.call(fchCards, function (card) {
          var pos = parseInt(card.getAttribute("data-pos"), 10);
          card.setAttribute("data-pos", String(pos % fchCards.length + 1));
        });
      }, 3600);
    }, 2400);
  }

  // ---------- "It's in the name" logo stage (Bulk Fuels page) ----------
  // Hides the logo and slogan (itn-anim) only when the animation can play, then plays
  // the leap and the words (itn-in) once the stage is well into view.
  var itnStage = document.querySelector(".itn-stage");
  if (itnStage && "IntersectionObserver" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    itnStage.classList.add("itn-anim");
    var itnObserver = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        itnStage.classList.add("itn-in");
        itnObserver.disconnect();
      }
    }, { threshold: 0.45 });
    itnObserver.observe(itnStage);
  }

  // ---------- Homepage logo intro: click or press a key to skip ----------
  // .intro-open marks the moment the halves start to part (1.6s), so a page can hold its
  // own entrance animations until then (the Contact page does).
  var intro = document.querySelector(".intro");
  if (intro && document.documentElement.classList.contains("intro-on")) {
    var openTimer = setTimeout(function () { document.documentElement.classList.add("intro-open"); }, 1600);
    var skipIntro = function () {
      clearTimeout(openTimer);
      document.documentElement.classList.add("intro-skip", "intro-open");
      document.removeEventListener("keydown", skipIntro);
    };
    intro.addEventListener("click", skipIntro);
    document.addEventListener("keydown", skipIntro);
    setTimeout(function () { document.removeEventListener("keydown", skipIntro); }, 2600);
  }

  // ---------- Carbon offsetting: butterfly to logo (Bulk Fuels page) ----------
  // Plays once (cf-in) when the photo is well into view. With reduced motion the
  // butterfly simply stays on the lavender.
  var cfScene = document.querySelector(".cf-scene");
  if (cfScene && "IntersectionObserver" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    cfScene.classList.add("cf-anim");
    var cfObserver = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        cfScene.classList.add("cf-in");
        cfObserver.disconnect();
      }
    }, { threshold: 0.6 });
    cfObserver.observe(cfScene);
  }

  // ---------- White Diesel hero: the Xpress logo bounces into the product card ----------
  // The logo pops up at the bottom left of the hero, bounces twice across the page and
  // makes a last leap into the card's icon, which squashes, sends out a ring and flashes
  // the card. The path is worked out from where the card actually is on screen. Wide
  // screens only (the card is beside the text there), and never with reduced motion.
  var dzHero = document.querySelector(".dzh");
  var dzLogo = dzHero && dzHero.querySelector(".dzh-logo");
  var dzCard = dzHero && dzHero.querySelector(".dzc");
  var dzIcon = dzCard && dzCard.querySelector(".dzc-icon");
  if (dzLogo && dzIcon && dzLogo.animate && window.innerWidth > 1000 &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.setTimeout(function () {
      var h = dzHero.getBoundingClientRect();
      var ic = dzIcon.getBoundingClientRect();
      var S = 110;                                    // logo size at the start
      var x0 = Math.max(24, h.width * 0.04);          // bottom left of the hero
      var y0 = h.height - S - 36;
      // if the buttons reach down into that corner, start just to the right of them instead
      var acts = dzHero.querySelector(".hero-actions");
      if (acts) {
        var a = acts.getBoundingClientRect();
        if (a.bottom - h.top > y0 - 10) x0 = a.right - h.left + 28;
      }
      var x1 = ic.left - h.left + ic.width / 2 - S / 2;
      var y1 = ic.top - h.top + ic.height / 2 - S / 2;
      var s1 = ic.width / S;                          // shrinks to the icon's size
      var dx = x1 - x0;
      var p = function (x, y, sx, sy, r) {
        return "translate(" + x + "px," + y + "px) rotate(" + (r || 0) + "deg) scale(" + sx + "," + (sy === undefined ? sx : sy) + ")";
      };
      dzLogo.classList.add("is-on");
      var fly = dzLogo.animate([
        { transform: p(x0, y0, 0), offset: 0, easing: "cubic-bezier(0.3, 1.6, 0.5, 1)" },
        { transform: p(x0, y0, 1), offset: 0.12 },
        { transform: p(x0, y0, 1.15, 0.85), offset: 0.16, easing: "cubic-bezier(0.2, 0.6, 0.4, 1)" },
        { transform: p(x0 + dx * 0.2, y0 - 240, 1, 1, -8), offset: 0.3, easing: "cubic-bezier(0.6, 0, 0.8, 0.4)" },
        { transform: p(x0 + dx * 0.4, y0, 1.18, 0.82), offset: 0.44, easing: "cubic-bezier(0.2, 0.6, 0.4, 1)" },
        { transform: p(x0 + dx * 0.56, y0 - 170, 1, 1, 8), offset: 0.56, easing: "cubic-bezier(0.6, 0, 0.8, 0.4)" },
        { transform: p(x0 + dx * 0.7, y0, 1.14, 0.86), offset: 0.68, easing: "cubic-bezier(0.2, 0.6, 0.4, 1)" },
        { transform: p(x0 + dx * 0.88, Math.min(y0, y1) - 130, 0.85, 0.85, -14), offset: 0.85, easing: "cubic-bezier(0.6, 0, 0.8, 0.4)" },
        { transform: p(x1, y1, s1), offset: 1 }
      ], { duration: 2800, fill: "forwards" });
      fly.onfinish = function () {
        dzCard.classList.add("dzc-caught");
        dzLogo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" })
          .onfinish = function () { dzLogo.classList.remove("is-on"); };
      };
    }, 1400);
  }

  // ---------- Xpress logo stage (AdBlue page) ----------
  // The logo turns slowly on its own (CSS); pressing it spins it and bursts
  // brand-coloured sparks out from its centre. Nothing follows the mouse.
  var axl = document.querySelector(".axl-stage");
  if (axl) {
    var axlLogo = axl.querySelector(".axl-logo");
    var axlCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    axlLogo.addEventListener("click", function () {
      if (axlCalm) return;
      axlLogo.classList.remove("is-pop");
      void axlLogo.offsetWidth;            // restart the spin if pressed again
      axlLogo.classList.add("is-pop");
      var r = axl.getBoundingClientRect(), lr = axlLogo.getBoundingClientRect();
      var cx = lr.left - r.left + lr.width / 2, cy = lr.top - r.top + lr.height / 2;
      var colours = ["#bd08cb", "#9e3ffd", "#791fc8", "#f0b8ff", "#e08cff"];
      for (var i = 0; i < 18; i++) {
        var s = document.createElement("span");
        var ang = (i / 18) * Math.PI * 2 + Math.random() * 0.4;
        var dist = 110 + Math.random() * 120;
        s.className = "axl-spark";
        s.style.left = cx + "px";
        s.style.top = cy + "px";
        s.style.setProperty("--dx", Math.cos(ang) * dist + "px");
        s.style.setProperty("--dy", Math.sin(ang) * dist + "px");
        s.style.setProperty("--sz", (6 + Math.random() * 8) + "px");
        s.style.setProperty("--c", colours[i % colours.length]);
        axl.appendChild(s);
        window.setTimeout(function (el) { el.remove(); }, 950, s);
      }
    });
  }

  // ---------- Locations page: map pins, labels and office cards highlight each other ----------
  var locEls = document.querySelectorAll(".page-locations [data-office]");
  if (locEls.length) {
    var setOffice = function (id) {
      Array.prototype.forEach.call(locEls, function (el) {
        el.classList.toggle("is-active", !!id && el.getAttribute("data-office") === id);
      });
    };
    Array.prototype.forEach.call(locEls, function (el) {
      var id = el.getAttribute("data-office");
      el.addEventListener("mouseenter", function () { setOffice(id); });
      el.addEventListener("mouseleave", function () { setOffice(null); });
      el.addEventListener("focusin", function () { setOffice(id); });
      el.addEventListener("focusout", function () { setOffice(null); });
    });
  }

  // ---------- Locations hero: keep the light layer exactly over the photo ----------
  // The photo fills its box like CSS object-fit: cover (at its CSS object-position), so
  // its visible part changes with the screen; the glows are placed in the photo's own
  // percentages, so the layer is sized and positioned to match the drawn photo.
  var lcMedia = document.querySelector(".lc-hero-media");
  var lcLights = lcMedia && lcMedia.querySelector(".lc-lights");
  if (lcLights) {
    var lcHeroImg = lcMedia.querySelector(".lc-hero-img");
    var lcFit = function () {
      var W = lcMedia.clientWidth, H = lcMedia.clientHeight, R = 1972 / 724;
      var w = W, h = H, x = 0, y = 0;
      var px = parseFloat(window.getComputedStyle(lcHeroImg).objectPosition) / 100;
      if (isNaN(px)) px = 0.75;
      if (W / H > R) { h = W / R; y = (H - h) * 0.5; } else { w = H * R; x = (W - w) * px; }
      lcLights.style.setProperty("--lw", w + "px");
      lcLights.style.setProperty("--lh", h + "px");
      lcLights.style.setProperty("--lx", x + "px");
      lcLights.style.setProperty("--ly", y + "px");
    };
    lcFit();
    window.addEventListener("resize", lcFit);
  }

  // ---------- Locations page: typing in the hero's search box ----------
  // The search box in the photo shows "Our Locations...", then types each office name in
  // turn as if someone were searching, lighting up that office's row in the list and its
  // pin on the map, then deletes it and moves on. Runs only while the hero is on screen;
  // with reduced motion it just shows "Our Locations...".
  var lcSearch = document.querySelector(".lc-search");
  if (lcSearch && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var lcText = lcSearch.querySelector(".lc-search-text");
    var lcPlaceholder = lcText.textContent;
    var lcLayer = lcSearch.parentNode;
    var lcCities = ["Halifax", "Ipswich", "Sheffield", "Kelvedon"];
    var lcStep = 0, lcOnScreen = true, lcHeld = null;
    var lcLight = function (city) {
      lcLayer.querySelectorAll("[data-city]").forEach(function (el) {
        el.classList.toggle("is-on", el.getAttribute("data-city") === city);
      });
    };
    // waits, then carries on; if the hero is off screen by then, the step is held until it's back
    var lcWait = function (ms, fn) {
      window.setTimeout(function () { if (lcOnScreen) fn(); else lcHeld = fn; }, ms);
    };
    var lcType = function (word, i, done) {
      lcText.textContent = word.slice(0, i);
      if (i < word.length) lcWait(85 + Math.random() * 90, function () { lcType(word, i + 1, done); });
      else done();
    };
    var lcErase = function (done) {
      var t = lcText.textContent;
      if (t.length) { lcText.textContent = t.slice(0, -1); lcWait(38, function () { lcErase(done); }); }
      else done();
    };
    var lcNext = function () {
      if (lcStep === lcCities.length) {
        // back to the placeholder for a moment, then round again
        lcStep = 0;
        lcLight(null);
        lcSearch.classList.add("is-placeholder");
        lcSearch.classList.remove("is-typing");
        lcText.textContent = lcPlaceholder;
        lcWait(2600, lcStart);
        return;
      }
      var city = lcCities[lcStep++];
      lcSearch.classList.add("is-typing");
      lcType(city, 1, function () {
        lcSearch.classList.remove("is-typing");
        lcLight(city);
        lcWait(1900, function () {
          lcLight(null);
          lcSearch.classList.add("is-typing");
          lcErase(function () { lcWait(260, lcNext); });
        });
      });
    };
    var lcStart = function () {
      lcSearch.classList.remove("is-placeholder");
      lcText.textContent = "";
      lcWait(350, lcNext);
    };
    lcSearch.classList.add("is-placeholder");
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        lcOnScreen = entries[0].isIntersecting;
        if (lcOnScreen && lcHeld) { var fn = lcHeld; lcHeld = null; fn(); }
      }, { threshold: 0.2 }).observe(lcSearch.closest(".lc-hero"));
    }
    // start once the logo intro has opened the page
    lcWait(document.documentElement.classList.contains("intro-on") ? 2600 : 1400, lcStart);
  }

  // ---------- Homepage hero: a massive Xpress logo starts and ends every loop ----------
  // The page opens with the logo covering the video. After the logo intro (if it's showing)
  // the logo zooms out towards you and the video plays from the start (is-revealing); the
  // text rises in the first time (is-open). In the video's last moments the purple field
  // covers it again and the logo zooms out from the centre to fill it (is-closing); the video
  // goes back to the start under the logo and the next loop opens the same way. With reduced
  // motion there's no logo and the video doesn't play: the hero shows its still frame.
  var hxHero = document.querySelector(".hx");
  // Apple-style hero (.hx--apple): no logo, the video just loops quietly (not with reduced motion)
  if (hxHero && hxHero.classList.contains("hx--apple")) {
    var hxaVideo = hxHero.querySelector(".hx-video");
    hxHero.classList.add("is-open");
    if (hxaVideo && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      var hxaP = hxaVideo.play();
      if (hxaP && hxaP.catch) hxaP.catch(function () {}); // if autoplay is blocked, the still frame shows
    }
    // Scroll fade: as the hero scrolls away, the text fades and lifts and the video dissolves into
    // the lilac of the next section. --hxa-p runs from 0 (top) to 1 (hero mostly gone).
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      var hxaEl = hxHero, hxaTick = false;
      var hxaUpdate = function () {
        hxaTick = false;
        var r = hxaEl.getBoundingClientRect();
        var p = Math.min(1, Math.max(0, -r.top / (r.height * 0.65)));
        hxaEl.style.setProperty("--hxa-p", p.toFixed(3));
      };
      window.addEventListener("scroll", function () {
        if (!hxaTick) { hxaTick = true; window.requestAnimationFrame(hxaUpdate); }
      }, { passive: true });
      hxaUpdate();
    }
    hxHero = null;
  }
  if (hxHero) {
    var hxVideo = hxHero.querySelector(".hx-video");
    var HX_COVER_BEFORE = 1.3; // seconds before the end that the logo starts covering
    var HX_ZOOM = 1300;        // the logo zooms (ms)
    var HX_HOLD = 450;         // the logo holds over the video before the next loop (ms)
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      hxHero.classList.add("is-open");
    } else {
      hxHero.classList.add("is-covered");
      document.documentElement.classList.remove("hx-wait"); // main.js has taken over the cover
      var hxBusy = false;
      var hxReveal = function () { // the logo zooms out past you and the video plays from the start
        hxBusy = false;
        try { hxVideo.currentTime = 0; } catch (e) {}
        var p = hxVideo.play();
        if (p && p.catch) p.catch(function () {}); // if autoplay is blocked, the still frame shows
        hxHero.classList.remove("is-closing");
        hxHero.classList.add("is-revealing", "is-open");
        setTimeout(function () { hxHero.classList.remove("is-revealing", "is-covered"); }, HX_ZOOM);
      };
      var hxClose = function () { // the purple field covers the video and the logo zooms out to fill it
        if (hxBusy) return;
        hxBusy = true;
        hxHero.classList.add("is-covered", "is-closing");
      };
      hxVideo.addEventListener("timeupdate", function () {
        if (hxVideo.duration && hxVideo.currentTime > hxVideo.duration - HX_COVER_BEFORE) hxClose();
      });
      hxVideo.addEventListener("ended", function () {
        hxClose();
        setTimeout(hxReveal, HX_HOLD + 300);
      });
      var hxPlay = function () { setTimeout(hxReveal, 500); }; // a moment on the logo, then open
      var hxRoot = document.documentElement;
      if (hxRoot.classList.contains("intro-on") && !hxRoot.classList.contains("intro-open") && !hxRoot.classList.contains("intro-skip")) {
        var hxWatch = new MutationObserver(function () {
          if (hxRoot.classList.contains("intro-open") || hxRoot.classList.contains("intro-skip")) { hxWatch.disconnect(); hxPlay(); }
        });
        hxWatch.observe(hxRoot, { attributes: true, attributeFilter: ["class"] });
      } else {
        hxPlay();
      }
    }
  }

  // ---------- Bulk Fuels page: Apple-style gallery ----------
  // The card nearest the middle is active (is-active, its dot is current). Every 5 seconds the
  // gallery glides to the next card, looping; it waits while hovered, focused, paused or the tab
  // is hidden. Dots jump to a card; the button pauses and plays. Reduced motion: no autoplay.
  var bxg = document.querySelector("[data-bxg]");
  if (bxg) {
    var bxTrack = bxg.querySelector(".bxg-track");
    var bxCards = Array.prototype.slice.call(bxTrack.children);
    var bxDotsBox = bxg.querySelector(".bxg-dots");
    var bxPlay = bxg.querySelector(".bxg-play");
    var bxReduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var bxCur = 0, bxTimer = null, bxPaused = bxReduce, bxHold = false, bxTick = false;
    var bxGo = function (i) {
      bxCur = (i + bxCards.length) % bxCards.length;
      var c = bxCards[bxCur];
      bxTrack.scrollTo({ left: c.offsetLeft - (bxTrack.clientWidth - c.offsetWidth) / 2, behavior: bxReduce ? "auto" : "smooth" });
    };
    var bxRestart = function () { clearInterval(bxTimer); bxTimer = setInterval(function () {
      if (!bxPaused && !bxHold && !document.hidden) bxGo(bxCur + 1);
    }, 5000); };
    bxCards.forEach(function (c, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Show " + c.querySelector("strong").textContent);
      b.addEventListener("click", function () { bxGo(i); bxRestart(); });
      bxDotsBox.appendChild(b);
    });
    var bxDots = Array.prototype.slice.call(bxDotsBox.children);
    var bxMark = function () {
      bxTick = false;
      var mid = bxTrack.scrollLeft + bxTrack.clientWidth / 2, best = 0, bd = Infinity;
      bxCards.forEach(function (c, i) {
        var dist = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
        if (dist < bd) { bd = dist; best = i; }
      });
      bxCur = best;
      bxCards.forEach(function (c, i) { c.classList.toggle("is-active", i === best); });
      bxDots.forEach(function (d, i) { d.setAttribute("aria-current", i === best ? "true" : "false"); });
    };
    bxTrack.addEventListener("scroll", function () {
      if (!bxTick) { bxTick = true; window.requestAnimationFrame(bxMark); }
    }, { passive: true });
    var bxSetPaused = function (p) {
      bxPaused = p;
      bxg.classList.toggle("is-paused", p);
      bxPlay.setAttribute("aria-label", p ? "Play the gallery" : "Pause the gallery");
    };
    bxPlay.addEventListener("click", function () { bxSetPaused(!bxPaused); bxRestart(); });
    bxg.addEventListener("mouseenter", function () { bxHold = true; bxg.classList.add("is-held"); });
    bxg.addEventListener("mouseleave", function () { bxHold = false; bxg.classList.remove("is-held"); bxRestart(); });
    bxg.addEventListener("focusin", function () { bxHold = true; bxg.classList.add("is-held"); });
    bxg.addEventListener("focusout", function () { bxHold = false; bxg.classList.remove("is-held"); });
    bxSetPaused(bxPaused);
    bxTrack.scrollLeft = 0;
    bxMark();
    bxRestart();
    window.addEventListener("resize", function () { bxGo(bxCur); });
  }

  // ---------- Red Diesel page: eligibility check ----------
  // Choosing one of the HMRC approved purposes shows "That's an approved use"; choosing
  // "None of these" points to White Diesel and HVO instead. Choosing again clears it.
  var rdElig = document.querySelector("[data-rd-elig]");
  if (rdElig) {
    var rdBox = rdElig.parentNode.querySelector(".rd-elig-result");
    var rdShow = function (which) {
      ["idle", "ok", "no"].forEach(function (k) {
        rdBox.querySelector(".rd-res--" + k).hidden = k !== which;
      });
    };
    rdElig.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      var was = btn.getAttribute("aria-pressed") === "true";
      rdElig.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
      if (was) { rdShow("idle"); return; }
      btn.setAttribute("aria-pressed", "true");
      rdShow(btn.hasAttribute("data-ok") ? "ok" : "no");
    });
  }

  // ---------- Ultra 35 page: savings calculator ----------
  // (diesel price - Ultra 35 price) in pence per litre x monthly litres = monthly saving;
  // x 12 for the year. Updates as you type; empty or negative values count as nothing.
  var u35 = document.querySelector("[data-u35-calc]");
  if (u35) {
    var u35Num = function (k) { var v = parseFloat(u35.querySelector('[data-calc="' + k + '"]').value); return isFinite(v) && v > 0 ? v : 0; };
    var u35Gbp = function (n) { return (n < 0 ? "-£" : "£") + Math.abs(n).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    var u35Calc = function () {
      var month = u35Num("litres") * (u35Num("diesel") - u35Num("ultra")) / 100;
      u35.querySelector("[data-calc-month]").textContent = u35Gbp(month);
      u35.querySelector("[data-calc-year]").textContent = u35Gbp(month * 12);
    };
    u35.addEventListener("input", u35Calc);
    u35Calc();
  }

  // ---------- Xpress Connect page: "Take a look inside" tour of the real screens ----------
  // Choosing a page in the list shows its screen (arrow keys move between pages). While the
  // tour is on screen it moves to the next page every few seconds, with a progress line,
  // pausing while it's hovered or has focus. With reduced motion it only changes when asked.
  var opt = document.querySelector(".opt");
  if (opt) {
    var optTabs = Array.prototype.slice.call(opt.querySelectorAll('[role="tab"]'));
    var optLabel = opt.querySelector("[data-opt-label]");
    var optBar = opt.querySelector(".opt-progress span");
    var optMs = 6000, optTimer = null, optSeen = false, optHeld = false, optIndex = 0;
    var optAuto = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var optShow = function (i, fromUser) {
      optIndex = (i + optTabs.length) % optTabs.length;
      optTabs.forEach(function (t, k) {
        var on = k === optIndex;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute("aria-controls"));
        panel.hidden = !on;
        panel.classList.toggle("is-on", on);
      });
      if (optLabel) optLabel.textContent = "Xpress Connect · " + optTabs[optIndex].querySelector("strong").firstChild.textContent.trim();
      if (fromUser && window.matchMedia("(max-width: 1000px)").matches) {
        optTabs[optIndex].scrollIntoView({ block: "nearest", inline: "nearest" });
      }
      optRestart();
    };
    var optRestart = function () {
      clearTimeout(optTimer);
      opt.classList.remove("is-auto");
      if (!optAuto || !optSeen) return;
      void optBar.offsetWidth; // restart the progress line
      opt.style.setProperty("--opt-ms", optMs + "ms");
      opt.classList.add("is-auto");
      optTimer = setTimeout(function tick() {
        if (optHeld) { optTimer = setTimeout(tick, 400); return; }
        optShow(optIndex + 1, false);
      }, optMs);
    };
    optTabs.forEach(function (t, k) {
      t.addEventListener("click", function () { optShow(k, true); });
      t.addEventListener("keydown", function (e) {
        var step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (e.key === "Home") step = -optIndex;
        if (e.key === "End") step = optTabs.length - 1 - optIndex;
        if (step === undefined) return;
        e.preventDefault();
        optShow(optIndex + step, true);
        optTabs[optIndex].focus();
      });
    });
    var optHold = function (on) { optHeld = on; opt.classList.toggle("is-paused", on); };
    opt.addEventListener("mouseenter", function () { optHold(true); });
    opt.addEventListener("mouseleave", function () { optHold(false); });
    opt.addEventListener("focusin", function () { optHold(true); });
    opt.addEventListener("focusout", function () { optHold(false); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        optSeen = entries[0].isIntersecting;
        if (optSeen) optRestart(); else { clearTimeout(optTimer); opt.classList.remove("is-auto"); }
      }, { threshold: 0.35 }).observe(opt);
    }
  }

  // ---------- Online Portal page: example dashboard (demo data) ----------
  // A working example of the Xpress Hub dashboard, with made-up demo figures (labelled as
  // such on the page). The period tabs switch every panel; new transactions arrive every
  // few seconds while it's on screen (not with reduced motion) and use up credit; "Pay now"
  // settles the invoices that are due; the product ring shows a fuel's share on hover/focus.
  var opApp = document.querySelector(".op-app");
  if (opApp) {
    var opCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var gbp = function (n) { return "£" + n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    var gbp0 = function (n) { return "£" + Math.round(n).toLocaleString("en-GB"); };
    var OP_SITES = ["Esso, Chelmsford", "Shell, Colchester", "BP, Ipswich", "Esso, Braintree", "UK Fuels, Halifax", "Shell, Sheffield", "Texaco, Witham", "Esso, Kelvedon"];
    var OP_REGS = ["AB21 XPR", "KX70 FHD", "YP19 LMN", "EF22 TRK", "LR68 VAN", "GH20 BUS"];
    var OP_FUEL = [["Diesel", 1.42], ["Diesel", 1.42], ["Diesel", 1.42], ["Unleaded", 1.38], ["AdBlue", 0.62]];
    var OP_DATA = {
      week: { limit: 20000, used: 7550, mix: { diesel: 64, unleaded: 24, adblue: 12 }, litres: 5320,
        inv: [["INV-24817", "21 Nov", 3240.5, "due"], ["INV-24796", "14 Nov", 2980, "paid"], ["INV-24771", "7 Nov", 3115.2, "paid"]] },
      month: { limit: 20000, used: 14280, mix: { diesel: 61, unleaded: 27, adblue: 12 }, litres: 21640,
        inv: [["INV-24817", "21 Nov", 3240.5, "due"], ["INV-24812", "18 Nov", 1190.4, "due"], ["INV-24796", "14 Nov", 2980, "paid"]] },
      quarter: { limit: 60000, used: 41920, mix: { diesel: 66, unleaded: 21, adblue: 13 }, litres: 63980,
        inv: [["INV-24817", "21 Nov", 3240.5, "due"], ["INV-24700", "31 Oct", 12860.75, "paid"], ["INV-24581", "30 Sep", 11920.3, "paid"]] }
    };
    var opPeriod = "week", opTx = [], opShown = 0, opPaid = {};
    var opQ = function (sel) { return opApp.querySelector(sel); };
    var opMakeTx = function (minsAgo) {
      var f = OP_FUEL[Math.floor(Math.random() * OP_FUEL.length)];
      var litres = f[0] === "AdBlue" ? 10 + Math.random() * 30 : 35 + Math.random() * 70;
      return { site: OP_SITES[Math.floor(Math.random() * OP_SITES.length)], reg: OP_REGS[Math.floor(Math.random() * OP_REGS.length)],
        card: String(1000 + Math.floor(Math.random() * 9000)), fuel: f[0], litres: litres, amount: litres * f[1], mins: minsAgo };
    };
    // each station's own logo, in its real colours
    var OP_LOGOS = { Esso: "ukfuels/logo-esso.png", Shell: "ukfuels/logo-shell.png", BP: "ukfuels/logo-bp.png", Texaco: "shell/logo-texaco.png", "UK Fuels": "ukfuels/logo-ukfuels.png" };
    var opLogo = function (site) { return "assets/images/" + (OP_LOGOS[site.split(",")[0]] || "ukfuels/logo-ukfuels.png"); };
    var opAgo = function (m) { return m < 1 ? "Just now" : m < 60 ? m + " min ago" : Math.floor(m / 60) + " hr ago"; };
    var opRenderTx = function (fresh) {
      var list = opQ("[data-tx]");
      list.innerHTML = opTx.slice(0, 4).map(function (t, i) {
        return '<li class="op-tx-row' + (fresh && i === 0 ? " is-new" : "") + '">' +
          '<span class="op-tx-ic op-tx-ic--logo" aria-hidden="true"><img src="' + opLogo(t.site) + '" alt=""></span>' +
          '<span class="op-tx-main"><strong>' + t.site + '</strong><span>' + t.reg + ' · Card •••• ' + t.card + ' · ' + t.litres.toFixed(1) + ' L ' + t.fuel + '</span></span>' +
          '<span class="op-tx-side"><strong>' + gbp(t.amount) + '</strong><span>' + opAgo(t.mins) + '</span></span></li>';
      }).join("");
    };
    var opCount = function (el, to, fmt) {
      var from = parseFloat(el.getAttribute("data-v") || "0");
      el.setAttribute("data-v", to);
      if (opCalm) { el.textContent = fmt(to); return; }
      var t0 = null;
      var step = function (t) {
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(from + (to - from) * e);
        if (p < 1) window.requestAnimationFrame(step);
      };
      window.requestAnimationFrame(step);
    };
    var opRenderCredit = function () {
      var d = OP_DATA[opPeriod], avail = Math.max(0, d.limit - d.used);
      opCount(opQ("[data-credit-available]"), avail, gbp0);
      opQ("[data-credit-limit]").textContent = gbp0(d.limit);
      opQ("[data-credit-used]").textContent = gbp0(d.used);
      opQ("[data-credit-bar]").style.width = Math.min(100, (d.used / d.limit) * 100).toFixed(1) + "%";
    };
    var opRenderBilling = function () {
      var d = OP_DATA[opPeriod], due = 0;
      opQ("[data-inv]").innerHTML = d.inv.map(function (v) {
        var paid = v[3] === "paid" || opPaid[v[0]];
        if (!paid) due += v[2];
        return '<li class="op-inv-row"><span class="op-inv-doc" aria-hidden="true"></span><span class="op-inv-main"><strong>' + v[0] + '</strong><span>' + v[1] + '</span></span>' +
          '<span class="op-inv-side"><strong>' + gbp(v[2]) + '</strong><span class="op-status ' + (paid ? "op-status--paid" : "op-status--due") + '">' + (paid ? "Paid" : "Due") + '</span></span></li>';
      }).join("");
      opCount(opQ("[data-pay-due]"), due, gbp);
      var btn = opQ("[data-pay-btn]");
      btn.disabled = due === 0;
      btn.textContent = due === 0 ? "All paid" : "Pay now";
      opQ("[data-pay-sub]").textContent = due === 0 ? "Thank you, your account is up to date." : "Direct debit due 28 Nov";
      opApp.classList.toggle("is-paid", due === 0);
    };
    var opRenderMix = function () {
      var m = OP_DATA[opPeriod].mix, start = 0;
      ["diesel", "unleaded", "adblue"].forEach(function (k) {
        var seg = opQ('[data-seg="' + k + '"]');
        seg.style.strokeDasharray = Math.max(0, m[k] - 1.5) + " " + (100 - m[k] + 1.5);
        seg.style.strokeDashoffset = String(25 - start);
        start += m[k];
      });
      opShowMix(null);
    };
    var opShowMix = function (k) {
      var d = OP_DATA[opPeriod];
      opApp.querySelectorAll("[data-key]").forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-key") === k); });
      opApp.querySelectorAll("[data-seg]").forEach(function (s) { s.classList.toggle("is-dim", !!k && s.getAttribute("data-seg") !== k); });
      opQ("[data-mix-value]").textContent = k ? d.mix[k] + "%" : Math.round(d.litres).toLocaleString("en-GB") + " L";
      opQ("[data-mix-label]").textContent = k ? Math.round(d.litres * d.mix[k] / 100).toLocaleString("en-GB") + " L " + k.charAt(0).toUpperCase() + k.slice(1) : "Total litres";
    };
    var opRender = function () { opRenderCredit(); opRenderTx(false); opRenderBilling(); opRenderMix(); };
    // starting transactions
    for (var oi = 0; oi < 4; oi++) opTx.push(opMakeTx(4 + oi * 23 + Math.floor(Math.random() * 10)));
    opApp.querySelectorAll("[data-period]").forEach(function (b) {
      b.addEventListener("click", function () {
        opPeriod = b.getAttribute("data-period");
        opApp.querySelectorAll("[data-period]").forEach(function (o) { o.setAttribute("aria-selected", o === b ? "true" : "false"); });
        opRender();
      });
    });
    opQ("[data-pay-btn]").addEventListener("click", function () {
      OP_DATA[opPeriod].inv.forEach(function (v) { if (v[3] === "due") opPaid[v[0]] = true; });
      opRenderBilling();
    });
    opApp.querySelectorAll("[data-key]").forEach(function (b) {
      b.addEventListener("mouseenter", function () { opShowMix(b.getAttribute("data-key")); });
      b.addEventListener("focus", function () { opShowMix(b.getAttribute("data-key")); });
      b.addEventListener("click", function () { opShowMix(b.getAttribute("data-key")); });
      b.addEventListener("mouseleave", function () { opShowMix(null); });
      b.addEventListener("blur", function () { opShowMix(null); });
    });
    opApp.querySelectorAll("[data-seg]").forEach(function (s) {
      s.addEventListener("mouseenter", function () { opShowMix(s.getAttribute("data-seg")); });
      s.addEventListener("mouseleave", function () { opShowMix(null); });
    });
    opRender();
    // the live feed: a new transaction every 6 seconds while the dashboard is on screen
    if (!opCalm) {
      var opSeen = false;
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en) { opSeen = en[0].isIntersecting; }, { threshold: 0.25 }).observe(opApp);
      }
      window.setInterval(function () {
        if (!opSeen || document.hidden) return;
        opTx.forEach(function (t) { t.mins += 6; });
        var t = opMakeTx(0);
        opTx.unshift(t);
        opTx.length = Math.min(opTx.length, 8);
        Object.keys(OP_DATA).forEach(function (k) { OP_DATA[k].used = Math.min(OP_DATA[k].limit, OP_DATA[k].used + t.amount); OP_DATA[k].litres += t.litres; });
        opRenderTx(true);
        opRenderCredit();
        opShowMix(opApp.querySelector("[data-key].is-on") ? opApp.querySelector("[data-key].is-on").getAttribute("data-key") : null);
      }, 6000);
    }
  }

  // ---------- Locations page: hovering a pin lights up that office ----------
  // Over each pin on the hero map there's an invisible hover area: hovering it lights up
  // that office's row in the panel, its icon and its pin glow; clicking it jumps down to
  // the offices and brings that office's card to the front.
  document.querySelectorAll(".lc-pin-hit").forEach(function (hit) {
    var layer = hit.parentNode, city = hit.getAttribute("data-city");
    var light = function (on) {
      layer.classList.toggle("is-hovering", on);
      layer.querySelectorAll('[data-city="' + city + '"]').forEach(function (el) {
        if (el !== hit) el.classList.toggle("is-hover", on);
      });
    };
    hit.addEventListener("mouseenter", function () { light(true); });
    hit.addEventListener("mouseleave", function () { light(false); });
    hit.addEventListener("click", function () {
      var tab = document.querySelectorAll(".lc-index button")[parseInt(hit.getAttribute("data-n"), 10)];
      if (tab) tab.click();
    });
  });

  // ---------- Locations page: office card carousel ----------
  // A deck: one card in front, the next two peeking out above it, the last one seen swung
  // away to the left. It moves on every 5.5 seconds (not with reduced motion, and only while
  // on screen); the counter line and the active office in the index fill up to show when.
  // It pauses while hovered or focused, and can be moved with the arrows, the office index,
  // the left/right keys, by dragging or swiping, or by clicking a card behind.
  var lcCarousel = document.querySelector(".lc-carousel");
  if (lcCarousel) {
    var lcStage = lcCarousel.querySelector(".lc-cards");
    var lcCards = lcCarousel.querySelectorAll(".lc-card");
    var lcIndexList = document.querySelector(".lc-index");
    var lcDots = document.querySelectorAll(".lc-index button");
    var lcCounter = lcCarousel.querySelector(".lc-count");
    var lcCounterNow = lcCarousel.querySelector(".lc-count-now");
    var lcCount = lcCards.length, lcIndex = 0, LC_STAY = 5500;
    var lcElapsed = 0, lcLast = 0, lcHover = false, lcFocus = false, lcVisible = true;
    var lcReduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var lcShow = function (i) {
      lcIndex = (i + lcCount) % lcCount;
      lcElapsed = 0;
      Array.prototype.forEach.call(lcCards, function (card, n) {
        var rel = (n - lcIndex + lcCount) % lcCount, front = rel === 0;
        card.classList.toggle("is-center", front);
        card.classList.toggle("is-next", rel === 1);
        card.classList.toggle("is-next2", rel === 2 && lcCount > 3);
        card.classList.toggle("is-prev", rel === lcCount - 1);
        card.setAttribute("aria-hidden", front ? "false" : "true");
        card.querySelectorAll("a").forEach(function (a) { a.setAttribute("tabindex", front ? "0" : "-1"); });
      });
      Array.prototype.forEach.call(lcDots, function (dot, n) {
        dot.setAttribute("aria-selected", n === lcIndex ? "true" : "false");
        dot.setAttribute("tabindex", n === lcIndex ? "0" : "-1");
        dot.style.setProperty("--p", "0");
      });
      if (lcCounterNow) lcCounterNow.textContent = (lcIndex < 9 ? "0" : "") + (lcIndex + 1);
      if (lcCounter) lcCounter.style.setProperty("--p", "0");
    };
    // the timer: counts only while running, so hovering pauses the fill where it is
    var lcTick = function (t) {
      var dt = lcLast ? Math.min(t - lcLast, 250) : 0; // capped, so a return to the tab doesn't skip ahead
      lcLast = t;
      if (!lcHover && !lcFocus && lcVisible && !lcStage.classList.contains("is-dragging")) {
        lcElapsed += dt;
        if (lcElapsed >= LC_STAY) lcShow(lcIndex + 1);
        var lcP = (lcElapsed / LC_STAY).toFixed(4);
        lcDots[lcIndex].style.setProperty("--p", lcP);
        if (lcCounter) lcCounter.style.setProperty("--p", lcP);
      }
      window.requestAnimationFrame(lcTick);
    };
    if (!lcReduce) window.requestAnimationFrame(lcTick);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) { lcVisible = entries[0].isIntersecting; }, { threshold: 0.35 }).observe(lcCarousel);
    }

    lcCarousel.querySelectorAll(".lc-arrow").forEach(function (btn) {
      btn.addEventListener("click", function () { lcShow(lcIndex + parseInt(btn.getAttribute("data-dir"), 10)); });
    });
    Array.prototype.forEach.call(lcDots, function (dot, n) {
      dot.addEventListener("click", function () { lcShow(n); });
    });
    var lcKeys = function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        lcShow(lcIndex + (e.key === "ArrowRight" ? 1 : -1));
        if (e.target.closest(".lc-index")) lcDots[lcIndex].focus();
      }
    };
    lcCarousel.addEventListener("keydown", lcKeys);
    if (lcIndexList) lcIndexList.addEventListener("keydown", lcKeys);
    // a card behind comes to the front when clicked
    Array.prototype.forEach.call(lcCards, function (card, n) {
      card.addEventListener("click", function (e) {
        if (lcStage.dataset.dragged === "1") { e.preventDefault(); return; }
        if (!card.classList.contains("is-center")) { e.preventDefault(); lcShow(n); }
      });
    });
    // drag or swipe: the cards follow the pointer, and past 60px it moves on
    var lcStartX = null, lcStartY = 0, lcDx = 0, lcPid = null;
    lcStage.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 || e.target.closest("a")) return;
      lcStartX = e.clientX; lcStartY = e.clientY; lcDx = 0; lcPid = e.pointerId;
      lcStage.dataset.dragged = "0";
    });
    lcStage.addEventListener("pointermove", function (e) {
      if (lcStartX === null || e.pointerId !== lcPid) return;
      lcDx = e.clientX - lcStartX;
      if (!lcStage.classList.contains("is-dragging")) {
        if (Math.abs(lcDx) < 8 || Math.abs(lcDx) < Math.abs(e.clientY - lcStartY)) return;
        lcStage.classList.add("is-dragging");
        lcStage.dataset.dragged = "1";
        try { lcStage.setPointerCapture(lcPid); } catch (err) {}
      }
      lcStage.style.setProperty("--drag", Math.max(-220, Math.min(220, lcDx)) + "px");
    });
    var lcEnd = function () {
      if (lcStartX === null) return;
      var dragging = lcStage.classList.contains("is-dragging");
      lcStartX = null;
      lcStage.classList.remove("is-dragging");
      lcStage.style.setProperty("--drag", "0px");
      if (dragging && Math.abs(lcDx) > 60) lcShow(lcIndex + (lcDx < 0 ? 1 : -1));
      window.setTimeout(function () { lcStage.dataset.dragged = "0"; }, 0);
    };
    lcStage.addEventListener("pointerup", lcEnd);
    lcStage.addEventListener("pointercancel", lcEnd);
    lcStage.addEventListener("dragstart", function (e) { e.preventDefault(); });

    [lcCarousel, lcIndexList].forEach(function (el) {
      if (!el) return;
      el.addEventListener("mouseenter", function () { lcHover = true; });
      el.addEventListener("mouseleave", function () { lcHover = false; });
      // only keyboard focus pauses it (clicking an arrow shouldn't stop it for good)
      el.addEventListener("focusin", function (e) { lcFocus = e.target.matches(":focus-visible"); });
      el.addEventListener("focusout", function () { lcFocus = false; });
    });
    lcShow(0);
  }

  // ---------- Bulk Fuels hero: hide labels the purple panel covers ----------
  // On most screens the text panel covers part of the first photo panel, and its label
  // would peek out from under the slanted edge, so any label left of that edge is hidden.
  var bhHero = document.querySelector(".bh");
  if (bhHero) {
    var bhPanel = bhHero.querySelector(".bh-panel");
    var bhTags = bhHero.querySelectorAll(".bh-tags li");
    var bhCheck = function () {
      var p = bhPanel.getBoundingClientRect();
      var stacked = window.getComputedStyle(bhPanel).position !== "absolute";
      Array.prototype.forEach.call(bhTags, function (li) {
        li.style.visibility = "";
        if (stacked) return;
        var r = li.getBoundingClientRect();
        var slant = p.height * 0.355; // matches --slant in pages.css
        var edge = p.right - slant * ((r.top + r.height / 2 - p.top) / p.height);
        if (r.left < edge + 8) li.style.visibility = "hidden";
      });
    };
    bhCheck();
    window.addEventListener("resize", bhCheck);
    window.addEventListener("load", bhCheck);
  }

  // ---------- Video speed ----------
  // A video with data-speed="1.25" plays that much faster (the Bulk Fuels hero).
  Array.prototype.forEach.call(document.querySelectorAll("video[data-speed]"), function (v) {
    var rate = parseFloat(v.getAttribute("data-speed")) || 1;
    var apply = function () { v.defaultPlaybackRate = rate; v.playbackRate = rate; };
    apply();
    v.addEventListener("loadedmetadata", apply);
    v.addEventListener("play", apply);
  });

  // ---------- "How we can help" intro (Bulk Fuels page) ----------
  // Hides the cards (hl-anim) only when we can play the intro, and plays it (hl-play) when
  // the cards scroll into view. 5 seconds after the cards land they rotate away (hl-out)
  // and the intro starts again. The loop waits while the cards are off screen or while
  // someone is hovering over or tabbing through them, so they can always use the buttons.
  // The CSS in pages.css does the animation.
  var highlights = document.querySelector(".highlights");
  var hlGrid = highlights && highlights.querySelector(".hl-grid");
  if (hlGrid && "IntersectionObserver" in window &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var hlCards = hlGrid.querySelectorAll(".hl-card");
    var hlLast = hlCards[hlCards.length - 1];
    var HL_HOLD = 5000;
    var hlInView = false, hlHeld = false, hlWaiting = false, hlTimer = null;

    var hlRotateOut = function () {
      if (!hlInView || hlHeld) { hlWaiting = true; return; }
      hlWaiting = false;
      highlights.classList.add("hl-out");
    };
    var hlSchedule = function () {
      clearTimeout(hlTimer);
      hlTimer = setTimeout(hlRotateOut, HL_HOLD);
    };
    var hlReplay = function () {
      highlights.classList.remove("hl-out", "hl-play");
      void highlights.offsetWidth; // restart the CSS animations
      highlights.classList.add("hl-play");
    };
    var hlResume = function () { if (hlWaiting) { hlWaiting = false; hlSchedule(); } };

    highlights.classList.add("hl-anim");
    hlLast.addEventListener("animationend", function (e) {
      if (e.target !== hlLast) return;
      if (e.animationName === "hl-flip") hlSchedule();
      if (e.animationName === "hl-flip-out") hlReplay();
    });
    hlGrid.addEventListener("mouseenter", function () { hlHeld = true; });
    hlGrid.addEventListener("mouseleave", function () { hlHeld = false; hlResume(); });
    hlGrid.addEventListener("focusin", function () { hlHeld = true; });
    hlGrid.addEventListener("focusout", function (e) {
      if (!hlGrid.contains(e.relatedTarget)) { hlHeld = false; hlResume(); }
    });
    new IntersectionObserver(function (entries) {
      hlInView = entries[0].isIntersecting;
      if (!hlInView) return;
      if (!highlights.classList.contains("hl-play")) highlights.classList.add("hl-play");
      else hlResume();
    }, { threshold: 0.3 }).observe(hlGrid);
  }

  // ---------- Enquiry forms (Bulk Fuels quote form, call-back forms, Contact us) ----------
  // Checks the required fields that each form has and confirms on screen.
  // The thank-you message comes from the form's data-success attribute.
  // A form with data-endpoint posts its answers there and serve.ps1 emails them with a PDF. All of
  // them have one: Contact us, the Bulk Fuels quote form, the fuel card call-back forms, Xpress
  // Connect, Careers (which also sends the chosen CV) and Tank Telemetry.
  const ALL_CHECKS = {
    cv: function (v, input) {
      const f = input.files && input.files[0];
      if (!f) return "";
      if (!/\.(pdf|docx?)$/i.test(f.name)) return "Please choose a PDF or Word document.";
      return f.size > 5 * 1024 * 1024 ? "Please choose a file under 5 MB." : "";
    },
    name: function (v) { return v.trim() ? "" : "Please enter your name."; },
    business: function (v) { return v.trim() ? "" : "Please enter your business name."; },
    tel: function (v) { return v.replace(/\D/g, "").length >= 10 ? "" : "Please enter a valid phone number."; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "" : "Please enter a valid email address."; },
    postcode: function (v) { return v.trim().length >= 5 ? "" : "Please enter the delivery postcode."; },
    product: function (v) { return v ? "" : "Please choose a product."; },
    quantity: function (v) { return v.trim() ? "" : "Please enter a quantity in litres."; }
  };
  document.querySelectorAll("form#quote, form.js-enquiry").forEach(function (quote) {
    const status = quote.querySelector(".qf-status");
    const checks = {};
    Object.keys(ALL_CHECKS).forEach(function (name) { if (quote.elements[name]) checks[name] = ALL_CHECKS[name]; });
    function flag(input, message) {
      const field = input.closest(".qf-field");
      let err = field.querySelector(".qf-error");
      field.classList.toggle("invalid", !!message);
      input.setAttribute("aria-invalid", message ? "true" : "false");
      if (message && !err) {
        err = document.createElement("span");
        err.className = "qf-error";
        err.id = input.id + "-error";
        field.appendChild(err);
        input.setAttribute("aria-describedby", err.id);
      }
      if (err) {
        if (message) err.textContent = message;
        else { err.remove(); input.removeAttribute("aria-describedby"); }
      }
    }
    Object.keys(checks).forEach(function (name) {
      const input = quote.elements[name];
      input.addEventListener(input.type === "file" ? "change" : "input", function () {
        if (input.type === "file" || input.closest(".qf-field").classList.contains("invalid")) flag(input, checks[name](input.value, input));
      });
    });
    // the answers as JSON; a chosen file goes as { name, data } with the file in base64
    function payload() {
      const data = {};
      const reads = [];
      new FormData(quote).forEach(function (v, k) {
        if (typeof v === "string") { data[k] = v; return; }
        if (!v.size) return;
        reads.push(new Promise(function (resolve, reject) {
          const fr = new FileReader();
          fr.onload = function () { data[k] = { name: v.name, data: String(fr.result).split(",")[1] }; resolve(); };
          fr.onerror = reject;
          fr.readAsDataURL(v);
        }));
      });
      data._t = Math.round(performance.now()); // how long the page has been open; the server drops bot-fast sends
      return Promise.all(reads).then(function () { return JSON.stringify(data); });
    }
    quote.addEventListener("submit", function (e) {
      e.preventDefault();
      let first = null;
      Object.keys(checks).forEach(function (name) {
        const input = quote.elements[name];
        const msg = checks[name](input.value, input);
        flag(input, msg);
        if (msg && !first) first = input;
      });
      status.className = "qf-status";
      if (first) {
        status.classList.add("error");
        status.textContent = "Please check the highlighted fields.";
        first.focus();
        return;
      }
      function sentOk() {
        quote.reset();
        status.className = "qf-status success";
        status.textContent = quote.getAttribute("data-success") || "Thanks! Your quote request has been received.";
        quote.classList.add("is-sent"); // forms with a "sent" panel (Contact page) show it
      }
      const endpoint = quote.getAttribute("data-endpoint");
      if (!endpoint) { sentOk(); return; }
      // send the message to the server, which emails it with a PDF copy attached
      const submitBtn = quote.querySelector('[type="submit"]');
      const label = submitBtn ? submitBtn.innerHTML : "";
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Sending…"; }
      status.textContent = "Sending your message…";
      payload()
        .then(function (body) { return fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: body }); })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error("not sent"); }); })
        .then(sentOk)
        .catch(function () {
          status.className = "qf-status error";
          status.textContent = "Sorry, we couldn't send your message. Please try again, or call us on " + (quote.getAttribute("data-phone") || "02038 295 889") + ".";
        })
        .then(function () { if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = label; } });
    });
    // "Send another message" on the sent panel brings the empty form back
    const again = quote.querySelector("[data-form-again]");
    if (again) again.addEventListener("click", function () {
      quote.classList.remove("is-sent");
      status.className = "qf-status";
      status.textContent = "";
      const firstInput = quote.querySelector("input");
      if (firstInput) firstInput.focus();
    });
  });

  // ---------- Application forms (fuelcardapplication, creditapplication, rdco, referafriend) ----------
  // Forms with several steps show one step at a time: Continue checks the step's required
  // fields before moving on, Back goes back, and the progress list beside the form shows where
  // you are (steps already done can be clicked). Also fills in today's date, shows the RDCO
  // kerosene note, hides the trading address when it matches the registered one, then shows
  // the "sent" panel.
  // Each form with data-endpoint (Credit, Fuel Card, Refer a Friend and RDCO) posts its answers
  // there; serve.ps1 emails them with a PDF. The Fuel Card form includes bank details and a
  // password, so the live site must only ever run over HTTPS.
  document.querySelectorAll("form.js-appform").forEach(function (form) {
    const status = form.querySelector(".apf-status");
    const main = form.parentElement;
    const sent = main.querySelector(".apf-sent");
    const layout = form.closest(".apf-layout");
    const steps = Array.prototype.slice.call(form.querySelectorAll(".apf-step"));
    const prog = layout ? Array.prototype.slice.call(layout.querySelectorAll(".apf-prog li")) : [];
    const nowEl = layout && layout.querySelector("[data-apf-now]");
    const bar = layout && layout.querySelector("[data-apf-bar]");
    const backBtn = form.querySelector("[data-apf-back]");
    const nextBtn = form.querySelector("[data-apf-next]");
    const multi = steps.length > 1;
    let current = 0, reached = 0;
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    function setToday() { form.querySelectorAll("input[data-today]").forEach(function (i) { if (!i.value) i.value = today; }); }
    setToday();

    // show a note only when a choice is picked, e.g. data-show-for="fuel=Kerosene"
    function syncShows() {
      form.querySelectorAll("[data-show-for]").forEach(function (el) {
        const parts = el.getAttribute("data-show-for").split("=");
        const picked = form.querySelector('input[name="' + parts[0] + '"]:checked');
        el.hidden = !(picked && picked.value === parts[1]);
      });
      // "Same as the registered address" hides the trading address fields
      form.querySelectorAll("[data-hide-target]").forEach(function (box) {
        const target = document.getElementById(box.getAttribute("data-hide-target"));
        if (target) target.hidden = box.checked;
      });
    }
    form.addEventListener("change", syncShows);
    syncShows();

    function messageFor(el) {
      if (el.type === "email" && el.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim())) return "Please enter a valid email address.";
      if (el.required && !el.value.trim()) return el.tagName === "SELECT" ? "Please choose an option." : "Please fill in this field.";
      return "";
    }
    function flag(field, message, describe) {
      let err = field.querySelector(".qf-error");
      field.classList.toggle("invalid", !!message);
      if (message && !err) {
        err = document.createElement("span");
        err.className = "qf-error";
        err.id = (describe && describe.id ? describe.id : "grp" + Math.random().toString(36).slice(2, 8)) + "-error";
        field.appendChild(err);
      }
      if (describe) {
        describe.setAttribute("aria-invalid", message ? "true" : "false");
        if (message) describe.setAttribute("aria-describedby", err.id); else describe.removeAttribute("aria-describedby");
      }
      if (err) { if (message) err.textContent = message; else err.remove(); }
    }
    // checks the fields inside scope (one step, or the whole form); returns the first problem
    function checkAll(scope) {
      let first = null;
      scope.querySelectorAll(".qf-field input:not([type=checkbox]):not([type=radio]), .qf-field select, .qf-field textarea").forEach(function (el) {
        if (el.closest("[hidden]")) return;
        const msg = messageFor(el);
        flag(el.closest(".qf-field"), msg, el);
        if (msg && !first) first = el;
      });
      scope.querySelectorAll("[data-group-required]").forEach(function (group) {
        const ok = !!group.querySelector("input:checked");
        flag(group, ok ? "" : "Please choose an option.", null);
        if (!ok && !first) first = group.querySelector("input");
      });
      return first;
    }
    function showProblem(first) {
      status.className = "qf-status apf-status error";
      status.textContent = "Please check the highlighted fields.";
      first.closest(".qf-field").scrollIntoView({ behavior: "smooth", block: "center" });
      first.focus({ preventScroll: true });
    }
    function clearStatus() { status.className = "qf-status apf-status"; status.textContent = ""; }

    function goTo(i, focus) {
      current = Math.max(0, Math.min(steps.length - 1, i));
      reached = Math.max(reached, current);
      steps.forEach(function (s, n) { s.classList.toggle("is-active", n === current); });
      prog.forEach(function (li, n) {
        li.classList.toggle("is-active", n === current);
        li.classList.toggle("is-done", n < current || (n <= reached && n !== current));
        if (n === current) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
        li.tabIndex = n <= reached && n !== current ? 0 : -1;
        li.setAttribute("role", "button");
        li.setAttribute("aria-disabled", n <= reached ? "false" : "true");
      });
      if (nowEl) nowEl.textContent = current + 1;
      if (bar) bar.style.width = ((current + 1) / steps.length * 100) + "%";
      form.classList.toggle("is-first", current === 0);
      form.classList.toggle("is-last", current === steps.length - 1);
      clearStatus();
      if (focus) {
        const top = layout || form;
        if (top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: "smooth", block: "start" });
        const h = steps[current].querySelector("h2");
        if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
      }
    }
    if (multi) {
      form.classList.add("is-stepped");
      goTo(0, false);
      nextBtn.addEventListener("click", function () {
        const first = checkAll(steps[current]);
        if (first) { showProblem(first); return; }
        goTo(current + 1, true);
      });
      backBtn.addEventListener("click", function () { goTo(current - 1, true); });
      prog.forEach(function (li, n) {
        function jump() { if (n <= reached && n !== current) goTo(n, true); }
        li.addEventListener("click", jump);
        li.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); jump(); } });
      });
      // Enter in a text field moves on rather than submitting early
      form.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && e.target.tagName === "INPUT" && current < steps.length - 1) { e.preventDefault(); nextBtn.click(); }
      });
    } else {
      form.classList.add("is-first", "is-last");
      if (steps[0]) steps[0].classList.add("is-active");
    }

    // once a field has been flagged, re-check it as the visitor fixes it
    form.addEventListener("input", function (e) {
      const field = e.target.closest(".qf-field");
      if (!field || !field.classList.contains("invalid")) return;
      if (field.hasAttribute("data-group-required")) flag(field, field.querySelector("input:checked") ? "" : "Please choose an option.", null);
      else flag(field, messageFor(e.target), e.target);
    });
    form.addEventListener("change", function (e) {
      const group = e.target.closest("[data-group-required]");
      if (group && group.classList.contains("invalid")) flag(group, "", null);
    });
    form.addEventListener("reset", function () {
      setTimeout(function () {
        form.querySelectorAll(".invalid").forEach(function (f) { flag(f, "", f.querySelector("input, select, textarea")); });
        clearStatus(); setToday(); syncShows();
        if (multi) { reached = 0; goTo(0, false); }
      }, 0);
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (multi && current < steps.length - 1) { nextBtn.click(); return; }
      // check every step; if an earlier one has a problem, go back to it
      for (let n = 0; n < steps.length; n++) {
        const first = checkAll(steps[n]);
        if (first) { if (multi && n !== current) goTo(n, false); showProblem(first); return; }
      }
      clearStatus();
      function done() {
        form.reset();
        form.hidden = true;
        if (layout) layout.classList.add("is-sent");
        if (sent) { sent.hidden = false; sent.scrollIntoView({ behavior: "smooth", block: "center" }); sent.focus({ preventScroll: true }); }
        if (window.xpConfetti) window.xpConfetti();
      }
      const endpoint = form.getAttribute("data-endpoint");
      if (!endpoint) { done(); return; }
      // send the answers to the server, which emails them with a PDF copy attached
      const data = {};
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name || el.disabled || el.closest("[hidden]")) return;
        if ((el.type === "radio" || el.type === "checkbox") && !el.checked) return;
        // a group of ticked boxes with one name (e.g. the fuel networks) is sent as a list
        if (el.type === "checkbox" && form.querySelectorAll('input[type=checkbox][name="' + el.name + '"]').length > 1) {
          (data[el.name] = data[el.name] || []).push(el.value);
          return;
        }
        data[el.name] = el.value;
      });
      data._t = Math.round(performance.now()); // how long the page has been open; the server drops bot-fast sends
      const submitBtn = form.querySelector(".apf-submit");
      const label = submitBtn ? submitBtn.innerHTML : "";
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Sending…"; }
      status.className = "qf-status apf-status";
      status.textContent = "Sending your application…";
      fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
        .then(function (r) {
          return r.json().catch(function () { return { ok: false }; }).then(function (j) {
            if (!r.ok || !j.ok) throw new Error((j && j.error) || "failed");
            return j;
          });
        })
        .then(function () { clearStatus(); done(); })
        .catch(function () {
          status.className = "qf-status apf-status error";
          status.textContent = "Sorry, we couldn't send your application. Please try again, or call us on " + (form.getAttribute("data-phone") || "02038 295 889") + ".";
        })
        .then(function () { if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = label; } });
    });
    const again = sent && sent.querySelector("[data-apf-again]");
    if (again) again.addEventListener("click", function () {
      sent.hidden = true;
      form.hidden = false;
      if (layout) layout.classList.remove("is-sent");
      if (multi) { reached = 0; goTo(0, false); }
      (layout || form).scrollIntoView({ behavior: "smooth", block: "start" });
      const firstInput = form.querySelector(".is-active input, .is-active select, .is-active textarea");
      if (firstInput) firstInput.focus({ preventScroll: true });
    });
  });
  // ---------- HVO page: CO2 savings calculator ----------
  // Litres of diesel a year (slider or preset) -> CO2 from diesel (2.51kg a litre), from HVO
  // (90% less) and the saving, in tonnes. The figures and the HVO bar update as you drag.
  Array.prototype.forEach.call(document.querySelectorAll("[data-hvcalc]"), function (box) {
    var range = box.querySelector(".hvc-range");
    var out = box.querySelector("#hvc-litres-out");
    var presets = box.querySelectorAll(".hvc-presets button");
    var get = function (k) { return box.querySelector('[data-hvc="' + k + '"]'); };
    var hvoBar = box.querySelector(".hvc-bar--hvo .hvc-bar-track span");
    var dieselBar = box.querySelector(".hvc-bar--diesel .hvc-bar-track span");
    var fmt = function (n) { return Math.round(n).toLocaleString("en-GB"); };
    var update = function () {
      var l = parseInt(range.value, 10) || 0;
      var diesel = l * 2.51 / 1000, hvo = diesel * 0.1, saved = diesel - hvo;
      out.textContent = fmt(l);
      get("diesel").textContent = diesel < 10 ? diesel.toFixed(1) : fmt(diesel);
      get("hvo").textContent = hvo < 10 ? hvo.toFixed(1) : fmt(hvo);
      get("saved").textContent = saved < 10 ? saved.toFixed(1) : fmt(saved);
      var w = Math.max(8, Math.sqrt(l / range.max) * 100);
      if (dieselBar) dieselBar.style.width = w + "%";
      if (hvoBar) hvoBar.style.width = (w / 10) + "%";
      range.style.setProperty("--fill", ((l - range.min) / (range.max - range.min) * 100) + "%");
      Array.prototype.forEach.call(presets, function (b) { b.setAttribute("aria-pressed", String(parseInt(b.getAttribute("data-l"), 10) === l)); });
    };
    range.addEventListener("input", update);
    Array.prototype.forEach.call(presets, function (b) {
      b.addEventListener("click", function () { range.value = b.getAttribute("data-l"); update(); });
    });
    update();
  });

  // ---------- HVO page: property cards flip over to explain each one ----------
  Array.prototype.forEach.call(document.querySelectorAll(".hvp"), function (btn) {
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      btn.classList.toggle("is-flipped", open);
    });
  });
  // ---------- HVO hero: keep the sun glow over the sun in the photo ----------
  // The photo is object-fit: cover, so work out where the sun (data-sun-x/y, 0-1 of the image)
  // lands in the box at this size, and put the glow there.
  Array.prototype.forEach.call(document.querySelectorAll("[data-hvsun]"), function (box) {
    var img = box.querySelector("img"), sun = box.querySelector(".hvs-sun");
    if (!img || !sun) return;
    var sx = parseFloat(box.getAttribute("data-sun-x")), sy = parseFloat(box.getAttribute("data-sun-y"));
    var place = function () {
      var bw = box.clientWidth, bh = box.clientHeight, iw = img.naturalWidth || 1671, ih = img.naturalHeight || 941;
      var s = Math.max(bw / iw, bh / ih), w = iw * s, h = ih * s;
      var pos = getComputedStyle(img).objectPosition.split(" ");
      var px = parseFloat(pos[0]) / 100, py = parseFloat(pos[1] || pos[0]) / 100;
      if (isNaN(px)) px = 0.5; if (isNaN(py)) py = 0.5;
      var ox = (bw - w) * px, oy = (bh - h) * py;
      sun.style.left = (ox + sx * w) + "px";
      sun.style.top = (oy + sy * h) + "px";
      sun.style.setProperty("--hvs-size", Math.round(Math.max(w, h) * 0.34) + "px");
    };
    place();
    if (!img.complete) img.addEventListener("load", place);
    window.addEventListener("resize", place);
  });
  // ---------- HVO hero: grass swaying in a light breeze ----------
  // Redraws the lower part of the photo on a canvas, one thin row at a time, nudging each row
  // sideways by a slow wave. The tips (higher up) move most, the roots (bottom) hardly at all.
  // Matches the photo's object-fit: cover framing; pauses off screen; off for reduced motion.
  Array.prototype.forEach.call(document.querySelectorAll("[data-hvsun]"), function (box) {
    var img = box.querySelector("img"), cv = box.querySelector("canvas.hvs-grass");
    if (!img || !cv || !cv.getContext) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { cv.style.display = "none"; return; }
    var ctx = cv.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var geo = null, running = false, visible = true, raf = 0, t0 = performance.now();
    var TOP = 0.5;            // grass layer starts half way down the photo box
    var AMP = 8;              // biggest sideways sway, in CSS pixels
    var size = function () {
      var bw = box.clientWidth, bh = box.clientHeight, iw = img.naturalWidth, ih = img.naturalHeight;
      if (!bw || !bh || !iw) { geo = null; return; }
      var s = Math.max(bw / iw, bh / ih);
      var pos = getComputedStyle(img).objectPosition.split(" ");
      var px = parseFloat(pos[0]) / 100, py = parseFloat(pos[1] || pos[0]) / 100;
      if (isNaN(px)) px = 0.5; if (isNaN(py)) py = 0.5;
      cv.width = Math.round(bw * dpr); cv.height = Math.round(bh * dpr);
      geo = { bw: bw, bh: bh, s: s, ox: (bw - iw * s) * px, oy: (bh - ih * s) * py, iw: iw, ih: ih };
    };
    var draw = function (now) {
      raf = 0;
      if (!geo || !running) return;
      var t = (now - t0) / 1000, g = geo, step = 2;     // rows of 2 CSS px
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, g.bw, g.bh);
      var y0 = Math.floor(g.bh * TOP);
      for (var y = y0; y < g.bh; y += step) {
        var k = (y - y0) / (g.bh - y0);                  // 0 at the top of the grass, 1 at the bottom
        var a = AMP * Math.pow(1 - k, 1.2);              // tips sway, roots stay put
        var off = a * (0.7 * Math.sin(t * 1.15 + y * 0.045) + 0.3 * Math.sin(t * 2.3 + y * 0.11 + 1.7));
        var sy = (y - g.oy) / g.s, sh = step / g.s;
        var sx = (0 - g.ox - off) / g.s, sw = g.bw / g.s;
        if (sx < 0) sx = 0; if (sx + sw > g.iw) sx = g.iw - sw;
        if (sy < 0 || sy + sh > g.ih) continue;
        ctx.drawImage(img, sx, sy, sw, sh, 0, y, g.bw, step + 0.5);
      }
      raf = requestAnimationFrame(draw);
    };
    var start = function () { if (!running && geo && visible) { running = true; raf = requestAnimationFrame(draw); } };
    var stop = function () { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; };
    var init = function () { size(); start(); };
    if (img.complete && img.naturalWidth) init(); else img.addEventListener("load", init);
    window.addEventListener("resize", function () { stop(); size(); start(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) start(); else stop(); }).observe(box);
    }
  });
  // ---------- Homepage "Why choose Xpress": the Xpress logo reveals the reasons ----------
  // Tied to the scroll. --wa (0-1): the logo forms over the reasons (fades in, grows).
  // --wo (0-1): it splits down the middle and the halves slide apart like doors, while each
  // reason rises in behind it (--wr per reason: the middle one first on desktop, top to bottom
  // when they're stacked). Scrolling back up closes it. Reduced motion: no logo, reasons shown.
  Array.prototype.forEach.call(document.querySelectorAll("[data-wx-reveal]"), function (stage) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var items = stage.querySelectorAll(".wx-list > li");
    var clamp = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
    var ease = function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
    var ticking = false;
    var update = function () {
      ticking = false;
      var r = stage.getBoundingClientRect(), vh = window.innerHeight || 800;
      // 0 when the stage's top enters the lower part of the screen, 1 when its middle is a bit above centre
      var p = clamp((vh * 0.92 - r.top) / (vh * 0.92 - (vh * 0.42 - r.height / 2)));
      var a = ease(clamp(p / 0.38)), o = ease(clamp((p - 0.38) / 0.52));
      stage.style.setProperty("--wa", a.toFixed(3));
      stage.style.setProperty("--wo", o.toFixed(3));
      var stacked = items.length > 1 && Math.abs(items[0].getBoundingClientRect().top - items[1].getBoundingClientRect().top) > 4;
      Array.prototype.forEach.call(items, function (li, k) {
        var order = stacked ? k : (k === 1 ? 0 : 1); // middle first, then both sides together
        li.style.setProperty("--wr", ease(clamp(o * 1.7 - order * 0.35)).toFixed(3));
      });
    };
    stage.classList.add("wx-live");
    var onScroll = function () { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  });
  // ---------- Apply page: "What would you like to do?" picker (tabs, arrow keys) ----------
  document.querySelectorAll('[data-apk]').forEach(function (wrap) {
    var tabs = Array.prototype.slice.call(wrap.querySelectorAll('.apk-tab'));
    function show(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) { panel.hidden = !on; if (on) { panel.classList.remove('apk-in'); void panel.offsetWidth; panel.classList.add('apk-in'); } }
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { show(t, false); });
      t.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') n = tabs[0];
        else if (e.key === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); show(n, true); }
      });
    });
  });
  // ---------- Locations hero: soft glowing, pulsing lights over the four office pins (and a
  // gentle twinkle on the network's end points). Positions are in the photo's own pixels and are
  // mapped onto the photo as it is shown (object-fit: cover), so they stay on the pins at any size.
  (function () {
    var photo = document.querySelector('.lch .crh-photo');
    var img = photo && photo.querySelector('img');
    if (!img) return;
    var IW = 1287, IH = 724;
    var pins = [[912, 262, 0], [1003, 376, 0.7], [1122, 525, 1.4], [1020, 628, 2.1]];
    var dots = [[1161, 245], [1218, 411], [718, 397], [868, 468], [999, 523], [447, 309], [275, 540], [426, 657]];
    var layer = document.createElement('div');
    layer.className = 'lcp-layer';
    layer.setAttribute('aria-hidden', 'true');
    var els = [];
    pins.forEach(function (p) { var s = document.createElement('span'); s.className = 'lcp-pin'; s.style.setProperty('--dl', p[2] + 's'); s.innerHTML = '<i></i><i></i><b></b>'; layer.appendChild(s); els.push([s, p[0], p[1]]); });
    dots.forEach(function (p, i) { var s = document.createElement('span'); s.className = 'lcp-dot'; s.style.setProperty('--dl', (i * 0.45) + 's'); layer.appendChild(s); els.push([s, p[0], p[1]]); });
    photo.appendChild(layer);
    function place() {
      var cw = photo.clientWidth, ch = photo.clientHeight; if (!cw || !ch) return;
      var s = Math.max(cw / IW, ch / IH);
      var pos = getComputedStyle(img).objectPosition.split(' ');
      var px = parseFloat(pos[0]) / 100, py = parseFloat(pos[1] || '50%') / 100;
      var ox = (cw - IW * s) * px, oy = (ch - IH * s) * py;
      layer.style.transformOrigin = getComputedStyle(img).transformOrigin;
      layer.style.setProperty('--k', Math.min(1.25, Math.max(0.55, s)));
      els.forEach(function (e) { e[0].style.left = (ox + e[1] * s) + 'px'; e[0].style.top = (oy + e[2] * s) + 'px'; });
    }
    place();
    if (!img.complete) img.addEventListener('load', place);
    window.addEventListener('resize', place);
  })();
  // ---------- Bulk Fuels quote card: sweeps across from the left into place when it scrolls into view.
  (function () {
    var card = document.querySelector(".why-quote .quote-card");
    if (!card || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    card.classList.add("qx-ready");
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { card.classList.add("qx-in"); io.disconnect(); }
    }, { threshold: 0.2 });
    io.observe(card);
  })();
  // ---------- Homepage devices (One point of contact): laptop then phone rise in when scrolled into view.
  (function () {
    var dev = document.querySelector("[data-opd]");
    if (!dev || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    dev.classList.add("rv-wait");
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { dev.classList.add("rv-go"); io.disconnect(); }
    }, { threshold: 0.2 });
    io.observe(dev);
  })();
  // ---------- Homepage phone: the call timer counts up while the section is on screen.
  (function () {
    var t = document.querySelector(".opd-ph-timer");
    if (!t) return;
    var s = 0, id = null;
    function tick() { s++; t.textContent = ("0" + Math.floor(s / 60)).slice(-2) + ":" + ("0" + (s % 60)).slice(-2); }
    if (!("IntersectionObserver" in window)) { id = setInterval(tick, 1000); return; }
    new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) { if (!id) id = setInterval(tick, 1000); } else if (id) { clearInterval(id); id = null; }
    }).observe(t);
  })();
  // ---------- Application sent: a short burst of brand-colour confetti (skipped for reduced motion).
  window.xpConfetti = function () {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var c = document.createElement("canvas"); c.className = "apf-confetti"; document.body.appendChild(c);
    var x = c.getContext("2d"), w = c.width = innerWidth, h = c.height = innerHeight, cols = ["#9e3ffd", "#bd08cb", "#791fc8", "#f3b8ff", "#ff7ae6"], ps = [];
    for (var i = 0; i < 140; i++) ps.push({ x: w / 2 + (Math.random() - 0.5) * 120, y: h * 0.45, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 13 - 4, s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: cols[i % cols.length] });
    var t0 = performance.now();
    (function f(t) {
      var k = (t - t0) / 1800; x.clearRect(0, 0, w, h);
      ps.forEach(function (p) { p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.globalAlpha = Math.max(0, 1 - k); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
      if (k < 1) requestAnimationFrame(f); else c.remove();
    })(t0);
  };
  // ---------- Xpress Connect "What you can do": tabs that cycle every few seconds (pause on hover or focus;
  // a click stops the cycling), arrow keys move between tabs. Each panel replays its animation when shown.
  (function () {
    var wrap = document.querySelector("[data-cxt]");
    if (!wrap) return;
    var tabs = [].slice.call(wrap.querySelectorAll(".cxt-tab")), panels = [].slice.call(wrap.querySelectorAll(".cxt-panel"));
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches, dwell = 6000, cur = 0, timer = null, started = 0, left = dwell, stopped = reduce;
    wrap.style.setProperty("--cxt-t", dwell / 1000 + "s");
    function show(i, focus) {
      cur = (i + tabs.length) % tabs.length;
      tabs.forEach(function (t, n) { var on = n === cur; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });
      panels.forEach(function (p, n) { p.hidden = n !== cur; p.classList.remove("is-on"); });
      void panels[cur].offsetWidth; panels[cur].classList.add("is-on");
      var bar = tabs[cur].querySelector(".cxt-bar i"); if (bar) { bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = ""; }
      if (focus) tabs[cur].focus();
      left = dwell; arm();
    }
    function arm() { clearTimeout(timer); if (stopped || wrap.classList.contains("is-paused")) return; started = Date.now(); timer = setTimeout(function () { show(cur + 1); }, left); }
    function pause() { if (stopped) return; wrap.classList.add("is-paused"); clearTimeout(timer); left = Math.max(400, left - (Date.now() - started)); }
    function resume() { if (stopped) return; wrap.classList.remove("is-paused"); arm(); }
    tabs.forEach(function (t, n) {
      t.addEventListener("click", function () { stopped = true; wrap.classList.add("is-stopped"); clearTimeout(timer); show(n); });
      t.addEventListener("keydown", function (e) {
        var k = e.key; if (k === "ArrowDown" || k === "ArrowRight") { e.preventDefault(); show(cur + 1, true); } else if (k === "ArrowUp" || k === "ArrowLeft") { e.preventDefault(); show(cur - 1, true); }
      });
    });
    wrap.addEventListener("mouseenter", pause); wrap.addEventListener("mouseleave", resume);
    wrap.addEventListener("focusin", pause); wrap.addEventListener("focusout", resume);
    if (reduce) wrap.classList.add("is-stopped");
    if ("IntersectionObserver" in window) {
      var seen = false;
      new IntersectionObserver(function (e) { if (e[0].isIntersecting && !seen) { seen = true; show(0); } else if (!e[0].isIntersecting && seen) { clearTimeout(timer); } else if (e[0].isIntersecting) { arm(); } }, { threshold: 0.35 }).observe(wrap);
      show(0); clearTimeout(timer);
    } else show(0);
  })();
  // ---------- AdBlue hero: size the cap effects (.ab-fx) to the photo as drawn (object-fit: cover and its
  // object-position), so the glow and sheen sit on the blue cap at every width.
  (function () {
    var fx = document.querySelector("[data-abfx]");
    if (!fx) return;
    var img = fx.parentNode.querySelector("img");
    function place() {
      var nw = img.naturalWidth, nh = img.naturalHeight; if (!nw) return;
      var w = img.offsetWidth, h = img.offsetHeight, s = Math.max(w / nw, h / nh), dw = nw * s, dh = nh * s;
      var pos = getComputedStyle(img).objectPosition.split(" "), px = parseFloat(pos[0]) / 100, py = parseFloat(pos[1] || "50%") / 100;
      if (isNaN(px)) px = 0.5; if (isNaN(py)) py = 0.5;
      fx.style.left = img.offsetLeft + (w - dw) * px + "px"; fx.style.top = img.offsetTop + (h - dh) * py + "px";
      fx.style.width = dw + "px"; fx.style.height = dh + "px";
    }
    if (img.complete) place(); else img.addEventListener("load", place);
    window.addEventListener("resize", place);
    if ("ResizeObserver" in window) new ResizeObserver(place).observe(img);
  })();
  // ---------- Xpress Connect hero: the laptop stays shut until it is well into view, then opens;
  // the floating panels drift out from behind it once it has opened.
  (function () {
    var lap = document.querySelector('.cxh-stage .cxl');
    if (!lap || !('IntersectionObserver' in window)) return;
    var stage = lap.closest('.cxh-stage');
    lap.classList.add('cxl-wait');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.disconnect();
        lap.classList.remove('cxl-wait'); stage.classList.add('is-open');
      });
    }, { threshold: 0.55 });
    io.observe(lap);
  })();
  // ---------- Xpress Connect: the phone in "Your fuel, at your fingertips." follows the scroll.
  // --pp runs 0 -> 1 as the section comes up the screen: first half slides it in from the left,
  // second half brings it up close.
  (function () {
    var ph = document.querySelector('.cxp-shot');
    if (!ph || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    var box = ph.closest('.cxg-wide') || ph.parentNode;
    function upd() {
      var r = box.getBoundingClientRect(), vh = window.innerHeight || 800;
      var start = vh, end = vh * 0.18;
      var p = (start - r.top) / (start - end);
      p = Math.max(0, Math.min(1, p));
      ph.style.setProperty('--pp', p.toFixed(3));
    }
    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();
    window.__cxpUpdate = upd;
  })();

  // ---------- Pause / play for looping videos (homepage hero, About partnership) ----------
  Array.prototype.forEach.call(document.querySelectorAll("[data-vid-toggle]"), function (btn) {
    var video = btn.parentElement.querySelector("video") || (btn.closest("section") && btn.closest("section").querySelector("video"));
    if (!video) return;
    var sync = function () {
      var paused = video.paused;
      btn.setAttribute("aria-pressed", paused ? "true" : "false");
      btn.setAttribute("aria-label", paused ? "Play the video" : "Pause the video");
    };
    btn.addEventListener("click", function () {
      if (video.paused) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
      else video.pause();
    });
    video.addEventListener("play", sync);
    video.addEventListener("pause", sync);
    sync();
  });

  // ---------- Xpress Connect: product bar, three steps, FAQs ----------
  (function () {
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Product bar: slides in under the (compact) header once the hero is passed; the link for the
    // section in view is marked. Its top follows the header's real height as the logo shrinks.
    var bar = document.querySelector("[data-cxn]"), hero = document.getElementById("overview");
    if (bar && hero) {
      var links = [].slice.call(bar.querySelectorAll(".cxn-links a"));
      var targets = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
      var ticking = false;
      var update = function () {
        ticking = false;
        var h = header ? header.getBoundingClientRect().height : 0;
        document.documentElement.style.setProperty("--cxn-top", Math.round(h) + "px");
        var on = hero.getBoundingClientRect().bottom < h + 120;
        bar.classList.toggle("is-on", on);
        var line = h + 140, cur = -1;
        targets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top <= line) cur = i; });
        links.forEach(function (a, i) { a.classList.toggle("is-current", i === cur); if (i === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      };
      var request = function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
      window.addEventListener("scroll", request, { passive: true });
      window.addEventListener("resize", request);
      update();
    }

    // Three steps: the line draws across and each step lights up in turn, once, when scrolled to.
    var steps = document.querySelector(".cxs3");
    if (steps) {
      if (reduce || !("IntersectionObserver" in window)) steps.classList.add("is-in");
      else new IntersectionObserver(function (e, obs) { if (e[0].isIntersecting) { steps.classList.add("is-in"); obs.disconnect(); } }, { threshold: 0.35 }).observe(steps);
    }

    // FAQs: one answer open at a time, opening and closing smoothly.
    var faq = document.querySelector("[data-cxq]");
    if (faq) {
      var qs = [].slice.call(faq.querySelectorAll(".cxq-q"));
      var set = function (q, open) { q.setAttribute("aria-expanded", open); document.getElementById(q.getAttribute("aria-controls")).classList.toggle("is-open", open); };
      qs.forEach(function (q) {
        q.addEventListener("click", function () {
          var open = q.getAttribute("aria-expanded") !== "true";
          qs.forEach(function (o) { if (o !== q) set(o, false); });
          set(q, open);
        });
      });
      faq.classList.add("is-ready");
    }
  })();

  // ---------- Locations: office cards slide in from the left, one by one, then the belt moves ----------
  (function () {
    const belt = document.querySelector(".lcb");
    if (!belt || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    belt.querySelectorAll(".lcb-card").forEach(function (c, i) { c.style.setProperty("--i", i); });
    belt.classList.add("lcb--wait");   // belt held still and cards hidden until it scrolls into view
    new IntersectionObserver(function (entries, obs) {
      if (!entries[0].isIntersecting) return;
      obs.disconnect();
      belt.classList.add("lcb--in");
      const visible = Math.min(belt.querySelectorAll(".lcb-card").length, Math.ceil(belt.clientWidth / 300) + 1);
      setTimeout(function () { belt.classList.remove("lcb--wait"); }, 750 + visible * 140);
    }, { threshold: 0.35 }).observe(belt);
  })();
  // ---------- Footer year ----------
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();

/* ---------- Apply hero: the self-filling form cycles through the four applications ----------
   The CSS loop (11s) types, picks, sends and shows the note; at the end of each loop,
   while the fields are empty, the words switch to the next form. */
(function () {
  var vis = document.querySelector("[data-aph-cycle]");
  if (!vis || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var toast = vis.querySelector(".aph-toast");
  var el = {};
  vis.querySelectorAll("[data-aph]").forEach(function (n) { el[n.getAttribute("data-aph")] = n; });
  // chips: the picked option is always the last chip (c3), so its animation stays in step
  var steps = [
    { title: "Fuel Card Application", l1: "Company name", v1: "Your Company Ltd", l2: "How many fuel cards?", v2: "24",
      l3: "Networks", chips: ["Esso", "Texaco", "Shell"], check: true, submit: "Submit application", toast: "Application sent" },
    { title: "Credit Application", l1: "Business name", v1: "Your Company Ltd", l2: "Monthly fuel spend (\u00a3)", v2: "12,500",
      l3: "Product", chips: [null, "Fuel Cards", "Bulk Fuel Deliveries"], check: false, submit: "Submit application", toast: "Credit application sent" },
    { title: "Refer a Friend", l1: "Your company name", v1: "Your Company Ltd", l2: "Their company name", v2: "Their Company Ltd",
      l3: "Their full name", v3: "Sam Smith", check: false, submit: "Send referral", toast: "Referral sent" },
    { title: "RDCO Form", l1: "Company name", v1: "Your Company Ltd", l2: "RDCO usage code", v2: "3. Agricultural use",
      l3: "Fuel", chips: [null, "Kerosene", "Gas oil (red diesel)"], check: false, submit: "Send declaration", toast: "RDCO form sent" }
  ];
  var i = 0;
  function show(s) {
    ["title", "l1", "v1", "l2", "v2", "l3", "submit", "toast"].forEach(function (k) { el[k].textContent = s[k]; });
    var chips = !!s.chips;
    el.chips.hidden = !chips;
    el.in3.hidden = chips;
    if (chips) {
      ["c1", "c2", "c3"].forEach(function (k, j) {
        el[k].hidden = !s.chips[j];
        el[k].textContent = s.chips[j] || "";
      });
    } else {
      el.v3.textContent = s.v3;
    }
    el.check.classList.toggle("is-off", !s.check);
    vis.querySelectorAll(".aph-scene").forEach(function (sc) { sc.classList.toggle("is-on", sc.getAttribute("data-scene") === String(i)); });
    vis.classList.remove("is-swap");
    void vis.offsetWidth;
    vis.classList.add("is-swap");
  }
  toast.addEventListener("animationiteration", function () {
    i = (i + 1) % steps.length;
    show(steps[i]);
  });
})();
