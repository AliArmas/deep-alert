// DeepUI: comportamiento de los botones. Hecho por DeepCode.
// Se activa solo con las clases, también en botones agregados después.
globalThis.DeepUI = (() => {
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // Cambia solo el texto del botón y conserva su ancho
  const label = btn => {
    const node = [...btn.childNodes].reverse().find(n => n.nodeType === 3 && n.data.trim());
    const first = node ? node.data : '';
    return text => {
      if (!node) return;
      if (text != null) btn.style.minWidth = Math.max(btn.offsetWidth, parseFloat(btn.style.minWidth) || 0) + 'px';
      node.data = text == null ? first : text;
    };
  };

  // Avisa a los lectores de pantalla
  let live;
  const say = text => {
    if (!live) {
      live = document.createElement('div');
      live.setAttribute('role', 'status');
      live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
    }
    if (!live.isConnected) document.body.append(live);
    live.textContent = text;
  };

  // Lanza un evento. Con e.detail.wait(promesa) el botón espera a que termines
  const emit = (btn, name) => {
    const jobs = [];
    btn.dispatchEvent(new CustomEvent('dui:' + name, { bubbles: true, detail: { wait: p => jobs.push(p) } }));
    return Promise.all(jobs);
  };
  const shake = btn => still() || btn.animate({ translate: ['0', '-9px', '8px', '-5px', '3px', '0'] }, 400);

  const effects = {
    jelly(btn) {
      btn.addEventListener('click', () => {
        if (!still()) btn.animate({ scale: ['1', '1.2 .78', '.88 1.16', '1.08 .94', '.97 1.03', '1'] }, { duration: 650, easing: 'ease-out' });
      });
    },

    ink(btn) {
      const point = e => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty('--dui-x', e.clientX - r.left + 'px');
        btn.style.setProperty('--dui-y', e.clientY - r.top + 'px');
      };
      btn.addEventListener('pointerenter', point);
      btn.addEventListener('pointerleave', point);
    },

    magnet(btn) {
      let dx = 0, dy = 0;
      const move = e => {
        if (!btn.isConnected) return removeEventListener('pointermove', move);
        if (e.pointerType === 'touch' || still()) return;
        const r = btn.getBoundingClientRect();
        const x = e.clientX - (r.left - dx + r.width / 2), y = e.clientY - (r.top - dy + r.height / 2);
        const near = Math.abs(x) < r.width / 2 + 50 && Math.abs(y) < r.height / 2 + 50;
        dx = near ? x * .3 : 0;
        dy = near ? y * .3 : 0;
        btn.style.translate = near ? `${dx}px ${dy}px` : '';
      };
      addEventListener('pointermove', move);
    },

    load(btn) {
      btn.addEventListener('click', async () => {
        if (btn.dataset.state) return;
        btn.style.width = btn.offsetWidth + 'px';
        btn.offsetWidth; // fija el ancho antes de encogerlo
        btn.dataset.state = 'busy';
        btn.setAttribute('aria-busy', 'true');
        btn.style.width = btn.offsetHeight + 'px';
        const full = btn.style.width;
        try {
          await emit(btn, 'action');
          btn.dataset.state = 'done';
          say(btn.dataset.done || 'Listo');
          await wait(1300);
        } catch (err) {
          say(btn.dataset.error || 'Algo salió mal');
          shake(btn);
        }
        delete btn.dataset.state;
        btn.removeAttribute('aria-busy');
        btn.style.width = '';
        const to = btn.offsetWidth + 'px';
        if (!still()) btn.animate({ width: [full, to] }, { duration: 350, easing: 'ease-out' });
      });
    },

    hold(btn) {
      const text = label(btn), ms = Number(btn.dataset.hold) || 1200;
      let timer;
      btn.style.setProperty('--dui-ms', ms + 'ms');
      const start = () => {
        if (btn.dataset.state || btn.disabled) return;
        btn.dataset.state = 'holding';
        timer = setTimeout(async () => {
          btn.dataset.state = 'done';
          text(btn.dataset.done || 'Listo');
          say(btn.dataset.done || 'Listo');
          try { await emit(btn, 'confirm'); await wait(1600); } catch { shake(btn); }
          text();
          delete btn.dataset.state;
        }, ms);
      };
      const stop = () => {
        if (btn.dataset.state !== 'holding') return;
        clearTimeout(timer);
        delete btn.dataset.state;
      };
      btn.addEventListener('pointerdown', e => { if (e.button === 0) start(); });
      for (const e of ['pointerup', 'pointerleave', 'pointercancel', 'blur', 'keyup']) btn.addEventListener(e, stop);
      btn.addEventListener('keydown', e => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) start(); });
      btn.addEventListener('contextmenu', e => e.preventDefault());
    },

    twice(btn) {
      const text = label(btn);
      let timer;
      const reset = () => { delete btn.dataset.state; text(); };
      btn.addEventListener('click', async () => {
        if (btn.dataset.state === 'done') return;
        clearTimeout(timer);
        if (btn.dataset.state === 'ask') {
          btn.dataset.state = 'done';
          text(btn.dataset.done || 'Listo');
          say(btn.dataset.done || 'Listo');
          try { await emit(btn, 'confirm'); await wait(1600); } catch { shake(btn); }
          reset();
        } else {
          btn.dataset.state = 'ask';
          text(btn.dataset.ask || '¿Seguro?');
          say(btn.dataset.ask || '¿Seguro?');
          timer = setTimeout(reset, 3000);
        }
      });
    },

    copy(btn) {
      const text = label(btn);
      let timer;
      btn.addEventListener('click', async () => {
        let msg = btn.dataset.done || 'Copiado';
        try {
          await navigator.clipboard.writeText(btn.dataset.copy || '');
          btn.dataset.state = 'done';
        } catch {
          msg = btn.dataset.error || 'No se pudo';
        }
        text(msg);
        say(msg);
        clearTimeout(timer);
        timer = setTimeout(() => { delete btn.dataset.state; text(); }, 1600);
      });
    },

    like(btn) {
      if (!btn.hasAttribute('aria-pressed')) btn.setAttribute('aria-pressed', 'false');
      btn.addEventListener('click', () => {
        const on = btn.getAttribute('aria-pressed') !== 'true';
        btn.setAttribute('aria-pressed', on);
        if (btn.dataset.count) btn.dataset.count = Number(btn.dataset.count) + (on ? 1 : -1);
        emit(btn, on ? 'like' : 'unlike');
        if (!on || still()) return;
        for (let i = 0; i < 10; i++) {
          const dot = document.createElement('i'), a = i / 10 * Math.PI * 2;
          dot.className = 'dui-dot';
          btn.append(dot);
          dot.animate(
            { transform: ['translate(-50%, -50%)', `translate(${Math.cos(a) * 46}px, ${Math.sin(a) * 46}px) scale(0)`] },
            { duration: 650, easing: 'cubic-bezier(.1, .7, .3, 1)' }
          ).onfinish = () => dot.remove();
        }
      });
    },

    download(btn) {
      const text = label(btn);
      bars.set(btn, n => {
        if (n == null) {
          delete btn.dataset.state;
          btn.style.removeProperty('--dui-p');
          return text();
        }
        n = Math.max(0, Math.min(100, Math.round(n)));
        btn.dataset.state = n < 100 ? 'busy' : 'done';
        btn.style.setProperty('--dui-p', n / 100);
        text(n < 100 ? n + '%' : btn.dataset.done || 'Listo');
        if (n === 100) { say(btn.dataset.done || 'Listo'); setTimeout(bars.get(btn), 1500); }
      });
      btn.addEventListener('click', () => { if (!btn.dataset.state) emit(btn, 'action'); });
    }
  };
  const bars = new WeakMap(), ready = new WeakSet();

  const init = (root = document) => {
    const all = [...root.querySelectorAll('.dui-btn')];
    if (root.matches && root.matches('.dui-btn')) all.push(root);
    for (const btn of all) {
      if (ready.has(btn)) continue;
      ready.add(btn);
      for (const name in effects) if (btn.classList.contains('dui-' + name)) effects[name](btn);
    }
  };

  if (typeof document !== 'undefined') {
    init();
    new MutationObserver(list => {
      for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) init(n);
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  // progress(btn, 40) llena un dui-download; progress(btn, null) lo regresa al inicio
  return { init, progress: (btn, n) => { init(btn); const set = bars.get(btn); if (set) set(n); } };
})();
