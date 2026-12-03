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
  function spy() {
    spyQueued = false;
    var y = window.innerHeight * 0.34;
    var best = null;
    var bestH = Infinity;
    layers.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var r = el.getBoundingClientRect();
      if (r.top <= y && r.bottom >= y && r.height < bestH && byLayer[id]) {
        bestH = r.height;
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

  function tearOpen() {
    var canvas = document.createElement("canvas");
    canvas.id = "grove-gate";
    canvas.setAttribute("aria-hidden", "true");
    var gl = canvas.getContext("webgl", { alpha: false, antialias: false });
    if (!gl) return;
    var vsSrc = "attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.0,1.0);}";
    var fsSrc = [
      "precision mediump float;",
      "uniform vec2 uRes;uniform float uTime;uniform float uP;",
      "float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
      "float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0);return length(pa-ba*h);}",
      "void main(){",
      "vec2 uv=(gl_FragCoord.xy-0.5*uRes)/min(uRes.x,uRes.y);",
      "float bar=smoothstep(0.08,0.30,uP);",
      "float arms=smoothstep(0.32,0.62,uP);",
      "float bloom=smoothstep(0.72,0.98,uP);",
      "float d=seg(uv,vec2(-0.72*bar,0.0),vec2(0.72*bar,0.0));",
      "d=min(d,seg(uv,vec2(0.0,-0.34*arms),vec2(0.0,0.34*arms)));",
      "float reach=0.62*arms;",
      "d=min(d,seg(uv,vec2(0.0),vec2(-reach,reach*0.78)));",
      "d=min(d,seg(uv,vec2(0.0),vec2(reach,reach*0.78)));",
      "d=min(d,seg(uv,vec2(0.0),vec2(-reach,-reach*0.78)));",
      "d=min(d,seg(uv,vec2(0.0),vec2(reach,-reach*0.78)));",
      "float glow=exp(-d*mix(70.0,6.0,bloom))*mix(1.6,7.5,bloom);",
      "vec2 cell=floor(gl_FragCoord.xy/2.5);",
      "float h=hash(cell);",
      "float star=step(0.988,h)*(0.35+0.65*sin(uTime*1.7+h*30.0));",
      "vec3 night=vec3(0.043,0.031,0.043);",
      "vec3 light=mix(vec3(0.910,0.627,0.706),vec3(0.831,0.706,0.910),0.62);",
      "vec3 col=night+vec3(star);",
      "col+=light*glow;",
      "col=mix(col,vec3(0.97,0.93,0.98),clamp(bloom*glow*0.55,0.0,1.0));",
      "gl_FragColor=vec4(col,1.0);",
      "}"
    ].join("");
    function shader(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
      return s;
    }
    var vs = shader(gl.VERTEX_SHADER, vsSrc);
    var fs = shader(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, "aPos");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var uRes = gl.getUniformLocation(prog, "uRes");
    var uTime = gl.getUniformLocation(prog, "uTime");
    var uP = gl.getUniformLocation(prog, "uP");
    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    size();
    window.addEventListener("resize", size);
    document.body.appendChild(canvas);
    document.documentElement.classList.add("grove-play");
    var t0 = performance.now();
    var dur = 5200;
    function frame(now) {
      var t = now - t0;
      var p = Math.min(1, t / dur);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, t / 1000);
      gl.uniform1f(uP, p);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (p > 0.86) canvas.style.opacity = String(1 - (p - 0.86) / 0.14);
      if (p < 1) requestAnimationFrame(frame);
      else finish();
    }
    function finish() {
      window.removeEventListener("resize", size);
      document.documentElement.classList.add("grove-done");
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }
    requestAnimationFrame(frame);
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
