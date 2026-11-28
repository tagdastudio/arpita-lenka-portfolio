/* ══════════════════════════════════════════════════════════════
   Arpita Lenka — Run of Show · motion engine
   Laws: L1–L7 of gsap-craft. One proxy → many outputs;
   scroll picks state, time plays it; scrub geometry only;
   interrupt from current values; sticky owns scroll; no
   globalTimeline; every factory returns a kill().
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  if (typeof gsap === "undefined") {                               // G12: never trap content behind the gate
    var pre = document.querySelector("[data-preload]");
    if (pre && pre.parentNode) pre.parentNode.removeChild(pre);
    document.documentElement.classList.remove("is-loading");
    Array.prototype.forEach.call(document.querySelectorAll("[data-reveal],[data-fade-load]"), function (el) {
      el.style.visibility = "visible";
      el.style.opacity = "1";
    });
    return;
  }

  var hasST = typeof ScrollTrigger !== "undefined";
  var hasSplit = typeof SplitText !== "undefined";
  var hasEase = typeof CustomEase !== "undefined";
  if (hasST) gsap.registerPlugin(ScrollTrigger);
  if (hasSplit) gsap.registerPlugin(SplitText);
  if (hasEase) {
    CustomEase.create("anm.out", "M0,0 C0.3,0.9 0.1,1 1,1");
    CustomEase.create("anm.inOut", "M0,0 C0.7,0 0.16,1 1,1");
  }
  var EASE_OUT = hasEase ? "anm.out" : "expo.out";
  var EASE_INOUT = hasEase ? "anm.inOut" : "expo.inOut";

  var MQ_MOTION = "(prefers-reduced-motion: no-preference)";
  var MQ_REDUCE = "(prefers-reduced-motion: reduce)";
  var MQ_FINE = "(hover: hover) and (pointer: fine)";
  var MQ_DESK = "(min-width: 900px)";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };
  var num = function (v, d) { var n = parseFloat(v); return Number.isFinite(n) ? n : d; };

  function listeners() {
    var ac = new AbortController();
    return {
      on: function (t, e, f, o) { t.addEventListener(e, f, Object.assign({}, o, { signal: ac.signal })); },
      abort: function () { ac.abort(); }
    };
  }

  function onWidthResize(on, fn, ms) {
    var w = window.innerWidth, t = null;
    on(window, "resize", function () {
      clearTimeout(t);
      t = setTimeout(function () {
        if (window.innerWidth !== w) { w = window.innerWidth; fn(); }
      }, ms || 160);
    });
    return function () { clearTimeout(t); };
  }

  function fineNow() { return window.matchMedia(MQ_FINE).matches; }
  function reduceNow() { return window.matchMedia(MQ_REDUCE).matches; }

  // One gate for the opening cue: anything that should play after the preloader
  // curtain clears waits here, or fires at once when the preloader is skipped.
  var showReady = (function () {
    var done = false, waiters = [];
    return {
      wait: function (cb) { if (done) cb(); else waiters.push(cb); },
      fire: function () {
        if (done) return;
        done = true;
        var q = waiters.slice();
        waiters = [];
        q.forEach(function (cb) { try { cb(); } catch (e) {} });
      }
    };
  })();

  /* ── colour helpers (linear-light lerp, one writer) ───────── */
  function hexToRgb(hex) {
    var h = hex.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function gam(c) { return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }
  function toHex(rgb) {
    return "#" + rgb.map(function (c) {
      var v = Math.round(clamp(gam(c), 0, 1) * 255).toString(16);
      return v.length === 1 ? "0" + v : v;
    }).join("").toUpperCase();
  }
  function rgbaInk(rgb, a) {
    var s = rgb.map(function (c) { return Math.round(clamp(gam(c), 0, 1) * 255); });
    return "rgba(" + s[0] + ", " + s[1] + ", " + s[2] + ", " + a + ")";
  }

  /* ══ 1 · ZONE ENGINE (color-shift, sum-of-boundaries) ═══════ */
  function zoneEngine() {
    var zones = $$("[data-zone]");
    if (!zones.length || !hasST) return { kill: function () {} };
    var root = document.documentElement;
    var pal = zones.map(function (z) {
      return {
        bg: hexToRgb(z.dataset.bg).map(lin),
        ink: hexToRgb(z.dataset.ink).map(lin),
        muted: hexToRgb(z.dataset.muted).map(lin),
        accent: hexToRgb(z.dataset.accent).map(lin)
      };
    });
    var seam = pal.map(function () { return 0; });
    var lastKey = "";

    function mix(a, b, p) {
      return a.map(function (c, i) { return c + (b[i] - c) * p; });
    }
    function lum(c) { return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
    function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
    function write(bg, ink, muted, accent) {
      var key = toHex(bg) + toHex(ink) + toHex(muted) + toHex(accent);
      if (key === lastKey) return;                                  // G11: write only on change
      lastKey = key;
      root.style.setProperty("--bg", toHex(bg));
      root.style.setProperty("--ink", toHex(ink));
      root.style.setProperty("--muted", toHex(muted));
      root.style.setProperty("--accent", toHex(accent));
      root.style.setProperty("--hairline", rgbaInk(ink, 0.18));
    }

    // Lighting constants for ink-flipping seams (DESIGN.md · The Crossfade Rule)
    var CREAM = [lin(243), lin(238), lin(223)];
    var CREAM_MUTED = [lin(140), lin(148), lin(128)];
    function contrast(a, b) {
      var la = lum(a), lb = lum(b);
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    }

    function render() {
      var k = 0;
      for (var i = 1; i < seam.length; i++) if (seam[i] > 0.001) k = i;
      var a = pal[Math.max(0, k - 1)];
      var b = pal[k];
      var p = k === 0 ? 1 : clamp(seam[k], 0, 1);

      var lightA = lum(a.ink) > 0.35, lightB = lum(b.ink) > 0.35;
      var darkA = lum(a.ink) < 0.25, darkB = lum(b.ink) < 0.25;
      var sameSide = (lightA && lightB) || (darkA && darkB);
      // shaped ground: transits the midtones quickly, settles slowly
      var g = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      var bg = mix(a.bg, b.bg, g);

      if (sameSide) {                                               // same ink family: shift the wash
        write(bg, mix(a.ink, b.ink, p), mix(a.muted, b.muted, p), mix(a.accent, b.accent, p));
        return;
      }
      // Opposite ink families: the ground morphs continuously; the ink holds the
      // highest-contrast option and switches at the crossing — one clean flip.
      var cA = contrast(bg, a.ink), cB = contrast(bg, b.ink), cC = contrast(bg, CREAM);
      var ink, muted;
      if (cA >= cB && cA >= cC) { ink = a.ink; muted = a.muted; }
      else if (cB >= cC) { ink = b.ink; muted = b.muted; }
      else { ink = CREAM; muted = CREAM_MUTED; }
      write(bg, ink, muted, mix(a.accent, b.accent, g));
    }
    function apply(i) {
      var c = pal[i];
      write(c.bg.slice(), c.ink.slice(), c.muted.slice(), c.accent.slice());
    }

    var mm = gsap.matchMedia();
    mm.add(MQ_MOTION, function () {
      var entries = [];
      var kills = [];
      zones.forEach(function (z, i) {
        if (i === 0) return;
        var wide = i === 2;                                         // the big lights-up flip
        var proxy = { p: 0 };
        var tw = gsap.to(proxy, {
          p: 1, ease: "none", paused: true,
          onUpdate: function () { seam[i] = proxy.p; render(); }
        });
        var st = ScrollTrigger.create({
          trigger: z,
          start: wide ? "top 78%" : "top 72%",
          end: wide ? "top 22%" : "top 28%",
          scrub: 0.8,
          animation: tw,
          invalidateOnRefresh: true
        });
        entries.push({ i: i, st: st, tw: tw });
        kills.push(function () { st.kill(); tw.kill(); seam[i] = 0; });
      });
      // A refresh can land while the scrub lags: snap each seam to its
      // scroll-derived progress so the palette is correct on first paint.
      function sync() {
        entries.forEach(function (e) {
          var p = clamp(e.st.progress || 0, 0, 1);
          e.tw.progress(p);
          seam[e.i] = p;
        });
        render();
      }
      ScrollTrigger.addEventListener("refresh", sync);
      sync();
      return function () {
        ScrollTrigger.removeEventListener("refresh", sync);
        kills.forEach(function (k) { k(); });
        apply(0);
      };
    });
    mm.add(MQ_REDUCE, function () {
      var sts = zones.map(function (z, i) {
        return ScrollTrigger.create({
          trigger: z, start: "top 50%",
          onEnter: function () { apply(i); },
          onEnterBack: function () { apply(i); }
        });
      });
      apply(0);
      return function () {
        sts.forEach(function (s) { s.kill(); });
        apply(0);
      };
    });

    return {
      kill: function () { mm.revert(); apply(0); }
    };
  }

  /* ══ 2 · MASKED REVEALS (text-reveal → P1) ═════════════════ */
  function reveals() {
    var els = $$("[data-reveal]");
    if (!els.length) return;
    if (!hasSplit) {
      els.forEach(function (e) { e.style.visibility = "visible"; });
      return;
    }
    var mm = gsap.matchMedia();
    mm.add(MQ_MOTION, function () {
      var alive = true;
      var splits = [], tweens = [], triggers = [];
      document.fonts.ready.then(function () {
        if (!alive) return;
        els.forEach(function (el) {
          try {
            var lineEls = el.classList.contains("hero-title") ? $$(".line", el) : [el];
            var label = lineEls.map(function (l) { return l.textContent.trim(); }).join(" ");
            el.setAttribute("aria-label", label);
            var lines = [];
            lineEls.forEach(function (t) {
              var s = SplitText.create(t, { type: "lines", mask: "lines", linesClass: "line-mask", autoSplit: true });
              splits.push(s);
              lines.push.apply(lines, s.lines);
            });
            gsap.set(lines, { yPercent: 110 });
            gsap.set(el, { autoAlpha: 1 });
            var tw = gsap.to(lines, {
              yPercent: 0, duration: 0.9, ease: EASE_OUT, stagger: 0.08, paused: true
            });
            tweens.push(tw);
            if (el.hasAttribute("data-reveal-load")) {
              showReady.wait(function () { tw.play(); });
            } else {
              triggers.push(ScrollTrigger.create({
                trigger: el, start: "clamp(top 80%)", once: true,
                onEnter: function () { tw.play(); }
              }));
            }
          } catch (err) {
            el.style.visibility = "visible";
          }
        });
      });
      return function () {
        alive = false;
        triggers.forEach(function (t) { t.kill(); });
        tweens.forEach(function (t) { t.kill(); });
        splits.forEach(function (s) { s.revert(); });
      };
    });
    mm.add(MQ_REDUCE, function () {
      els.forEach(function (e) { e.style.visibility = "visible"; });
    });
  }

  /* ══ 2b · LOAD FADES (non-split, interactive-safe) ═════════ */
  function fadeLoads() {
    var els = $$("[data-fade-load]");
    if (!els.length) return;
    var mm = gsap.matchMedia();
    mm.add(MQ_MOTION, function () {
      gsap.fromTo(els, { opacity: 0, y: 12 }, {
        opacity: 1, y: 0, duration: 0.6, ease: EASE_OUT, stagger: 0.1, delay: 0.55
      });
      return function () { gsap.set(els, { clearProps: "opacity,transform" }); };
    });
    mm.add(MQ_REDUCE, function () {
      els.forEach(function (el) { el.style.opacity = "1"; });
    });
  }

  /* ══ 3 · SPLIT-FLAP BOARD (drum physics) ═══════════════════ */
  function flapBoard() {
    var board = $("[data-flap]");
    if (!board) return;
    var rows = $$("[data-flap-row]", board);
    if (!rows.length) return;

    var GLYPHS = {
      digit: "0123456789",
      upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
      lower: "abcdefghijklmnopqrstuvwxyz",
      other: "$%"
    };
    function setFor(ch) {
      if (/[0-9]/.test(ch)) return GLYPHS.digit;
      if (/[A-Z]/.test(ch)) return GLYPHS.upper;
      if (/[a-z]/.test(ch)) return GLYPHS.lower;
      return GLYPHS.other;
    }

    function mkHalf(cls) {
      var h = document.createElement("span");
      h.className = "ft-half " + cls;
      var s = document.createElement("span");
      h.appendChild(s);
      return { half: h, span: s };
    }

    var all = [];                                                   // { tile, top, bot, ft, fb, char }
    rows.forEach(function (row) {
      var holder = $("[data-tiles]", row);
      if (!holder) return;
      var value = holder.getAttribute("data-tiles") || "";
      holder.textContent = "";
      Array.prototype.forEach.call(value, function (ch) {
        if (ch === " ") {
          var gap = document.createElement("span");
          gap.className = "ft-gap";
          holder.appendChild(gap);
          return;
        }
        var tile = document.createElement("span");
        tile.className = "ft";
        var top = mkHalf("ft-half--top");
        var bot = mkHalf("ft-half--bot");
        var ft = mkHalf("ft-half ft-flap ft-flap--top");
        var fb = mkHalf("ft-half ft-flap ft-flap--bot");
        tile.append(top.half, bot.half, ft.half, fb.half);
        holder.appendChild(tile);
        var t = { tile: tile, topS: top.span, botS: bot.span, ftS: ft.span, fbS: fb.span,
                  ftop: ft.half, fbot: fb.half, char: ch };
        all.push({ t: t, row: rows.indexOf(row) });
      });
    });
    if (!all.length) return;
    board.classList.add("is-board");

    function paintFinal(t) {
      t.topS.textContent = t.char;
      t.botS.textContent = t.char;
      t.ftS.textContent = t.char;
      t.fbS.textContent = t.char;
      t.ftop.style.visibility = "hidden";
      t.fbot.style.visibility = "hidden";
      gsap.set(t.ftop, { rotateX: 0 });
      gsap.set(t.fbot, { rotateX: 0 });
    }
    function paintBlank(t) {
      t.topS.textContent = "";
      t.botS.textContent = "";
      t.ftS.textContent = "";
      t.fbS.textContent = "";
      t.ftop.style.visibility = "hidden";
      t.fbot.style.visibility = "hidden";
      gsap.set(t.ftop, { rotateX: 0 });
      gsap.set(t.fbot, { rotateX: 90 });
    }
    all.forEach(function (d) { paintFinal(d.t); });

    // One flat master timeline; every step is positioned absolutely on it.
    // No nested playing timelines, no reparenting — the drum can't stall.
    function scheduleTile(master, t, base, riffles) {
      var set = setFor(t.char);
      var seq = [];
      for (var i = 0; i < riffles; i++) seq.push(set[Math.floor(Math.random() * set.length)]);
      seq.push(t.char);
      var at = base, cur = "";
      seq.forEach(function (ch, idx) {
        var last = idx === seq.length - 1;
        var rift = last ? 0.14 : 0.05;
        var land = last ? 0.3 : 0.05;
        var from = cur;
        master.call(function () {
          t.topS.textContent = ch;
          t.botS.textContent = from;
          t.ftS.textContent = from;
          t.fbS.textContent = ch;
          gsap.set(t.ftop, { rotateX: 0, visibility: "visible" });
          gsap.set(t.fbot, { rotateX: 90, visibility: "visible" });
        }, null, at);
        master.to(t.ftop, { rotateX: -90, duration: rift, ease: "power2.in" }, at);
        master.call(function () {
          t.botS.textContent = ch;
          t.ftop.style.visibility = "hidden";
        }, null, at + rift);
        master.fromTo(t.fbot, { rotateX: 90 }, { rotateX: 0, duration: land, ease: "power2.in" }, at + rift);
        if (last) {
          master.to(t.fbot, { rotateX: -6, duration: 0.06, ease: "power1.out" }, at + rift + land);
          master.to(t.fbot, { rotateX: 0, duration: 0.1, ease: "power2.in" }, at + rift + land + 0.06);
        }
        cur = ch;
        at += rift + land + (last ? 0.16 : 0);
      });
      return at;
    }

    var mm = gsap.matchMedia();
    mm.add(MQ_MOTION, function () {
      all.forEach(function (d) { paintBlank(d.t); });
      var master = gsap.timeline({
        paused: true,
        onComplete: function () { all.forEach(function (d) { paintFinal(d.t); }); }
      });
      all.forEach(function (d, i) {
        var base = i * 0.028 + d.row * 0.09;
        scheduleTile(master, d.t, base, 1 + Math.round(Math.random()));
      });
      var st = ScrollTrigger.create({
        trigger: board, start: "clamp(top 78%)", once: true,
        onEnter: function () { master.play(0); }
      });
      return function () {
        master.kill();
        st.kill();
        all.forEach(function (d) { paintFinal(d.t); });
      };
    });
    mm.add(MQ_REDUCE, function () {
      all.forEach(function (d) { paintFinal(d.t); });
    });
  }

  /* ══ 4 · ACT SCENES (process-list → P3 sticky, drawn figures) ═ */
  function prepareFigure(svg, type) {
    var cfg = { render: function () {}, reset: function () {} };
    if (!svg) return cfg;

    if (type === "growth") {
      var line = $("[data-fig-line]", svg);
      var dot = $("[data-fig-dot]", svg);
      if (!line) return cfg;
      var len = line.getTotalLength();
      line.style.strokeDasharray = String(len);
      line.style.strokeDashoffset = String(len);
      cfg.render = function (p) {
        line.style.strokeDashoffset = String(len * (1 - p));
        var d = clamp((p - 0.82) / 0.18, 0, 1);
        dot.setAttribute("r", (2 + 3 * d).toFixed(2));
        dot.setAttribute("opacity", String(d > 0 ? 0.15 + 0.85 * d : 0));
      };
      cfg.reset = function () {
        line.style.strokeDasharray = "";
        line.style.strokeDashoffset = "";
        dot.setAttribute("r", "5");
        dot.removeAttribute("opacity");
      };
    }

    if (type === "venue") {
      var seats = $("[data-fig-seats]", svg);
      var booths = $("[data-fig-booths]", svg);
      var barA = $("[data-bar-a]", svg);
      var barB = $("[data-bar-b]", svg);
      if (!seats || !booths || !barA || !barB) return cfg;
      var id = "seatclip" + Math.random().toString(36).slice(2, 8);
      var defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
      var cp = document.createElementNS("http://www.w3.org/2000/svg", "clipPath");
      cp.setAttribute("id", id);
      var cr = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      cr.setAttribute("x", "130");
      cr.setAttribute("y", "100");
      cr.setAttribute("width", "390");
      cr.setAttribute("height", "0");
      cp.appendChild(cr);
      defs.appendChild(cp);
      svg.insertBefore(defs, svg.firstChild);
      seats.setAttribute("clip-path", "url(#" + id + ")");
      var bLen = $$("path", booths).map(function (p) { return p.getTotalLength(); });
      $$("path", booths).forEach(function (p) {
        p.style.strokeDasharray = String(p.getTotalLength());
        p.style.strokeDashoffset = String(p.getTotalLength());
      });
      barA.setAttribute("width", "0");
      barB.setAttribute("width", "0");
      cfg.render = function (p) {
        cr.setAttribute("height", String(170 * clamp(p / 0.55, 0, 1)));
        var q = clamp((p - 0.3) / 0.4, 0, 1);
        $$("path", booths).forEach(function (path, i) {
          var local = clamp(q * 1.6 - i * 0.04, 0, 1);
          path.style.strokeDashoffset = String(bLen[i] * (1 - local));
        });
        var bp = clamp((p - 0.28) / 0.5, 0, 1);
        barA.setAttribute("width", String(360 * bp));
        barB.setAttribute("width", String(298 * bp));
      };
      cfg.reset = function () {
        cr.setAttribute("height", "0");
        seats.removeAttribute("clip-path");
        if (defs.parentNode) defs.parentNode.removeChild(defs);
        $$("path", booths).forEach(function (p) { p.style.strokeDasharray = ""; p.style.strokeDashoffset = ""; });
        barA.setAttribute("width", "360");
        barB.setAttribute("width", "298");
      };
    }

    if (type === "ops") {
      var hands = $$("[data-hand]", svg);
      var lead = $("[data-fig-line]", svg);
      var travel = $("[data-fig-travel]", svg);
      if (!hands.length || !lead || !travel) return cfg;
      var lLen = lead.getTotalLength();
      lead.style.strokeDasharray = String(lLen);
      lead.style.strokeDashoffset = String(lLen);
      var readout = $(".fig-readout", svg);
      cfg.render = function (p) {
        lead.style.strokeDashoffset = String(lLen * (1 - clamp(p / 0.7, 0, 1)));
        var pt = lead.getPointAtLength(lLen * clamp(p / 0.85, 0, 1));
        travel.setAttribute("cx", pt.x.toFixed(2));
        travel.setAttribute("cy", pt.y.toFixed(2));
        if (readout) {
          if (p >= 0.55) readout.classList.add("is-after");
          else readout.classList.remove("is-after");
        }
      };
      cfg.reset = function () {
        lead.style.strokeDasharray = "";
        lead.style.strokeDashoffset = "";
        hands.forEach(function (h) { h.removeAttribute("transform"); });
        travel.setAttribute("cx", "264");
        travel.setAttribute("cy", "170");
        if (readout) readout.classList.add("is-after");
      };
    }

    if (type === "editorial") {
      var lane2 = $("[data-lane2]", svg);
      var ticks2 = $$("[data-tick2]", svg);
      var endLabel = $("[data-lane2-end]", svg);
      if (!lane2 || !ticks2.length) return cfg;
      var X0 = 60, X1 = 580, X2 = 280;
      var lane1X = [60, 224, 388, 552];
      var finalX = [60, 133, 207, 280];
      function laneD(endX) { return "M60 320 H" + endX; }
      cfg.render = function (p) {
        var c = clamp(p / 0.75, 0, 1);
        var endX = X1 + (X2 - X1) * c;
        lane2.setAttribute("d", laneD(Math.round(endX)));
        ticks2.forEach(function (tk, i) {
          var x = lane1X[i + 1] + (finalX[i + 1] - lane1X[i + 1]) * c;
          tk.setAttribute("d", "M" + Math.round(x) + " 310 V330");
        });
        if (endLabel) endLabel.setAttribute("x", String(Math.round(endX)));
      };
      cfg.reset = function () {
        lane2.setAttribute("d", laneD(X2));
        ticks2.forEach(function (tk, i) {
          tk.setAttribute("d", "M" + finalX[i + 1] + " 310 V330");
        });
        if (endLabel) endLabel.setAttribute("x", String(X2));
      };
    }

    return cfg;
  }

  function actScenes() {
    var scenes = $$("[data-scene]");
    if (!scenes.length || !hasST) return;
    var mm = gsap.matchMedia();
    mm.add(MQ_MOTION + " and " + MQ_DESK, function () {
      var kills = [];
      scenes.forEach(function (scene) {
        var svg = $("[data-draw]", scene);
        var beats = $$("[data-beat]", scene);
        if (!svg || !beats.length) return;
        var fig = prepareFigure(svg, scene.dataset.fig);
        var run = num(scene.dataset.run, 100);
        scene.classList.add("is-built");
        scene.style.setProperty("--run", run + "svh");

        var active = -1;
        gsap.set(beats, { opacity: 0 });
        function setBeat(i, instant) {
          if (i === active || !beats[i]) return;
          var prev = beats[active];
          active = i;
          if (instant) {
            if (prev && prev !== beats[i]) gsap.set(prev, { opacity: 0, y: 0 });
            gsap.set(beats[i], { opacity: 1, y: 0 });
            return;
          }
          if (prev) gsap.to(prev, { opacity: 0, y: -14, duration: 0.3, ease: "power2.out", overwrite: true });
          gsap.fromTo(beats[i], { opacity: 0, y: 18 },
            { opacity: 1, y: 0, duration: 0.55, ease: EASE_OUT, overwrite: true });
        }
        setBeat(0, true);

        var state = { p: 0 };
        var thresholds = [0, 0.34, 0.67];
        function gate(p) {
          var target = p < thresholds[1] - 0.02 ? 0 : p < thresholds[2] - 0.02 ? 1 : 2;
          if (target !== active) setBeat(target, false);
        }
        var tl = gsap.timeline({ paused: true });
        tl.fromTo(state, { p: 0 }, {
          p: 1, duration: 1, ease: "none",
          onUpdate: function () {
            fig.render(state.p);
            gate(state.p);
          }
        }, 0);
        tl.to({}, { duration: 0.18 });
        var st = ScrollTrigger.create({
          trigger: scene, start: "top top", end: "bottom bottom",
          scrub: 0.5, animation: tl, invalidateOnRefresh: true
        });
        fig.render(0.001);
        kills.push(function () {
          st.kill(); tl.kill();
          scene.classList.remove("is-built");
          scene.style.removeProperty("--run");
          gsap.set(beats, { clearProps: "opacity,transform" });
          fig.reset();
        });
      });
      return function () { kills.forEach(function (k) { k(); }); };
    });
  }

  /* ══ 5 · POINTER LENS (hover-index): light falls off ═══════ */
  function createLens(list) {
    if (!list || !fineNow() || reduceNow()) return;
    var rows = $$("li", list);
    if (!rows.length) return;
    var RANGE = 150;
    var { on, abort } = listeners();
    var active = false, lensY = 0, targetY = 0, data = [];
    var ticking = false;

    function measure() {
      data = rows.map(function (r) {
        var b = r.getBoundingClientRect();
        return { el: r, cy: b.top + b.height / 2, lit: -1 };
      });
    }
    function tick() {
      if (!active) return;
      var dt = Math.min(gsap.ticker.deltaRatio(60) / 60, 0.05);
      lensY += (targetY - lensY) * (1 - Math.exp(-10 * dt));
      for (var i = 0; i < data.length; i++) {
        var d = Math.abs(data[i].cy - lensY);
        var lit = clamp(1 - d / RANGE, 0, 1);
        lit = lit * lit * (3 - 2 * lit);
        if (Math.abs(lit - data[i].lit) > 0.01) {                   // G11
          data[i].lit = lit;
          data[i].el.style.setProperty("--lit", lit.toFixed(3));
        }
      }
    }
    function start() {
      if (!ticking) { ticking = true; gsap.ticker.add(tick); }
    }
    function stop() {
      if (ticking) { ticking = false; gsap.ticker.remove(tick); }
    }
    on(list, "pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      measure();
      active = true;
      targetY = lensY = e.clientY;
      start();
    });
    on(list, "pointermove", function (e) {
      if (e.pointerType !== "mouse" || !active) return;
      targetY = e.clientY;
    });
    on(list, "pointerleave", function () {
      active = false;
      stop();
      data.forEach(function (d) {
        d.lit = 1;
        d.el.style.removeProperty("--lit");
      });
    });
    on(list, "focusin", function (e) {
      var row = e.target.closest("li");
      if (!row) return;
      var idx = rows.indexOf(row);
      if (idx < 0) return;
      data.forEach(function (d, i) {
        if (i === idx) d.el.style.setProperty("--lit", "1");
        else d.el.style.setProperty("--lit", "0");
      });
    });
    on(list, "focusout", function () {
      data.forEach(function (d) { d.el.style.removeProperty("--lit"); });
    });
    return {
      kill: function () {
        abort(); stop();
        data.forEach(function (d) { d.el.style.removeProperty("--lit"); });
      }
    };
  }

  /* ══ 6 · TOOLS RACK (marquee, draggable sensor) ════════════ */
  function rackMarquee() {
    var rack = $("[data-rack]");
    var track = rack && $("[data-rack-track]", rack);
    if (!rack || !track || reduceNow()) return;
    var { on, abort } = listeners();
    var tween = null, x = 0, half = 0, dragging = false, startX = 0, baseX = 0;

    function measure() {
      half = track.scrollWidth / 2;
      if (!half) return;
      x = clamp(x, -half, 0);
      loop();
    }
    function loop() {
      if (tween) tween.kill();
      if (!half) return;
      tween = gsap.fromTo(track, { x: x }, {
        x: x - half, duration: 52, ease: "none", repeat: -1
      });
    }
    function pause() { if (tween) tween.pause(); }
    function resume() { if (tween) tween.play(); }

    on(rack, "pointerdown", function (e) {
      dragging = true;
      startX = e.clientX;
      baseX = gsap.getProperty(track, "x");
      if (tween) tween.kill();
      if (rack.setPointerCapture) { try { rack.setPointerCapture(e.pointerId); } catch (err) {} }
    });
    on(rack, "pointermove", function (e) {
      if (!dragging || !half) return;
      var nx = baseX + (e.clientX - startX);
      while (nx <= -half) nx += half;
      while (nx > 0) nx -= half;
      gsap.set(track, { x: nx });
      x = nx;
    });
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      x = gsap.getProperty(track, "x");
      if (!inView) return;
      if (!fineNow() || !rack.matches(":hover")) loop();
    }
    on(rack, "pointerup", endDrag);
    on(rack, "pointercancel", endDrag);
    on(rack, "pointerenter", function (e) { if (e.pointerType === "mouse") pause(); });
    on(rack, "pointerleave", function (e) {
      if (e.pointerType === "mouse" && !dragging) { x = gsap.getProperty(track, "x"); loop(); }
    });
    on(document, "visibilitychange", function () {
      if (document.hidden) pause();
      else resume();
    });
    var inView = false;
    var io = new IntersectionObserver(function (es) {
      inView = es[es.length - 1].isIntersecting;
      if (!inView) pause();
      else if (!dragging) resume();
    });
    io.observe(rack);
    var stopResize = onWidthResize(on, function () { measure(); });
    measure();
    document.fonts.ready.then(measure);
    return {
      kill: function () {
        abort(); stopResize(); if (tween) tween.kill();
        gsap.set(track, { clearProps: "transform" });
      }
    };
  }

  /* ══ 7 · FOCUS CLOSER (focus-text, phrase units) ═══════════ */
  function focusCloser() {
    var rig = $("[data-close-rig]");
    var track = $("[data-close-track]");
    var units = rig ? $$(".unit", rig) : [];
    var corners = rig ? $$(".cr", rig) : [];
    if (!rig || !track || !units.length || !corners.length || !hasST) return;
    var { on, abort } = listeners();

    var mm = gsap.matchMedia();
    mm.add(MQ_MOTION + " and " + MQ_DESK, function () {
      var alive = true;
      rig.classList.add("is-live");
      track.classList.add("is-built");
      track.style.setProperty("--close-run", units.length * 22 + "svh");
      var rects = [];
      var last = -1;

      function unionRect(el) {
        var rs = el.getClientRects();
        if (!rs.length) return { left: 0, top: 0, width: 0, height: 0 };
        var l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
        for (var i = 0; i < rs.length; i++) {
          l = Math.min(l, rs[i].left); t = Math.min(t, rs[i].top);
          r = Math.max(r, rs[i].right); b = Math.max(b, rs[i].bottom);
        }
        return { left: l, top: t, width: r - l, height: b - t };
      }
      function measure() {
        var rb = rig.getBoundingClientRect();
        rects = units.map(function (u) {
          var uu = unionRect(u);
          return { x: uu.left - rb.left, y: uu.top - rb.top, w: uu.width, h: uu.height };
        });
      }
      function place(i, instant) {
        var r = rects[i];
        if (!r) return;
        last = i;
        units.forEach(function (u, k) { u.classList.toggle("is-on", k === i); });
        var targets = [
          { x: r.x, y: r.y },
          { x: r.x + r.w, y: r.y },
          { x: r.x, y: r.y + r.h },
          { x: r.x + r.w, y: r.y + r.h }
        ];
        corners.forEach(function (c, k) {
          gsap.to(c, {
            x: targets[k].x, y: targets[k].y,
            duration: instant ? 0 : 0.5,
            ease: EASE_OUT, overwrite: "auto"
          });
        });
      }
      measure();
      place(0, true);
      document.fonts.ready.then(function () {
        if (!alive) return;
        measure();
        if (last >= 0) place(last, true);
      });
      var stopResize = onWidthResize(on, function () {
        if (!alive) return;
        measure();
        if (last >= 0) place(last, true);
      });

      var st = ScrollTrigger.create({
        trigger: track, start: "top top", end: "bottom bottom", scrub: 0.5,
        onUpdate: function (self) {
          var i = clamp(Math.floor(self.progress * units.length), 0, units.length - 1);
          if (i !== last) place(i, false);
        }
      });

      return function () {
        alive = false;
        stopResize();
        st.kill();
        rig.classList.remove("is-live");
        track.classList.remove("is-built");
        track.style.removeProperty("--close-run");
        corners.forEach(function (c) { gsap.set(c, { clearProps: "transform" }); });
        units.forEach(function (u) { u.classList.remove("is-on"); });
      };
    });
    return { kill: function () { mm.revert(); abort(); } };
  }

  /* ══ 8 · CALLING STRIP (typewriter cue prints) ═════════════ */
  function cueStrip() {
    var labelEl = $("[data-cue-label]");
    var dot = $("[data-cue-dot]");
    if (!labelEl || !hasST) return;
    var cues = $$("[data-cue]");
    if (!cues.length) return;
    var current = "", tween = null;

    function print(text, instant) {
      if (!text || text === current) return;
      current = text;
      if (tween) tween.kill();
      if (instant || reduceNow()) {
        labelEl.textContent = text;
        return;
      }
      var s = { n: 0 };
      labelEl.textContent = "";
      tween = gsap.to(s, {
        n: text.length, duration: Math.max(0.2, Math.min(0.6, text.length * 0.018)),
        ease: "none",
        onUpdate: function () { labelEl.textContent = text.slice(0, Math.round(s.n)); },
        onComplete: function () { labelEl.textContent = text; }
      });
      if (dot) gsap.fromTo(dot, { scale: 1.9, opacity: 0.5 }, { scale: 1, opacity: 1, duration: 0.32, ease: "back.out(2)", overwrite: true });
      var sweep = $("[data-cue-sweep]");
      if (sweep) {
        gsap.timeline()
          .fromTo(sweep, { xPercent: -110, opacity: 0.85 }, { xPercent: 260, duration: 0.8, ease: "power2.inOut", overwrite: true }, 0)
          .to(sweep, { opacity: 0, duration: 0.2 }, 0.62);
      }
    }

    cues.forEach(function (el, i) {
      ScrollTrigger.create({
        trigger: el, start: "top 55%",
        onEnter: function () { print(el.dataset.cue); },
        onEnterBack: function () { print(el.dataset.cue); },
        onLeaveBack: function () {
          var prev = cues[Math.max(0, i - 1)];
          if (prev) print(prev.dataset.cue);
        }
      });
    });
    // derive the boot cue from the actual scroll position (reload mid-page)
    function currentCue() {
      var y = window.innerHeight * 0.55;
      var pick = cues[0];
      cues.forEach(function (el) {
        if (el.getBoundingClientRect().top <= y) pick = el;
      });
      return pick;
    }
    print(currentCue().dataset.cue, true);
  }

  /* ══ 9 · FOLLOW SPOT (custom-cursor, dt chase) ═════════════ */
  function spotCursor() {
    var spot = $("[data-spot]");
    if (!spot || !fineNow() || reduceNow()) return;
    var { on, abort } = listeners();
    var xTo = gsap.quickTo(spot, "x", { duration: 0.5, ease: "expo.out" });
    var yTo = gsap.quickTo(spot, "y", { duration: 0.5, ease: "expo.out" });
    var shown = false;

    on(window, "pointermove", function (e) {
      if (!shown) {
        shown = true;
        gsap.set(spot, { x: e.clientX, y: e.clientY });
        gsap.to(spot, { opacity: 1, duration: 0.3, overwrite: true });
      }
      xTo(e.clientX);
      yTo(e.clientY);
    });
    on(document, "pointerout", function (e) {
      if (!e.relatedTarget) { shown = false; gsap.to(spot, { opacity: 0, duration: 0.25, overwrite: true }); }
    });
    var hot = null;
    on(document, "pointerover", function (e) {
      var hit = !!(e.target && e.target.closest && e.target.closest("a, button"));
      if (hit === hot) return;
      hot = hit;
      gsap.to(spot, { scale: hit ? 1.5 : 1, duration: 0.35, ease: EASE_OUT, overwrite: "auto" });
    });
    return { kill: function () { abort(); gsap.set(spot, { clearProps: "opacity,scale" }); } };
  }

  /* ══ 10 · HERO PLOT (svg-draw-path, load draw) ═════════════ */
  function heroPlot() {
    var svg = $(".hero-fig svg");
    if (!svg) return;
    var mm = gsap.matchMedia();
    mm.add(MQ_MOTION, function () {
      var paths = $$(".plot-hair path, .plot-mark path", svg);
      var seats = $(".plot-seats", svg);
      var beamLayer = $(".stage-beam", svg);
      var acc = $(".plot-accent", svg);
      var tl = gsap.timeline({ delay: 0.35 });
      paths.forEach(function (p) {
        var len = p.getTotalLength();
        p.style.strokeDasharray = String(len);
        p.style.strokeDashoffset = String(len);
      });
      gsap.set([seats, beamLayer, acc], { opacity: 0 });
      tl.to(paths, { strokeDashoffset: 0, duration: 1.1, ease: EASE_INOUT, stagger: 0.045 }, 0);
      tl.to(seats, { opacity: 0.55, duration: 0.9, ease: EASE_OUT }, 0.5);
      tl.to([beamLayer, acc], { opacity: 1, duration: 0.9, ease: EASE_OUT }, 0.5);
      return function () {
        tl.kill();
        paths.forEach(function (p) { p.style.strokeDasharray = ""; p.style.strokeDashoffset = ""; });
        gsap.set([seats, beamLayer, acc], { clearProps: "opacity" });
      };
    });
  }

  /* ══ 11 · MICRO: copy + GO ═════════════════════════════════ */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (res, rej) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        ok ? res() : rej(new Error("copy failed"));
      } catch (err) { rej(err); }
    });
  }

  function copyButtons() {
    var { on } = listeners();
    $$("[data-copy]").forEach(function (btn) {
      var origLabel = btn.getAttribute("aria-label") || "Copy";
      btn.setAttribute("aria-live", "polite");
      on(btn, "click", function () {
        var text = btn.dataset.copy || "";
        var restore = btn.dataset.label || (btn.dataset.label = btn.textContent);
        copyText(text).then(function () {
          btn.textContent = "Copied";
          btn.setAttribute("aria-label", "Copied to clipboard");
          btn.classList.add("is-done");
          gsap.delayedCall(1.6, function () {
            btn.textContent = restore;
            btn.setAttribute("aria-label", origLabel);
            btn.classList.remove("is-done");
          });
        }).catch(function () {
          btn.textContent = "Select to copy";
        });
      });
    });
  }

  function goButton() {
    var go = $("[data-go]");
    if (!go) return;
    var { on } = listeners();
    var cue = $(".go-cue", go);
    var exit = $("[data-go-exit]");
    var fired = false;
    on(go, "click", function (e) {
      if (fired) return;
      fired = true;
      e.preventDefault();
      go.classList.add("is-go");
      if (cue) cue.textContent = "Go";
      var goNow = function () { window.location.href = go.getAttribute("href"); };
      if (exit && !reduceNow()) {
        gsap.fromTo(exit, { autoAlpha: 0 }, {
          autoAlpha: 1, duration: 0.26, ease: "power2.in",
          onComplete: function () { gsap.delayedCall(0.1, goNow); }
        });
      } else {
        gsap.delayedCall(0.05, goNow);
      }
    });
  }

  /* ══ 12 · PRELOADER (curtain + cue counter) ════════════════ */
  function preloader() {
    var el = $("[data-preload]");
    var count = $("[data-preload-count]");
    var seen = false;
    try { seen = sessionStorage.getItem("arp_seen") === "1"; } catch (err) {}
    var done = function () {
      if (el && el.parentNode) el.parentNode.removeChild(el);
      showReady.fire();
    };
    if (!el || seen || reduceNow() || !count) { done(); return; }
    try { sessionStorage.setItem("arp_seen", "1"); } catch (err) {}
    el.setAttribute("aria-hidden", "false");
    var rule = $("[data-preload-rule]");
    var state = { v: 0 };
    var failsafe = gsap.delayedCall(2.1, done);
    gsap.timeline({ onComplete: function () { failsafe.kill(); done(); } })
      .to(state, {
        v: 100, duration: 0.7, ease: "none",
        onUpdate: function () {
          count.textContent = String(Math.round(state.v)).padStart(3, "0");
          if (rule) rule.style.transform = "scaleX(" + (state.v / 100).toFixed(3) + ")";
        }
      })
      .to(".preload__center", { autoAlpha: 0, y: -14, duration: 0.22, ease: "power2.out" }, "-=0.04")
      .to(".preload__panel--top", {
        yPercent: -101, duration: 0.72, ease: EASE_INOUT,
        onStart: function () { showReady.fire(); }
      }, "<")
      .to(".preload__panel--bottom", { yPercent: 101, duration: 0.72, ease: EASE_INOUT }, "<");
  }

  /* ══ 13 · HERO STAGE (a house, half lit, and a spot that lands) ═ */
  function heroStage() {
    var fig = $("[data-stage]");
    if (!fig) return;
    var svg = $("svg", fig);
    var beam = $("[data-stage-beam]", fig);
    var mark = $("[data-stage-mark]", fig);
    var seatsG = $("[data-seats]", fig);
    if (!svg || !beam || !seatsG) return;

    var seats = [];
    seatsG.innerHTML = "";
    var blocks = [
      { x0: 148, lit: true },     // house left — comes up at half
      { x0: 320, lit: false }     // house right — stays dark
    ];
    blocks.forEach(function (b) {
      for (var row = 0; row < 5; row++) {
        for (var col = 0; col < 6; col++) {
          var seat = document.createElementNS("http://www.w3.org/2000/svg", "rect");
          seat.setAttribute("x", String(b.x0 + col * 22));
          seat.setAttribute("y", String(436 + row * 13));
          seat.setAttribute("width", "12");
          seat.setAttribute("height", "8");
          seat.setAttribute("rx", "1.5");
          seat.setAttribute("class", "seat");
          seatsG.appendChild(seat);
          if (b.lit) seats.push(seat);
        }
      }
    });

    gsap.set(beam, { svgOrigin: "320 44" });
    var reduce = reduceNow();

    function lightHouse(animated) {
      seats.forEach(function (s, i) {
        if (!animated) { s.classList.add("is-lit"); return; }
        gsap.delayedCall(0.15 + i * 0.022, function () { s.classList.add("is-lit"); });
      });
    }

    if (reduce) {
      gsap.set(beam, { rotation: 0 });
      lightHouse(false);
      return;
    }

    var strikeTween = null;
    showReady.wait(function () {
      strikeTween = gsap.fromTo(beam, { rotation: -14 },
        { rotation: 0, duration: 1.0, ease: EASE_INOUT, delay: 0.1 });
      lightHouse(true);
      if (mark) {
        gsap.fromTo(mark, { attr: { r: 2 } },
          { attr: { r: 5 }, duration: 0.5, ease: "back.out(2)", delay: 0.85 });
      }
    });

    if (fineNow()) {
      var { on } = listeners();
      var rot = gsap.quickTo(beam, "rotation", { duration: 0.55, ease: "expo.out" });
      on(svg, "pointermove", function (e) {
        if (strikeTween) { strikeTween.kill(); strikeTween = null; }
        var b = svg.getBoundingClientRect();
        var x = clamp((e.clientX - b.left) / b.width, 0, 1);
        rot((x - 0.5) * 28);
        if (mark) mark.setAttribute("opacity", String(0.55 + 0.45 * (1 - Math.abs(x - 0.5) * 2)));
      });
      on(svg, "pointerleave", function () {
        rot(0);
        if (mark) mark.setAttribute("opacity", "1");
      });
    } else {
      gsap.to(beam, { rotation: 7, duration: 3.6, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 1.2 });
    }
  }

  /* ══ 14 · FIGURE EXTRAS (scrub, hotspots, live clocks) ═════ */
  function figureExtras() {
    var { on } = listeners();
    var reduce = reduceNow();

    // growth: scrub the curve; one guided pulse on entry; tap leaves a readout
    var growth = $('[data-scene][data-fig="growth"]');
    if (growth) {
      var gsvg = $("[data-draw]", growth);
      var line = gsvg && $("[data-fig-line]", gsvg);
      var hover = gsvg && $("[data-growth-hover]", gsvg);
      var guide = gsvg && $("[data-guide]", gsvg);
      var dot = gsvg && $("[data-guide-dot]", gsvg);
      var label = gsvg && $("[data-readout]", gsvg);
      var rect = hover && hover.querySelector("rect");
      if (line && rect && guide && dot && label) {
        var len = line.getTotalLength();
        var at = function (p) {
          p = clamp(p, 0, 1);
          var pt = line.getPointAtLength(len * p);
          gsap.set(guide, { attr: { x1: pt.x, x2: pt.x, y1: 60, y2: 400 }, opacity: 0.75 });
          gsap.set(dot, { attr: { cx: pt.x, cy: pt.y }, opacity: 1 });
          label.textContent = "≈ " + Math.round(17 + p * 53) + "K · " + Math.round(2020 + p * 6);
          gsap.set(label, { attr: { x: Math.min(pt.x + 12, 508), y: Math.max(pt.y - 14, 82) }, opacity: 1 });
        };
        var fromEvent = function (e) {
          var b = gsvg.getBoundingClientRect();
          at((clamp((e.clientX - b.left) / b.width, 0, 1) * 640 - 40) / 560);
        };
        var hideGuide = function () {
          gsap.to([guide, dot, label], { opacity: 0, duration: 0.2, overwrite: true });
        };
        on(rect, "pointermove", fromEvent);
        on(rect, "pointerdown", function (e) {
          fromEvent(e);
          gsap.delayedCall(1.8, hideGuide);           // tap-and-read, not a flicker
        });
        on(rect, "pointerleave", hideGuide);
        rect.setAttribute("tabindex", "0");
        rect.setAttribute("role", "img");
        rect.setAttribute("aria-label", "Chart: followers rising from 17 thousand to 70 thousand. Focus reads the endpoint.");
        on(rect, "focus", function () { at(1); });
        on(rect, "blur", hideGuide);
        if (!reduce && hasST) {
          var pulsed = false;
          ScrollTrigger.create({
            trigger: growth, start: "top 60%", once: true,
            onEnter: function () {
              if (pulsed) return;
              pulsed = true;
              var pr = { v: 0.2 };
              gsap.timeline({ delay: 0.4 })
                .to(pr, { v: 0.78, duration: 1.15, ease: "sine.inOut", onUpdate: function () { at(pr.v); } })
                .to([guide, dot, label], { opacity: 0, duration: 0.35 });
            }
          });
        }
      }
    }

    // venue + editorial hotspots: pointer, keyboard, and a once-per-scene tour
    var hotText = {
      stage: "STAGE · 200-SEAT SET · ONE OWNER",
      seats: "200 SEATS · SOLD AS A FLAGSHIP",
      booths: "16 GLOBAL SPONSORS · $205.5K",
      bars: "BUDGET $250K · SPONSORED $205.5K",
      slow: "30–45 DAYS · END TO END",
      fast: "7 WORKING DAYS · FIRST DRAFT"
    };
    $$("[data-scene]").forEach(function (sc) {
      var hint = $("[data-fig-hint]", sc);
      if (hint) hint.dataset.base = hint.textContent;
    });
    $$("[data-hot]").forEach(function (hot) {
      var sc = hot.closest("[data-scene]");
      var hint = sc && $("[data-fig-hint]", sc);
      var key = hot.getAttribute("data-hot");
      var setHot = function (flag) {
        hot.classList.toggle("is-hot", flag);
        if (hint) hint.textContent = flag && hotText[key] ? hotText[key] : (hint.dataset.base || hint.textContent);
      };
      on(hot, "pointerenter", function () { setHot(true); });
      on(hot, "pointerleave", function () { setHot(false); });
      hot.setAttribute("tabindex", "0");
      hot.setAttribute("role", "img");
      hot.setAttribute("aria-label", hotText[key] || key);
      on(hot, "focus", function () { setHot(true); });
      on(hot, "blur", function () { setHot(false); });
    });
    if (!reduce && hasST) {
      $$("[data-scene]").forEach(function (sc) {
        var groups = $$("[data-hot]", sc);
        var hint = $("[data-fig-hint]", sc);
        if (!groups.length) return;
        var toured = false;
        ScrollTrigger.create({
          trigger: sc, start: "top 55%", once: true,
          onEnter: function () {
            if (toured) return;
            toured = true;
            groups.forEach(function (g, i) {
              gsap.delayedCall(0.35 + i * 0.55, function () {
                g.classList.add("is-hot");
                if (hint) hint.textContent = hotText[g.getAttribute("data-hot")] || hint.dataset.base;
                gsap.delayedCall(0.55, function () {
                  g.classList.remove("is-hot");
                  if (hint) hint.textContent = hint.dataset.base || "";
                });
              });
            });
          }
        });
      });
    }

    // ops: live clocks (IST + CET)
    var ops = $('[data-scene][data-fig="ops"]');
    if (ops) {
      var osvg = $("[data-draw]", ops);
      var istEl = osvg && $('[data-clock="ist"]', osvg);
      var cetEl = osvg && $('[data-clock="cet"]', osvg);
      if (istEl && cetEl) {
        var aH = osvg.querySelector('[data-hand="a1"]');
        var aM = osvg.querySelector('[data-hand="a2"]');
        var bH = osvg.querySelector('[data-hand="b1"]');
        var bM = osvg.querySelector('[data-hand="b2"]');
        gsap.set([aH, aM], { svgOrigin: "200 170" });
        gsap.set([bH, bM], { svgOrigin: "440 170" });
        var fmt = function (d) {
          return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
        };
        var setHands = function (d, h, m) {
          gsap.set(h, { rotation: (d.getHours() % 12) * 30 + d.getMinutes() * 0.5 });
          gsap.set(m, { rotation: d.getMinutes() * 6 - 90 });
        };
        var update = function () {
          var now = new Date();
          var utc = now.getTime() + now.getTimezoneOffset() * 60000;
          var ist = new Date(utc + 5.5 * 3600000);
          var cet = new Date(utc + 1 * 3600000);
          istEl.textContent = fmt(ist) + " IST";
          cetEl.textContent = fmt(cet) + " CET";
          setHands(ist, aH, aM);
          setHands(cet, bH, bM);
        };
        update();
        if (!reduce) {
          var tick = function () { update(); gsap.delayedCall(10, tick); };
          gsap.delayedCall(10, tick);
        }
      }
    }
  }

  /* ══ 15 · FLOATING NAV (docks after the hero, hides on the way down) ═ */
  function floatingNav() {
    var nav = $("[data-fnav]");
    if (!nav || !hasST) return;
    var reduce = reduceNow();
    var menuEl = $("[data-menu]");
    var menuOpen = function () { return !!menuEl && menuEl.classList.contains("is-open"); };
    gsap.set(nav, { y: -12 });
    var show = function () {
      if (reShow) { reShow.kill(); reShow = null; }
      gsap.to(nav, { autoAlpha: 1, y: 0, duration: reduce ? 0 : 0.35, ease: EASE_OUT, overwrite: true });
    };
    var reShow = null;
    var hide = function () {
      if (menuOpen()) return;
      gsap.to(nav, { autoAlpha: 0, y: -10, duration: reduce ? 0 : 0.25, ease: "power2.out", overwrite: true });
      if (reShow) reShow.kill();
      reShow = gsap.delayedCall(0.9, show);        // recedes while scrolling, returns when you stop
    };
    show();                                                   // nav is available from the top
    ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: function (self) {
        if (menuOpen()) { show(); return; }
        if (self.progress > 0.985) { show(); return; }        // never hide the way out
        if (self.direction === 1 && window.scrollY > 300) hide();
        else show();
      }
    });
  }

  /* ══ 16 · CUE-SHEET MENU ═══════════════════════════════════ */
  function siteMenu() {
    var menu = $("[data-menu]");
    var openBtn = $("[data-menu-open]");
    if (!menu || !openBtn) return;
    var panel = $(".menu__panel", menu);
    var closeBtn = $("[data-menu-close]", menu);
    var links = $$("[data-menu-link]", menu);
    var main = $("main");
    var reduce = reduceNow();
    var open = false;
    var { on } = listeners();
    var labelReel = $(".fnav__label-reel", openBtn);
    var iconLines = $$(".fnav__icon span", openBtn);
    if (iconLines[0]) gsap.set(iconLines[0], { y: -3 });
    if (iconLines[1]) gsap.set(iconLines[1], { y: 3 });

    function focusables() {
      return $$("a[href], button", menu).filter(function (el) { return el.offsetParent !== null; });
    }
    function setOrigin() {
      var r = openBtn.getBoundingClientRect();
      panel.style.setProperty("--mx", Math.round(r.left + r.width / 2) + "px");
      panel.style.setProperty("--my", Math.round(r.top + r.height / 2) + "px");
    }
    function openMenu() {
      if (open) return;
      open = true;
      setOrigin();
      menu.classList.add("is-open");
      menu.setAttribute("aria-hidden", "false");
      openBtn.setAttribute("aria-expanded", "true");
      document.documentElement.classList.add("menu-open");
      if (labelReel) gsap.to(labelReel, { yPercent: -50, duration: reduce ? 0 : 0.35, ease: EASE_OUT, overwrite: true });
      if (iconLines[0]) gsap.to(iconLines[0], { y: 0, rotation: 45, duration: reduce ? 0 : 0.3, ease: EASE_OUT, overwrite: true });
      if (iconLines[1]) gsap.to(iconLines[1], { y: 0, rotation: -45, duration: reduce ? 0 : 0.3, ease: EASE_OUT, overwrite: true });
      if (main) { main.setAttribute("inert", ""); main.setAttribute("aria-hidden", "true"); }
      var focusFirst = function () { var f = focusables()[0]; if (f) f.focus(); };
      if (reduce) {
        panel.style.setProperty("--mr", "150%");
        gsap.set(links, { clearProps: "opacity,transform" });
        focusFirst();
        return;
      }
      var state = { r: 0 };
      gsap.timeline({ onComplete: focusFirst })
        .to(state, {
          r: 150, duration: 0.8, ease: EASE_INOUT,
          onUpdate: function () { panel.style.setProperty("--mr", state.r + "%"); }
        }, 0)
        .fromTo(links, { yPercent: 60, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.6, ease: EASE_OUT, stagger: 0.05 }, 0.2);
    }
    function closeMenu(after) {
      if (!open) { if (after) after(); return; }
      open = false;
      menu.setAttribute("aria-hidden", "true");
      openBtn.setAttribute("aria-expanded", "false");
      var done = function () {
        menu.classList.remove("is-open");
        panel.style.setProperty("--mr", "0%");
        gsap.set(links, { clearProps: "opacity,transform" });
        document.documentElement.classList.remove("menu-open");
        if (labelReel) gsap.to(labelReel, { yPercent: 0, duration: reduce ? 0 : 0.3, ease: EASE_OUT, overwrite: true });
        if (iconLines[0]) gsap.to(iconLines[0], { y: -3, rotation: 0, duration: reduce ? 0 : 0.25, ease: EASE_OUT, overwrite: true });
        if (iconLines[1]) gsap.to(iconLines[1], { y: 3, rotation: 0, duration: reduce ? 0 : 0.25, ease: EASE_OUT, overwrite: true });
        if (main) { main.removeAttribute("inert"); main.removeAttribute("aria-hidden"); }
        openBtn.focus();
        if (after) after();
      };
      if (reduce) { done(); return; }
      var state = { r: parseFloat(panel.style.getPropertyValue("--mr")) || 150 };
      gsap.to(state, {
        r: 0, duration: 0.4, ease: "power2.in", overwrite: true,
        onUpdate: function () { panel.style.setProperty("--mr", state.r + "%"); },
        onComplete: done
      });
    }

    on(openBtn, "click", function () { if (open) closeMenu(); else openMenu(); });
    if (closeBtn) on(closeBtn, "click", function () { closeMenu(); });
    links.forEach(function (a) {
      on(a, "click", function (e) {
        e.preventDefault();
        var href = a.getAttribute("href");
        closeMenu(function () {
          var target = href && document.querySelector(href);
          if (target) target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
        });
      });
    });
    on(menu, "click", function (e) { if (e.target === panel) closeMenu(); });
    on(document, "keydown", function (e) {
      if (!open) return;
      if (e.key === "Escape") { e.preventDefault(); closeMenu(); return; }
      if (e.key === "Tab") {
        var f = focusables();
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ══ 17 · CHAPTER GRAMMAR (numeral roll + drawn mark) ═══════ */
  function chapterGrammar() {
    if (!hasST) return;
    $$(".act-head").forEach(function (head) {
      var num = $(".act-num", head);
      if (!num) return;
      var label = num.textContent.trim();
      num.textContent = "";
      var mask = document.createElement("span");
      mask.className = "num-reel";
      var track = document.createElement("span");
      track.className = "num-track";
      var face0 = document.createElement("span");
      face0.textContent = "·";
      var face1 = document.createElement("span");
      face1.textContent = label;
      track.append(face0, face1);
      mask.appendChild(track);
      var mark = document.createElement("span");
      mark.className = "act-mark";
      num.append(mask, mark);
      if (reduceNow()) { mark.style.transform = "scaleX(1)"; return; }
      ScrollTrigger.create({
        trigger: head, start: "clamp(top 85%)", once: true,
        onEnter: function () {
          gsap.to(track, { yPercent: -50, duration: 0.7, ease: EASE_INOUT });
          gsap.to(mark, { scaleX: 1, duration: 0.9, ease: EASE_INOUT }, 0.1);
        }
      });
    });
  }

  /* ══ 18 · THE ONE CURTAIN (lighting blackout at the final seam) ═ */
  function seamCurtain() {
    var contact = $("#contact");
    if (!contact || !hasST || reduceNow()) return;
    if (!window.matchMedia(MQ_DESK).matches) return;
    var curtain = document.createElement("div");
    curtain.className = "seam-curtain";
    curtain.setAttribute("aria-hidden", "true");
    document.body.appendChild(curtain);
    gsap.set(curtain, { yPercent: 100, visibility: "visible" });
    var tl = gsap.timeline({ paused: true });
    tl.to(curtain, { yPercent: 0, duration: 0.5, ease: "none" }, 0)
      .to(curtain, { yPercent: 0, duration: 0.12 }, 0.5)
      .to(curtain, { yPercent: -100, duration: 0.5, ease: "none" }, 0.62);
    ScrollTrigger.create({
      trigger: contact, start: "top bottom", end: "top 40%",
      scrub: 0.5, animation: tl, invalidateOnRefresh: true
    });
  }

  /* ══ boot ═══════════════════════════════════════════════════ */
  function boot() {
    preloader();
    zoneEngine();
    reveals();
    fadeLoads();
    heroPlot();
    heroStage();
    flapBoard();
    actScenes();
    chapterGrammar();
    figureExtras();
    $$("[data-lens]").forEach(function (l) { createLens(l); });
    rackMarquee();
    focusCloser();
    cueStrip();
    floatingNav();
    siteMenu();
    seamCurtain();
    spotCursor();
    copyButtons();
    goButton();

    var refreshTimer = null;
    var { on } = listeners();
    onWidthResize(on, function () {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(function () { if (hasST) ScrollTrigger.refresh(); }, 220);
    });

    // Settle every trigger against the finished layout (splits, sticky tracks).
    if (hasST) requestAnimationFrame(function () { ScrollTrigger.refresh(); });
    document.fonts.ready.then(function () { if (hasST) ScrollTrigger.refresh(); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
