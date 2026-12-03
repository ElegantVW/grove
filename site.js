// Grove site: start at the shelf, climb at will.
(function () {
  "use strict";
  // Arm the rise effect only when JS runs (no-JS keeps content visible).
  document.documentElement.classList.add("fx");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Page reads top-down: splash, fire, glass, house, grove (resume card),
  // hire, worlds, then the cellar. No auto-jump anywhere.
  // Ember-rise chapters as they enter. Threshold is 0 on purpose:
  // ratios are relative to the *element*, and #house is ~13k px tall —
  // it can never reach a fractional threshold on a normal viewport,
  // which left it invisible forever. Any pixel in view rises it.
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add("risen");
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0, rootMargin: "0px 0px -5% 0px" });
  document.querySelectorAll(".chapter,.splash").forEach(function (el) {
    io.observe(el);
  });
  // Safety net: if the observer never fires (odd viewport, old engine),
  // content must still appear. Visibility is never gated on animation.
  setTimeout(function () {
    document.querySelectorAll(".chapter,.splash").forEach(function (el) {
      el.classList.add("risen");
    });
  }, 2000);
  // Index highlight + sliding lamp.
  var indexBar = document.querySelector(".index");
  var track = document.querySelector(".index-track") || indexBar;
  var links = Array.prototype.slice.call(document.querySelectorAll(".index a"));
  var byLayer = {};
  links.forEach(function (a) {
    var layer = a.getAttribute("data-layer");
    if (!layer || byLayer[layer]) return;
    byLayer[layer] = a;
  });
  var lamp = null;
  if (track) {
    lamp = document.createElement("span");
    lamp.className = "index-lamp";
    lamp.setAttribute("aria-hidden", "true");
    track.insertBefore(lamp, track.firstChild);
  }
  function placeLamp(a) {
    if (!lamp || !track) return;
    if (!a) {
      lamp.style.opacity = "0";
      return;
    }
    lamp.style.opacity = "1";
    lamp.style.width = a.offsetWidth + "px";
    lamp.style.height = a.offsetHeight + "px";
    lamp.style.transform = "translate(" + a.offsetLeft + "px, " + a.offsetTop + "px)";
    var left = a.offsetLeft;
    var right = left + a.offsetWidth;
    var viewL = track.scrollLeft;
    var viewR = viewL + track.clientWidth;
    var next = viewL;
    if (left < viewL + 8) next = Math.max(0, left - 12);
    else if (right > viewR - 8) next = right - track.clientWidth + 12;
    if (next !== viewL && track.scrollTo) {
      track.scrollTo({ left: next, behavior: reduceMotion ? "auto" : "smooth" });
    }
  }
  function setActive(a) {
    links.forEach(function (l) { l.classList.remove("active"); });
    if (a) a.classList.add("active");
    placeLamp(a);
  }
  var layers = ["top", "shelf", "fire", "glass", "house", "book", "grove", "hire", "worlds", "sponsor", "install", "faq", "law"];
  var spyQueued = false;
  // The mark is the last indexed block whose top has crossed the line.
  // Book is a short card inside the tall house chapter; waiting for the
  // line to sit inside that card meant the pill almost never came on.
  function spy() {
    spyQueued = false;
    var y = window.innerHeight * 0.34;
    var best = null;
    var bestTop = -Infinity;
    layers.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el || !byLayer[id]) return;
      var top = el.getBoundingClientRect().top;
      if (top <= y && top > bestTop) {
        bestTop = top;
        best = id;
      }
    });
    setActive(best ? byLayer[best] : null);
  }
  function queueSpy() {
    if (spyQueued) return;
    spyQueued = true;
    requestAnimationFrame(spy);
  }
  window.addEventListener("scroll", queueSpy, { passive: true });
  window.addEventListener("resize", queueSpy);
  queueSpy();
  if (document.querySelector("header.grove-open") && !reduceMotion) tearOpen();

  // Three beats: the pink screen opens, the shelf turns once, the grove mark opens.
  function tearOpen() {
    var header = document.querySelector("header.grove-open");
    if (header) header.classList.add("grove-play");
    var tiles = document.querySelectorAll("#shelf .tile");
    var list = [];
    for (var i = 0; i < tiles.length; i++) {
      var sig = tiles[i].querySelector(".sigil");
      if (sig) list.push({ sig: sig, tile: tiles[i] });
    }
    for (var g = 0; g < list.length; g++) {
      if (list[g].tile.getAttribute("href") === "#grove") {
        list.unshift(list.splice(g, 1)[0]);
        break;
      }
    }
    var ring = document.createElement("div");
    ring.id = "grove-ring";
    ring.setAttribute("aria-hidden", "true");
    var wheel = document.createElement("div");
    wheel.className = "ouro-wheel";
    var hero = header ? header.querySelector(".hero-sigil") : null;
    var seats = [];
    for (var k = 0; k < list.length; k++) {
      var seat = document.createElement("div");
      seat.className = "ouro-seat" + (k === 0 ? " is-head" : "");
      var face = document.createElement("div");
      face.className = "ouro-face";
      if (k === 0 && hero) {
        face.appendChild(hero.cloneNode(true));
      } else {
        var color = list[k].tile.style.getPropertyValue("--app");
        if (color) seat.style.setProperty("--app", color.trim());
        face.appendChild(list[k].sig.cloneNode(true));
      }
      seat.appendChild(face);
      wheel.appendChild(seat);
      seats.push(seat);
    }
    ring.appendChild(wheel);
    document.body.appendChild(ring);

    var radius = Math.round(Math.min(window.innerWidth, window.innerHeight) * 0.34);
    var px = radius < 190 ? 11 : radius < 280 ? 14 : 16;
    for (var s = 0; s < seats.length; s++) {
      var node = seats[s].querySelector(".sigil");
      if (!node) continue;
      if (s === 0 && hero) {
        var hs = window.getComputedStyle(hero);
        node.style.fontSize = hs.fontSize;
        node.style.lineHeight = hs.lineHeight;
        node.style.color = hs.color;
      } else {
        node.style.fontSize = px + "px";
      }
    }
    // Grove ends on the splash sigil. It only travels halfway there,
    // at the same pace as the old full turn.
    function heroCenter() {
      if (!hero) return null;
      var hr = hero.getBoundingClientRect();
      if (!hr.width && !hr.height) return null;
      return { x: hr.left + hr.width / 2, y: hr.top + hr.height / 2 };
    }
    var anchor = heroCenter();
    function place() {
      var n = seats.length;
      var hx = anchor ? anchor.x : window.innerWidth / 2;
      var hy = anchor ? anchor.y : window.innerHeight / 2 - radius;
      var fit = Math.floor((window.innerHeight - hy - 36) / 2);
      var rad = fit > 80 ? Math.min(radius, fit) : radius;
      var cx = hx;
      var cy = hy + rad;
      wheel.style.transformOrigin = cx + "px " + cy + "px";
      for (var i = 0; i < n; i++) {
        var ang = (i / n) * Math.PI * 2;
        var el = seats[i];
        var x = Math.sin(ang) * rad;
        var y = -Math.cos(ang) * rad;
        el.style.left = (cx + x - el.offsetWidth / 2) + "px";
        el.style.top = (cy + y - el.offsetHeight / 2) + "px";
      }
    }
    place();
    if (anchor && seats[0]) {
      var sig = seats[0].querySelector(".sigil");
      var sr = sig.getBoundingClientRect();
      var again = heroCenter();
      if (again) {
        anchor.x += again.x - (sr.left + sr.width / 2);
        anchor.y += again.y - (sr.top + sr.height / 2);
        place();
      }
    }
    wheel.style.transform = "rotate(180deg)";
    var faces = wheel.querySelectorAll(".ouro-face");
    for (var f = 0; f < faces.length; f++) faces[f].style.transform = "rotate(-180deg)";

    var gate = document.createElement("div");
    gate.id = "grove-gate";
    gate.setAttribute("aria-hidden", "true");
    gate.innerHTML = '<div class="gate-half gate-top"></div><div class="gate-half gate-bottom"></div>';
    document.body.appendChild(gate);

    var openAt = 560;
    var spinMs = 2100;
    window.setTimeout(function () {
      if (gate.parentNode) gate.parentNode.removeChild(gate);
      wheel.classList.add("ouro-spin");
    }, openAt);
    window.setTimeout(function () {
      ring.classList.add("ouro-out");
      if (header) header.classList.add("shown");
      window.setTimeout(function () {
        if (ring.parentNode) ring.parentNode.removeChild(ring);
      }, 520);
    }, openAt + spinMs);
    window.setTimeout(function () {
      if (header) header.classList.add("shown");
      if (gate.parentNode) gate.parentNode.removeChild(gate);
      if (ring.parentNode) ring.parentNode.removeChild(ring);
    }, 4200);
  }
  // Up button: appears once the splash scrolls away.
  var up = document.getElementById("up");
  if (up) {
    function onScroll() {
      up.hidden = window.scrollY < window.innerHeight;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    up.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    onScroll();
  }
  // Clips: pause offscreen, honor reduced motion.
  var clips = Array.prototype.slice.call(document.querySelectorAll("video.clip"));
  if (reduceMotion) {
    clips.forEach(function (v) { v.pause(); v.removeAttribute("autoplay"); v.setAttribute("controls", ""); });
  } else if ("IntersectionObserver" in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.play().catch(function () {}); }
        else { e.target.pause(); }
      });
    }, { threshold: 0.25 });
    clips.forEach(function (v) { vio.observe(v); });
  }
  // Glitch titles + outer-space starfield.
  document.querySelectorAll("main .chapter h2").forEach(function (h) {
    h.setAttribute("data-text", h.textContent);
  });
  var sky = document.getElementById("stars");
  if (sky && sky.getContext) {
    var cx = sky.getContext("2d");
    var palette = ["#D4B4E8", "#E8A0B4", "#8EC4C8", "#F0D8A0", "#B08CC8", "#8FBF9A", "#E8C070", "#F0E4EE"];
    var stars = [], W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    function seed() {
      W = window.innerWidth; H = window.innerHeight;
      sky.width = W * dpr; sky.height = H * dpr;
      sky.style.width = W + "px"; sky.style.height = H + "px";
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = [];
      var n = Math.floor((W * H) / 9000);
      for (var i = 0; i < n; i++) {
        stars.push({
          x: Math.random() * W, y: Math.random() * H,
          r: Math.random() < 0.85 ? 1 : 2,
          c: palette[(Math.random() * palette.length) | 0],
          base: 0.25 + Math.random() * 0.45,
          amp: 0.15 + Math.random() * 0.3,
          sp: 0.4 + Math.random() * 1.4,
          ph: Math.random() * 6.28
        });
      }
    }
    seed();
    window.addEventListener("resize", seed);
    if (reduceMotion) {
      // one static frame: space, but make it sit still
      stars.forEach(function (s) {
        cx.globalAlpha = s.base; cx.fillStyle = s.c;
        cx.fillRect(s.x, s.y, s.r, s.r);
      });
      cx.globalAlpha = 1;
    } else {
      var blip = null, blipLeft = 0;
      var sweep = null;       // {y, h, vy} scanline band sweeping down
      var nextSweep = 4 + Math.random() * 5;
      var shifts = [];        // [{y, h, dx, left}] row-shift slices
      var nextShift = 2 + Math.random() * 4;
      var flashLeft = 0;      // full-frame burst lift
      var nextFlash = 9 + Math.random() * 8;
      var last = 0;
      function drawStar(s, dx, color, alpha) {
        cx.globalAlpha = alpha; cx.fillStyle = color || s.c;
        cx.fillRect(s.x + (dx || 0), s.y, s.r, s.r);
      }
      (function tick(t) {
        var dt = Math.min((t - last) / 1000 || 0.016, 0.1);
        last = t;
        var time = t / 1000;
        cx.clearRect(0, 0, W, H);
        stars.forEach(function (s) {
          drawStar(s, 0, null, s.base + s.amp * Math.sin(time * s.sp + s.ph));
        });
        // --- glitch blip: one star flashes wrong for a few frames
        if (blipLeft <= 0 && Math.random() < 0.02) {
          blip = stars[(Math.random() * stars.length) | 0];
          blipLeft = 3;
        }
        if (blip && blipLeft > 0) {
          drawStar(blip, 2, "#FFFFFF", 0.95);
          drawStar(blip, -2, "#8EC4C8", 0.5);
          blipLeft--;
        }
        // --- scanline sweep: palette band with RGB-split stars inside
        nextSweep -= dt;
        if (!sweep && nextSweep <= 0) {
          sweep = { y: -60, h: 30 + Math.random() * 50, vy: H / 0.9 };
          nextSweep = 5 + Math.random() * 7;
        }
        if (sweep) {
          sweep.y += sweep.vy * dt;
          if (sweep.y > H + 60) { sweep = null; }
          else {
            cx.globalAlpha = 0.06; cx.fillStyle = "#B08CC8";
            cx.fillRect(0, sweep.y, W, sweep.h);
            cx.globalAlpha = 1;
            stars.forEach(function (s) {
              if (s.y >= sweep.y && s.y <= sweep.y + sweep.h) {
                drawStar(s, 3, "#8EC4C8", 0.7);
                drawStar(s, -3, "#E8A0B4", 0.7);
              }
            });
          }
        }
        // --- row-shift slices: a few rows jump sideways, briefly
        nextShift -= dt;
        if (nextShift <= 0) {
          shifts = [];
          var rows = 2 + ((Math.random() * 3) | 0);
          for (var i = 0; i < rows; i++) {
            shifts.push({
              y: Math.random() * H, h: 6 + Math.random() * 10,
              dx: (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 8),
              left: 4 + ((Math.random() * 4) | 0)
            });
          }
          nextShift = 3 + Math.random() * 5;
        }
        shifts = shifts.filter(function (r) { return r.left > 0; });
        shifts.forEach(function (r) {
          r.left--;
          stars.forEach(function (s) {
            if (s.y >= r.y && s.y <= r.y + r.h) drawStar(s, r.dx, "#F0E4EE", 0.35);
          });
        });
        // --- burst lift: whole sky breathes light for 2 frames
        nextFlash -= dt;
        if (nextFlash <= 0) { flashLeft = 2; nextFlash = 9 + Math.random() * 9; }
        if (flashLeft > 0) {
          cx.globalAlpha = 0.045; cx.fillStyle = "#F0E4EE";
          cx.fillRect(0, 0, W, H);
          flashLeft--;
        }
        cx.globalAlpha = 1;
        requestAnimationFrame(tick);
      })(0);
    }
  }
})();
