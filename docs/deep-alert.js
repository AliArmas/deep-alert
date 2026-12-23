(() => {
  // src/deep-alert.js
  var root = globalThis;
  var cfg = {
    sound: "cristal",
    // cristal | marimba | retro | suave | false
    volume: 0.6,
    // 0 a 1
    anim: "spring",
    // spring | drop | flip | jelly | slide
    look: "classic",
    // alertas: classic | solid | cover | glass
    position: "top-right",
    // top|bottom - left|center|right
    duration: 4500,
    // ms; 0 = no se cierra sola
    max: 5,
    // toasts visibles a la vez
    lang: "es",
    // es | en
    text: {}
    // textos propios: { ok, close, region, error }
  };
  var TEXTS = {
    es: { ok: "Aceptar", close: "Cerrar", region: "Notificaciones", error: "Algo salió mal", step: (i, n) => `Paso ${i} de ${n}` },
    en: { ok: "OK", close: "Close", region: "Notifications", error: "Something went wrong", step: (i, n) => `Step ${i} of ${n}` }
  };
  var say = (key) => cfg.text[key] || (TEXTS[cfg.lang] || TEXTS.es)[key];
  var still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function spring(damping, speed) {
    if (!(root.CSS && CSS.supports("transition-timing-function", "linear(0, 1)")))
      return "cubic-bezier(.2,1.4,.4,1)";
    const wd = speed * Math.sqrt(1 - damping * damping), pts = [];
    for (let i = 0; i < 50; i++) {
      const t = i / 50;
      const x = 1 - Math.exp(-damping * speed * t) * (Math.cos(wd * t) + damping * speed / wd * Math.sin(wd * t));
      pts.push(x.toFixed(4));
    }
    return "linear(" + pts.join(",") + ",1)";
  }
  var SOFT = spring(0.62, 13);
  var BOUNCY = spring(0.38, 20);
  var OUT = "cubic-bezier(.4,0,1,1)";
  var ANIMS = {
    spring: () => ({ from: "scale(.55) translateY(24px)", ease: BOUNCY, ms: 900 }),
    drop: () => ({ from: "translateY(-140px) rotate(-9deg)", ease: BOUNCY, ms: 1e3 }),
    flip: () => ({ from: "perspective(700px) rotateX(-95deg)", ease: BOUNCY, ms: 1e3 }),
    slide: (side) => ({ from: `translateX(${side * 120}%)`, ease: SOFT, ms: 700 }),
    jelly: () => ({ ms: 850, ease: "ease-out", frames: [
      { transform: "scale(.3,.3)" },
      { transform: "scale(1.18,.82)" },
      { transform: "scale(.9,1.12)" },
      { transform: "scale(1.06,.95)" },
      { transform: "scale(.98,1.02)" },
      { transform: "none" }
    ] })
  };
  function enter(el2, name, side) {
    if (still()) return el2.animate({ opacity: [0, 1] }, 150);
    const a = (ANIMS[name] || ANIMS.spring)(side || 1);
    el2.animate({ opacity: [0, 1] }, { duration: 160, easing: "ease-out" });
    return el2.animate(
      a.frames || [{ transform: a.from }, { transform: "none" }],
      { duration: a.ms, easing: a.ease }
    );
  }
  function leave(el2, to) {
    return el2.animate(
      { opacity: [1, 0], transform: ["none", still() ? "none" : to || "scale(.85)"] },
      { duration: 190, easing: OUT, fill: "forwards" }
    ).finished.catch(() => {
    });
  }
  function shake(el2) {
    if (!still()) el2.animate({ transform: [0, -10, 9, -7, 5, -2, 0].map((x) => `translateX(${x}px)`) }, 420);
  }
  var ctx;
  var out;
  var analyser;
  function audio() {
    if (!ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      out = ctx.createGain();
      analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      const limit = ctx.createDynamicsCompressor();
      out.connect(limit);
      limit.connect(analyser);
      analyser.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {
    });
    return ctx;
  }
  var TIMBRES = {
    cristal: { wave: "sine", attack: 4e-3, parts: [[1, 0.3, 0.9], [2.76, 0.1, 0.45], [5.4, 0.04, 0.2]] },
    marimba: { wave: "sine", attack: 2e-3, parts: [[0.5, 0.45, 0.4], [2, 0.14, 0.1], [5, 0.05, 0.04]] },
    retro: { wave: "square", attack: 1e-3, parts: [[1, 0.1, 0.13]] },
    suave: { wave: "triangle", attack: 0.05, parts: [[0.5, 0.3, 0.6], [1, 0.12, 0.5]] }
  };
  var TUNES = {
    success: [[659, 0], [784, 0.08], [1047, 0.16]],
    error: [[330, 0], [233, 0.13]],
    warning: [[587, 0], [587, 0.14]],
    info: [[784, 0], [988, 0.09]],
    question: [[587, 0], [880, 0.11]],
    loading: [[523, 0]],
    party: [[523, 0], [659, 0.07], [784, 0.14], [1047, 0.21], [1319, 0.32], [1568, 0.4]],
    tick: [[1175, 0]],
    close: [[440, 0]]
  };
  function play(tune, theme) {
    theme = theme === void 0 ? cfg.sound : theme;
    const t = TIMBRES[theme], notes = TUNES[tune];
    if (!t || !notes || !cfg.volume || !audio()) return;
    out.gain.value = cfg.volume;
    for (const [freq, at] of notes) for (const [mult, vol, dur] of t.parts) {
      const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + at + 0.01;
      o.type = t.wave;
      o.frequency.value = freq * mult;
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(vol, s + t.attack);
      g.gain.exponentialRampToValueAtTime(1e-4, s + t.attack + dur);
      o.connect(g);
      g.connect(out);
      o.start(s);
      o.stop(s + t.attack + dur + 0.02);
    }
  }
  var CSS_TEXT = `
.da{--da-bg:light-dark(#fff,#26222b);--da-ink:light-dark(#1c1620,#f7f2f8);--da-soft:light-dark(#625a68,#b9afbf);
 --da-success:#12a150;--da-error:#e5254b;--da-warning:#ef8a00;--da-info:#2476ee;--da-question:#8a3ffc;--da-loading:#6d6673;
 --da-font:inherit;--da-radius:22px;--c:var(--da-info);font:16px/1.4 var(--da-font);color:var(--da-ink)}
.da *,.da{box-sizing:border-box}
.da[data-type=success],.da [data-type=success]{--c:var(--da-success)}.da[data-type=error],.da [data-type=error]{--c:var(--da-error)}
.da[data-type=warning],.da [data-type=warning]{--c:var(--da-warning)}.da[data-type=info],.da [data-type=info]{--c:var(--da-info)}
.da[data-type=question],.da [data-type=question]{--c:var(--da-question)}.da[data-type=loading],.da [data-type=loading]{--c:var(--da-loading)}
.da-stack{position:fixed;z-index:2147483000;display:flex;flex-direction:column;width:min(384px,100vw - 24px);pointer-events:none}
.da-stack[data-v=top]{top:max(12px,env(safe-area-inset-top));margin-top:var(--da-isle,0px);transition:margin .35s ease-out}.da-stack[data-v=bottom]{bottom:max(12px,env(safe-area-inset-bottom));flex-direction:column-reverse}
.da-stack[data-h=left]{left:12px}.da-stack[data-h=right]{right:12px}.da-stack[data-h=center]{left:50%;margin-left:calc(min(384px,100vw - 24px)/-2)}
.da-slot{padding-block:5px}
.da-toast{pointer-events:auto;position:relative;overflow:hidden;display:flex;align-items:center;gap:13px;padding:14px 12px 14px 14px;border-radius:var(--da-radius);
 background:color-mix(in oklab,var(--c) 9%,var(--da-bg));box-shadow:0 1px 2px #0002,0 14px 34px -8px #0005;touch-action:pan-y;user-select:none;transition:background .3s}
.da-body{flex:1;min-width:0;overflow-wrap:anywhere}.da-t{font-weight:700;margin:0}.da-p{margin:1px 0 0;color:var(--da-soft);font-size:.92em}.da-p:empty{display:none}
.da-ico{flex:none;width:42px;height:42px;overflow:visible}
.da-ico .d{fill:var(--c);transform-origin:24px 24px;animation:da-pop .55s ${BOUNCY} both}
.da-ico .g{fill:none;stroke:#fff;stroke-width:4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 2;animation:da-draw .32s .08s ease-out both}
.da-ico .r{stroke:var(--c);stroke-width:2.5;stroke-linecap:round;stroke-dasharray:.4 2;animation:da-ray .6s .12s ease-out both}
.da-ico .m{transform-origin:24px 24px}
[data-type=error]>.da-ico .m{animation:da-no .45s .2s both}[data-type=warning]>.da-ico .m{transform-origin:24px 4px;animation:da-swing .8s .15s both}
[data-type=info]>.da-ico .m,[data-type=question]>.da-ico .m{animation:da-hop .6s .2s both}
[data-type=loading]>.da-ico .g{stroke-dasharray:.3 .7;animation:none}[data-type=loading]>.da-ico .m{animation:da-spin .8s linear infinite}
@keyframes da-pop{from{transform:scale(0)}}@keyframes da-draw{from{stroke-dashoffset:1.05}to{stroke-dashoffset:0}}
@keyframes da-ray{from{stroke-dashoffset:.4;opacity:1}to{stroke-dashoffset:-1.05;opacity:0}}@keyframes da-spin{to{transform:rotate(1turn)}}
@keyframes da-no{20%{transform:translateX(-5px)}45%{transform:translateX(4px)}70%{transform:translateX(-2px)}}
@keyframes da-swing{20%{transform:rotate(16deg)}45%{transform:rotate(-12deg)}70%{transform:rotate(6deg)}}
@keyframes da-hop{35%{transform:translateY(-7px)}65%{transform:translateY(2px)}}
.da button{font:inherit;font-weight:700;border:0;cursor:pointer;touch-action:manipulation}
.da :focus-visible{outline:3px solid color-mix(in oklab,var(--c) 60%,var(--da-ink));outline-offset:2px}
.da-act{flex:none;min-height:40px;padding:0 14px;border-radius:13px;background:var(--da-ink);color:var(--da-bg)}
.da .da-x{flex:none;width:36px;height:36px;padding:0;border-radius:50%;background:none;color:var(--da-soft);font-weight:400;font-size:22px;line-height:1}.da-x:hover{background:color-mix(in oklab,var(--c) 16%,transparent)}
.da-bar{position:absolute;inset:auto 0 0;height:4px;background:var(--c);transform-origin:left;transform:scaleX(0)}
.da-dlg{border:0;padding:0;margin:auto;background:none;width:min(420px,100vw - 32px);max-width:none;max-height:none;overflow:visible}
.da-dlg::backdrop{background:#120a18a6;animation:da-fade .2s}.da-dlg.bye::backdrop{opacity:0;transition:opacity .19s}@keyframes da-fade{from{opacity:0}}
.da-card{padding:30px 26px 24px;border-radius:32px;background:var(--da-bg);text-align:center;box-shadow:0 30px 80px -12px #0009;max-height:calc(100dvh - 32px);overflow:auto}
.da-card .da-ico{width:88px;height:88px;margin:6px auto 20px;display:block}.da-card .da-t{font-size:1.55rem;line-height:1.15;text-wrap:balance}.da-card .da-p{font-size:1rem;margin-top:8px}
.da-in{width:100%;margin-top:18px;min-height:50px;padding:0 16px;font:inherit;color:inherit;border-radius:15px;border:2px solid color-mix(in oklab,var(--da-ink) 45%,var(--da-bg));background:var(--da-bg)}
.da-err{min-height:1.4em;margin:6px 0 0;color:light-dark(#c01238,#ff8fa3);font-size:.9em}
.da-btns{display:flex;gap:10px;margin-top:22px}.da-btns button{flex:1;min-height:50px;padding:6px 14px;border-radius:16px;position:relative;overflow:hidden;transition:scale .15s}.da-btns button:active{scale:.96}
.da-ok{background:color-mix(in oklab,var(--c) 78%,#000);color:#fff;touch-action:none}.da-no{background:color-mix(in oklab,var(--da-ink) 11%,var(--da-bg));color:inherit}
.da-fill{position:absolute;inset:0;background:#0006;transform:scaleX(0);transform-origin:left}.da-ok span{position:relative}
.da-island{position:fixed;z-index:2147483001;top:max(12px,env(safe-area-inset-top));left:50%;translate:-50% 0;width:max-content;max-width:min(420px,100vw - 24px);border-radius:30px;background:#000;color:#fff;overflow:hidden;box-shadow:0 0 0 1px #fff3,0 16px 40px -10px #0008;--da-soft:#c4bccb;cursor:pointer}
.da-row{display:flex;align-items:center;gap:12px;padding:9px 24px 9px 9px;width:max-content;max-width:min(420px,100vw - 24px)}
.da-conf{position:fixed;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;background:none;pointer-events:none;z-index:2147483002}
.da-card{position:relative}.da-err:empty{display:none}
.da-card[data-look=classic] .da-ico,.da-card[data-look=glass] .da-ico{width:96px;height:96px}
.da-card[data-look=classic] .d,.da-card[data-look=glass] .d{fill:color-mix(in oklab,var(--c) 9%,transparent);stroke:var(--c);stroke-width:2.6;stroke-dasharray:1;animation:da-ring .55s cubic-bezier(.2,.8,.3,1) both}
@keyframes da-ring{from{transform:rotate(-200deg) scale(.4);opacity:0}}
.da-card[data-look=classic] .g,.da-card[data-look=glass] .g{stroke:var(--c);stroke-width:3.4;animation-delay:.1s}
.da-card[data-look=classic] .r,.da-card[data-look=glass] .r{animation-delay:.2s}
.da-card[data-look=classic] .m,.da-card[data-look=glass] .m{animation-delay:.25s!important}
.da-card[data-look=classic] .da-btns,.da-card[data-look=glass] .da-btns{justify-content:center;flex-wrap:wrap}.da-card[data-look=classic] .da-btns button,.da-card[data-look=glass] .da-btns button{flex:0 1 auto;min-width:116px}
.da-card[data-look=cover]{padding-top:34px;background:radial-gradient(130% 176px at 50% 0,var(--c) 99.4%,var(--da-bg) 100%) no-repeat var(--da-bg)}
.da-card[data-look=cover] .da-ico{margin-bottom:62px}.da-card[data-look=cover] .d{fill:#fff}.da-card[data-look=cover] .g{stroke:var(--c)}.da-card[data-look=cover] .r{stroke:#fff}
.da-card[data-look=glass]{background:color-mix(in srgb,var(--da-bg) 80%,transparent);backdrop-filter:blur(20px) saturate(1.7);-webkit-backdrop-filter:blur(20px) saturate(1.7);box-shadow:inset 0 0 0 1.5px #ffffff80,0 30px 80px -12px #0009;--da-soft:var(--da-ink)}
.da-deny{background:none;color:inherit;box-shadow:inset 0 0 0 2px color-mix(in oklab,var(--da-ink) 45%,var(--da-bg))}
.da-dots{display:flex;justify-content:center;gap:7px;margin:0 0 30px}.da-dots i{width:9px;height:9px;border-radius:9px;background:color-mix(in oklab,var(--da-ink) 25%,var(--da-bg))}.da-dots .on{width:28px;background:var(--c)}
.da-card[data-look=cover] .da-dots i{background:#fff8}.da-card[data-look=cover] .da-dots .on{background:#fff}
.da-btns button:disabled{cursor:progress;opacity:.55}.da-btns .busy:disabled{opacity:1}.busy span{opacity:0}.busy::after{content:"";position:absolute;inset:0;margin:auto;width:22px;height:22px;border-radius:50%;border:3px solid #fff5;border-top-color:#fff;animation:da-spin .7s linear infinite}
div.da-dlg{width:100%;max-width:420px}
@media(prefers-reduced-motion:reduce){.da *{animation-duration:.01ms!important;animation-delay:0s!important}[data-type=loading]>.da-ico .m{animation:none!important}}`;
  function styles() {
    if (document.getElementById("deep-alert-css")) return;
    const s = document.createElement("style");
    s.id = "deep-alert-css";
    s.textContent = CSS_TEXT;
    document.head.prepend(s);
  }
  var el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  var GLYPHS = {
    success: ["M14.5 25l6.5 6.5L34 17.5"],
    error: ["M17 17l14 14", "M31 17L17 31"],
    warning: ["M24 13v13", "M24 34v.1"],
    info: ["M24 14v.1", "M24 22v12"],
    question: ["M18.5 19a5.6 5.6 0 1 1 8.6 4.7c-2 1.3-3.1 2.2-3.1 4.3", "M24 34.6v.1"],
    loading: ["M24 13a11 11 0 1 1-.01 0"]
  };
  function icon(type, rays) {
    let h = "";
    if (rays) for (let i = 0; i < 12; i++) h += `<path class="r" pathLength="1" d="M24-1V-11" transform="rotate(${i * 30} 24 24)"/>`;
    h += '<circle class="d" pathLength="144" cx="24" cy="24" r="23"/><g class="m">' + (GLYPHS[type] || GLYPHS.info).map((d) => `<path class="g" pathLength="1" d="${d}"/>`).join("") + "</g>";
    const t = document.createElement("template");
    t.innerHTML = `<svg class="da-ico" viewBox="0 0 48 48" aria-hidden="true">${h}</svg>`;
    return t.content.firstChild;
  }
  var norm = (a, b) => typeof a === "string" ? Object.assign({ title: a }, b) : Object.assign({}, a);
  var stacks = {};
  function stack(pos) {
    if (stacks[pos] && stacks[pos].isConnected) return stacks[pos];
    const [v, h] = pos.split("-"), s = el("section", "da da-stack");
    s.dataset.v = v;
    s.dataset.h = h || "center";
    s.setAttribute("aria-label", say("region"));
    s.setAttribute("aria-live", "polite");
    document.body.append(s);
    return stacks[pos] = s;
  }
  function reflow(s, change) {
    const before = new Map([...s.children].map((c) => [c, c.getBoundingClientRect().top]));
    change();
    if (!still()) for (const [c, top] of before) {
      const d = c.isConnected ? top - c.getBoundingClientRect().top : 0;
      if (d) c.animate({ translate: [`0 ${d}px`, "0 0"] }, { duration: 600, easing: SOFT });
    }
  }
  function toast(a, b) {
    styles();
    let o = Object.assign({ type: "info" }, norm(a, b));
    const pos = o.position || cfg.position, s = stack(pos);
    const side = s.dataset.h === "left" ? -1 : 1;
    const slot = el("div", "da-slot"), card = el("div", "da-toast"), body = el("div", "da-body");
    const title = el("p", "da-t"), text = el("p", "da-p"), bar = el("div", "da-bar"), x = el("button", "da-x", "×");
    let ico = icon(o.type), act, timer, closed = false, done;
    const onClosed = new Promise((r) => done = r);
    x.type = "button";
    x.setAttribute("aria-label", say("close"));
    body.append(title, text);
    card.append(ico, body, x, bar);
    slot.append(card);
    function paint(sound) {
      card.dataset.type = o.type;
      if (o.type === "error") card.setAttribute("role", "alert");
      else card.removeAttribute("role");
      title.textContent = o.title || "";
      text.textContent = o.text || "";
      if (act) {
        act.remove();
        act = null;
      }
      if (o.action) {
        act = el("button", "da-act", o.action.label);
        act.type = "button";
        act.onclick = () => {
          close("action");
          if (o.action.onClick) o.action.onClick();
        };
        x.before(act);
      }
      if (timer) {
        timer.onfinish = null;
        timer.cancel();
        timer = null;
      }
      const ms = o.duration != null ? o.duration : o.type === "loading" ? 0 : cfg.duration;
      if (ms > 0 && ms !== Infinity) {
        timer = bar.animate({ transform: ["scaleX(1)", "scaleX(0)"] }, ms);
        timer.onfinish = () => close("timeout");
        if (card.matches(":hover")) timer.pause();
      }
      if (sound !== false) play(o.type, o.sound);
    }
    function close(why, dir) {
      if (closed) return onClosed;
      closed = true;
      slot.dataset.closing = 1;
      if (timer) {
        timer.onfinish = null;
        timer.pause();
      }
      leave(card, dir ? `translateX(${dir * 120}%)` : 0).then(() => {
        reflow(s, () => slot.remove());
        if (o.onClose) o.onClose(why || "api");
        done(why || "api");
      });
      return onClosed;
    }
    function update(n) {
      if (closed) return;
      const old = o.type;
      o = Object.assign({}, o, n);
      if (o.type !== old) {
        const i = icon(o.type);
        ico.replaceWith(i);
        ico = i;
      }
      reflow(s, () => paint(o.type !== old ? void 0 : false));
      if (o.type !== old && !still()) card.animate({ transform: ["scale(1.05)", "none"] }, { duration: 500, easing: BOUNCY });
    }
    let hover = false, focus = false, start = null;
    const hold = () => {
      if (timer && !closed) hover || focus ? timer.pause() : timer.play();
    };
    card.onpointerenter = (e) => {
      if (e.pointerType === "mouse") {
        hover = true;
        hold();
      }
    };
    card.onpointerleave = () => {
      hover = false;
      hold();
    };
    card.addEventListener("focusin", () => {
      focus = true;
      hold();
    });
    card.addEventListener("focusout", () => {
      focus = false;
      hold();
    });
    card.onpointerdown = (e) => {
      if (e.button || e.target.closest("button")) return;
      start = e.clientX;
      card.setPointerCapture(e.pointerId);
      if (timer) timer.pause();
    };
    card.onpointermove = (e) => {
      if (start != null) card.style.translate = e.clientX - start + "px 0";
    };
    card.onpointerup = card.onpointercancel = (e) => {
      if (start == null) return;
      const d = e.clientX - start;
      start = null;
      if (e.type === "pointerup" && Math.abs(d) > 90) return close("swipe", Math.sign(d));
      card.style.translate = "";
      if (d && !still()) card.animate({ translate: [d + "px 0", "0 0"] }, { duration: 600, easing: BOUNCY });
      hold();
    };
    x.onclick = () => close("button");
    const live = [...s.children].filter((c) => !c.dataset.closing);
    if (live.length >= cfg.max) live[live.length - 1]._close("max");
    slot._close = close;
    reflow(s, () => s.prepend(slot));
    paint();
    enter(card, o.anim || cfg.anim, side);
    return { close, update, closed: onClosed, el: card, _bar: bar };
  }
  function promise(p, m) {
    const pick = (v, arg) => {
      v = typeof v === "function" ? v(arg) : v;
      return typeof v === "string" ? { title: v } : v;
    };
    const t = toast(Object.assign({ type: "loading" }, pick(m.loading)));
    p = typeof p === "function" ? p() : p;
    return p.then(
      (v) => {
        t.update(Object.assign({ type: "success", text: "" }, pick(m.success, v)));
        return v;
      },
      (e) => {
        t.update(Object.assign({ type: "error", text: "" }, pick(m.error, e)));
        throw e;
      }
    );
  }
  function progress(a, b) {
    const t = toast(Object.assign({ type: "loading", text: "0%" }, norm(a, b)));
    t._bar.style.transition = "transform .25s";
    return {
      set(n) {
        n = Math.max(0, Math.min(100, n));
        t._bar.style.transform = `scaleX(${n / 100})`;
        t.update({ text: Math.round(n) + "%" });
      },
      done(title) {
        t._bar.style.transform = "";
        t.update({ type: "success", title, text: "" });
      },
      fail(title) {
        t._bar.style.transform = "";
        t.update({ type: "error", title, text: "" });
      },
      close: t.close
    };
  }
  var alert = (a, b) => dialog([norm(a, b)]).then((x) => x.last);
  var steps = (list) => dialog(list).then((x) => ({ ok: x.last.ok, values: x.values }));
  function dialog(list) {
    styles();
    return new Promise((resolve) => {
      const mount = list[0].mount, d = el(mount ? "div" : "dialog", "da da-dlg"), card = el("form", "da-card");
      const id = "da" + Math.random().toString(36).slice(2), values = [];
      let o, input, err, no, ok, bar, timer, busy = false, ended = false, index = 0, result = null;
      card.noValidate = true;
      d.append(card);
      d.setAttribute("aria-labelledby", id);
      function build(next) {
        o = Object.assign({ type: "info", confirmText: say("ok"), look: cfg.look }, next);
        input = err = no = null;
        card.replaceChildren();
        card.dataset.type = o.type;
        card.dataset.look = o.look;
        if (list.length > 1 && !result) {
          const dots = el("div", "da-dots");
          dots.setAttribute("role", "img");
          dots.setAttribute("aria-label", say("step")(index + 1, list.length));
          list.forEach((_, i) => dots.append(el("i", i === index ? "on" : "")));
          card.append(dots);
        }
        const h = el("h2", "da-t", o.title);
        h.id = id;
        card.append(icon(o.type, true), h);
        if (o.text) {
          const p = el("p", "da-p", o.text);
          p.id = id + "p";
          d.setAttribute("aria-describedby", p.id);
          card.append(p);
        } else d.removeAttribute("aria-describedby");
        if (o.input) {
          input = Object.assign(el("input", "da-in"), { type: "text" }, o.input === true ? {} : o.input);
          input.setAttribute("aria-label", input.placeholder || o.title);
          card.append(input);
        }
        if (o.input || o.onConfirm) {
          err = el("p", "da-err");
          err.setAttribute("role", "alert");
          card.append(err);
        }
        const btns = el("div", "da-btns");
        const add = (text, cls, why) => {
          const b = el("button", cls, text);
          b.type = "button";
          b.onclick = () => end(why);
          btns.append(b);
          return b;
        };
        if (o.cancelText) no = add(o.cancelText, "da-no", "cancel");
        if (o.denyText) add(o.denyText, "da-deny", "deny");
        ok = el("button", "da-ok");
        ok.append(el("i", "da-fill"), el("span", "", o.confirmText));
        ok.type = o.hold ? "button" : "submit";
        if (o.hold) holdable();
        btns.append(ok);
        bar = el("div", "da-bar");
        card.append(btns, bar);
        if (timer) {
          timer.onfinish = null;
          timer.cancel();
          timer = null;
        }
        if (o.timer) {
          timer = bar.animate({ transform: ["scaleX(1)", "scaleX(0)"] }, o.timer);
          timer.onfinish = () => end("timer");
        }
      }
      function ready() {
        if (!mount) (input || o.hold && no || ok).focus();
        if (!mount || index || result) play(o.confetti ? "party" : o.type, o.sound);
        if (o.confetti && !mount) confetti();
      }
      function morph(next) {
        const from = card.offsetHeight;
        build(next);
        const to = card.offsetHeight;
        if (!still()) {
          card.style.overflow = "hidden";
          card.animate({ height: [from + "px", to + "px"] }, { duration: 650, easing: SOFT }).onfinish = () => {
            card.style.overflow = "";
          };
          [...card.children].forEach((c, i) => c !== bar && c.animate({ opacity: [0, 1], translate: ["36px 0", "0 0"] }, { duration: 420, delay: i * 35, easing: SOFT, fill: "backwards" }));
        }
        ready();
      }
      function fail(msg) {
        if (err) err.textContent = msg;
        shake(card);
        play("error", o.sound);
        if (input) {
          input.setAttribute("aria-invalid", "true");
          input.focus();
        }
      }
      async function submit() {
        if (busy || ended) return;
        const v = input ? input.value : void 0, bad = !result && input && o.validate && o.validate(v);
        if (bad) return fail(bad);
        if (o.onConfirm && !result) {
          busy = true;
          err.textContent = "";
          const all = [...card.querySelectorAll("button,input")];
          all.forEach((b) => b.disabled = true);
          ok.classList.add("busy");
          card.setAttribute("aria-busy", "true");
          if (timer) timer.pause();
          let next, wrong;
          try {
            next = await o.onConfirm(v);
          } catch (e) {
            wrong = e && e.message || say("error");
          }
          busy = false;
          card.removeAttribute("aria-busy");
          if (wrong) {
            all.forEach((b) => b.disabled = false);
            ok.classList.remove("busy");
            if (o.hold) ok.stop();
            if (timer) timer.play();
            return fail(wrong);
          }
          if (next && next.title) {
            result = { ok: true, value: v, reason: "confirm" };
            values.push(v);
            return morph(Object.assign({ type: "success", look: o.look }, next));
          }
        }
        end("confirm", v);
      }
      function end(reason, value) {
        if (busy || ended) return;
        const yes = reason === "confirm";
        if (yes && !result) {
          values.push(value);
          if (index + 1 < list.length) return morph(list[++index]);
        }
        ended = true;
        if (timer) {
          timer.onfinish = null;
          timer.pause();
        }
        play(yes ? "tick" : "close", o.sound);
        const last = result || { ok: yes, value: yes ? value : void 0, reason };
        if (mount) return resolve({ last, values });
        d.classList.add("bye");
        leave(card).then(() => {
          if (d.open) d.close();
          d.remove();
          resolve({ last, values });
        });
      }
      function holdable() {
        let run = null;
        const b = ok, ms = o.hold === true ? 1200 : o.hold, fill = b.firstChild;
        const go = () => {
          if (run || ended || busy) return;
          run = fill.animate({ transform: ["scaleX(0)", "scaleX(1)"] }, { duration: ms, fill: "forwards" });
          run.onfinish = submit;
        };
        b.stop = () => {
          if (run && !ended && !busy) {
            run.onfinish = null;
            run.cancel();
            run = null;
          }
        };
        b.onpointerdown = (e) => {
          if (!e.button) go();
        };
        b.onpointerup = b.onpointerleave = b.onpointercancel = b.onblur = b.stop;
        b.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            go();
          }
        };
        b.onkeyup = b.stop;
        b.oncontextmenu = (e) => e.preventDefault();
      }
      card.onsubmit = (e) => {
        e.preventDefault();
        if (!o.hold) submit();
      };
      card.onpointerenter = () => {
        if (timer && !busy && !ended) timer.pause();
      };
      card.onpointerleave = () => {
        if (timer && !busy && !ended) timer.play();
      };
      build(list[0]);
      if (mount) mount.replaceChildren(d);
      else {
        d.oncancel = (e) => {
          e.preventDefault();
          if (o.dismissible !== false) end("dismiss");
        };
        d.onclose = () => {
          busy = false;
          end("dismiss");
        };
        d.onpointerdown = (e) => {
          if (e.target === d && o.dismissible !== false) end("dismiss");
        };
        document.body.append(d);
        d.showModal();
      }
      ready();
      enter(card, o.anim || cfg.anim, 1);
    });
  }
  var isle;
  var isleTimer;
  function island(a, b) {
    styles();
    const o = Object.assign({ type: "info" }, norm(a, b));
    const was = isle && isle.getBoundingClientRect();
    if (!isle) {
      isle = el("div", "da da-island");
      isle.setAttribute("role", "status");
      isle.onclick = shut;
      document.body.append(isle);
    }
    const me = isle, row = el("div", "da-row"), body = el("div", "da-body");
    row.dataset.type = o.type;
    body.append(el("p", "da-t", o.title), el("p", "da-p", o.text));
    row.append(icon(o.type), body);
    me.replaceChildren(row);
    const now = me.getBoundingClientRect();
    document.documentElement.style.setProperty("--da-isle", now.height + 8 + "px");
    if (still()) me.animate({ opacity: [0, 1] }, 150);
    else {
      const w = was ? was.width : 44, h = was ? was.height : 44;
      me.animate({ width: [w + "px", now.width + "px"], height: [h + "px", now.height + "px"] }, { duration: 850, easing: SOFT });
      if (!was) me.animate({ transform: ["translateY(-70px) scale(.5)", "none"] }, { duration: 700, easing: SOFT });
      body.animate({ opacity: [0, 0, 1], transform: ["translateX(-14px)", "translateX(-14px)", "none"] }, { duration: 420, easing: "ease-out" });
    }
    play(o.type, o.sound);
    clearTimeout(isleTimer);
    const ms = o.duration != null ? o.duration : o.type === "loading" ? 0 : cfg.duration;
    if (ms > 0 && ms !== Infinity) isleTimer = setTimeout(shut, ms);
    return { close: () => {
      if (isle === me) shut();
    } };
  }
  function shut() {
    if (!isle) return;
    clearTimeout(isleTimer);
    const me = isle, r = me.getBoundingClientRect();
    isle = null;
    document.documentElement.style.removeProperty("--da-isle");
    if (still()) return void me.remove();
    me.animate(
      { width: [r.width + "px", "44px"], height: [r.height + "px", "44px"], opacity: [1, 1, 0], transform: ["none", "none", "translateY(-60px) scale(.5)"] },
      { duration: 380, easing: "ease-in", fill: "forwards" }
    ).onfinish = () => me.remove();
  }
  function confetti(o) {
    if (still()) return;
    styles();
    o = Object.assign({ count: 140, colors: ["#ff4d6d", "#ffc22e", "#12a150", "#2476ee", "#8a3ffc", "#ff8a3d"] }, o);
    const c = el("canvas", "da-conf"), g = c.getContext("2d"), W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, 2);
    c.width = W * k;
    c.height = H * k;
    g.scale(k, k);
    c.setAttribute("aria-hidden", "true");
    document.body.append(c);
    if (c.showPopover) {
      c.popover = "manual";
      try {
        c.showPopover();
      } catch (e) {
      }
    }
    const R = Math.random, power = Math.min(H, 900) / 48;
    const bits = Array.from({ length: o.count }, (_, i) => {
      const left = i % 2, a = (left ? -1 : -Math.PI + 1) + (R() - 0.5) * 0.8, v = power * (0.6 + R() * 0.75);
      return { x: left ? 0 : W, y: H * 0.8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: R() * 6, s: 5 + R() * 7, q: R() * 0.3 - 0.15, c: o.colors[i % o.colors.length], round: R() < 0.3 };
    });
    let last = performance.now(), life = 0;
    (function frame(t) {
      const f = Math.min(Math.max(t - last, 0), 40) / 16.7;
      last = t;
      life += f;
      g.clearRect(0, 0, W, H);
      let alive = false;
      for (const b of bits) {
        b.vy += 0.34 * f;
        b.vx *= Math.pow(0.985, f);
        b.vy *= Math.pow(0.985, f);
        b.x += b.vx * f;
        b.y += b.vy * f;
        b.r += b.q * f;
        if (b.y < H + 20) alive = true;
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.r);
        g.scale(1, Math.cos(b.r * 2.3));
        g.fillStyle = b.c;
        if (b.round) {
          g.beginPath();
          g.arc(0, 0, b.s / 2, 0, 7);
          g.fill();
        } else g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * 0.66);
        g.restore();
      }
      if (alive && life < 400) requestAnimationFrame(frame);
      else c.remove();
    })(last);
  }
  var of = (type) => (a, b) => toast(Object.assign(norm(a, b), { type }));
  var api = {
    config: (o) => Object.assign(cfg, o),
    toast,
    promise,
    progress,
    alert,
    steps,
    island,
    confetti,
    play,
    success: of("success"),
    error: of("error"),
    warning: of("warning"),
    info: of("info"),
    closeAll: () => Object.values(stacks).forEach((s) => [...s.children].forEach((c) => c._close("api"))),
    get analyser() {
      return analyser;
    }
  };
  var nothing = () => {
  };
  var handle = { close: () => Promise.resolve("server"), update: nothing, set: nothing, done: nothing, fail: nothing, closed: Promise.resolve("server") };
  var server = {
    config: api.config,
    confetti: nothing,
    play: nothing,
    closeAll: nothing,
    analyser: void 0,
    promise: (p) => typeof p === "function" ? p() : p,
    alert: () => Promise.resolve({ ok: false, value: void 0, reason: "dismiss" }),
    steps: () => Promise.resolve({ ok: false, values: [] })
  };
  for (const k of ["toast", "progress", "island", "success", "error", "warning", "info"]) server[k] = () => handle;
  var DeepAlert = typeof document === "undefined" ? server : api;
  var deep_alert_default = DeepAlert;

  // src/global.js
  globalThis.DeepAlert = deep_alert_default;
})();
/*! deep-alert (MIT) - Hecho por el equipo de DeepCode - https://deepcode.com.mx
 *  Alertas y notificaciones animadas con sonido, sin dependencias.
 *  Todo texto se inserta con textContent: es seguro pasar datos de usuarios. */
