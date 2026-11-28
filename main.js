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

    // Lighting constants for ink-flipping seams (DESIGN.md · The Blackout Rule)
    var BLACK = [lin(12), lin(14), lin(10)];
    var CREAM = [lin(243), lin(238), lin(223)];
    var CREAM_MUTED = [lin(140), lin(148), lin(128)];
    var GOLD = [lin(229), lin(168), lin(60)];
    var SWAP = 0.16;                                                // bg luminance where ink flips

    function render() {
      var k = 0;
      for (var i = 1; i < seam.length; i++) if (seam[i] > 0.001) k = i;
      var a = pal[Math.max(0, k - 1)];
      var b = pal[k];
      var p = k === 0 ? 1 : clamp(seam[k], 0, 1);

      var lightA = lum(a.ink) > 0.35, lightB = lum(b.ink) > 0.35;
      var darkA = lum(a.ink) < 0.25, darkB = lum(b.ink) < 0.25;
      var sameSide = (lightA && lightB) || (darkA && darkB);

      if (sameSide) {                                               // same ink family: shift the wash
        write(mix(a.bg, b.bg, p), mix(a.ink, b.ink, p), mix(a.muted, b.muted, p), mix(a.accent, b.accent, p));
        return;
      }
      // opposite ink families: a lighting cut — A, a black frame, then B.
      // No intermediate ground ever carries text (DESIGN.md · The Blackout Rule).
      if (p < 0.47) { write(a.bg.slice(), a.ink.slice(), a.muted.slice(), a.accent.slice()); return; }
      if (p < 0.53) { write(BLACK.slice(), CREAM.slice(), CREAM_MUTED.slice(), GOLD.slice()); return; }
      write(b.bg.slice(), b.ink.slice(), b.muted.slice(), b.accent.slice());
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
          start: wide ? "top 90%" : "top 72%",
          end: wide ? "top 10%" : "top 28%",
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
              gsap.delayedCall(0.1, function () { tw.play(); });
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
      other: "→$%"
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
        var bp = clamp((p - 0.45) / 0.45, 0, 1);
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
      var handsCfg = hands.map(function (h) {
        return { el: h, cx: h.dataset.hand.charAt(0) === "a" ? 200 : 440, cy: 170,
                 start: h.dataset.hand.charAt(1) === "1" ? 0 : 90,
                 delta: h.dataset.hand.charAt(1) === "1" ? 120 : 640 };
      });
      var lLen = lead.getTotalLength();
      lead.style.strokeDasharray = String(lLen);
      lead.style.strokeDashoffset = String(lLen);
      var readout = $(".fig-readout", svg);
      cfg.render = function (p) {
        lead.style.strokeDashoffset = String(lLen * (1 - clamp(p / 0.7, 0, 1)));
        handsCfg.forEach(function (c) {
          c.el.setAttribute("transform", "rotate(" + (c.start + c.delta * p) + " " + c.cx + " " + c.cy + ")");
        });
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
      var paths = $$("path", svg);
      var dot = $(".plot-accent circle", svg);
      var tl = gsap.timeline({ delay: 0.35 });
      paths.forEach(function (p) {
        var len = p.getTotalLength();
        p.style.strokeDasharray = String(len);
        p.style.strokeDashoffset = String(len);
      });
      tl.to(paths, { strokeDashoffset: 0, duration: 1.1, ease: EASE_INOUT, stagger: 0.045 }, 0);
      if (dot) {
        gsap.set(dot, { scale: 0, transformOrigin: "center" });
        tl.to(dot, { scale: 1, duration: 0.45, ease: EASE_OUT }, 1.05);
      }
      return function () {
        tl.kill();
        paths.forEach(function (p) { p.style.strokeDasharray = ""; p.style.strokeDashoffset = ""; });
        if (dot) gsap.set(dot, { clearProps: "transform" });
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
    var fired = false;
    on(go, "click", function (e) {
      if (fired) return;
      fired = true;
      e.preventDefault();
      go.classList.add("is-go");
      if (cue) cue.textContent = "Go";
      gsap.delayedCall(reduceNow() ? 0.05 : 0.45, function () {
        window.location.href = go.getAttribute("href");
      });
    });
  }

  /* ══ boot ═══════════════════════════════════════════════════ */
  function boot() {
    zoneEngine();
    reveals();
    fadeLoads();
    heroPlot();
    flapBoard();
    actScenes();
    $$("[data-lens]").forEach(function (l) { createLens(l); });
    rackMarquee();
    focusCloser();
    cueStrip();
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
