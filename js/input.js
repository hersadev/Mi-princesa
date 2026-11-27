'use strict';

// Teclado: "down" = tecla mantenida; "pressed" = pulsada en este frame.
// En el móvil los dedos hacen de teclas: el derecho mantiene → y el izquierdo ESPACIO.
const Input = {
  down: new Set(),
  pressed: new Set(),

  init() {
    const block = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'];
    addEventListener('keydown', (e) => {
      if (block.includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
      Touch.used = false; // si juegas con teclado, los textos vuelven a hablar de teclas
      Sfx.unlock();
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => { this.down.clear(); Touch.clear(); });
  },

  isDown(code) { return this.down.has(code) || Touch.holds(code); },
  wasPressed(code) { return this.pressed.has(code); },
  endFrame() { this.pressed.clear(); Touch.tap = Touch.jumped = false; },
};

// ===== Pantalla táctil =====
// Mitad izquierda de la pantalla: saltar (mantén el dedo para saltar más alto).
// Mitad derecha: avanzar. Si deslizas ese dedo hacia la izquierda, retrocedes.
const Touch = {
  used: (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })(),
  ptrs: new Map(),   // id → { zone: 'run' | 'jump', x0, x }
  tap: false,        // toque nuevo en este frame (sirve de "confirmar" en los menús)
  jumped: false,     // dedo nuevo en la mitad de saltar en este frame
  BACK: 28,          // px de pantalla que hay que deslizar a la izquierda para retroceder

  start(e) {
    const zone = e.clientX < innerWidth / 2 ? 'jump' : 'run';
    this.ptrs.set(e.pointerId, { zone, x0: e.clientX, x: e.clientX });
    if (zone === 'jump') this.jumped = true;
    this.tap = true;
  },

  move(e) {
    const p = this.ptrs.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX;
    // el punto de partida sigue al dedo hacia la derecha: así volver a avanzar es inmediato
    if (p.zone === 'run' && p.x > p.x0) p.x0 = p.x;
  },

  end(e) { this.ptrs.delete(e.pointerId); },
  clear() { this.ptrs.clear(); },

  holds(code) {
    for (const p of this.ptrs.values()) {
      if (code === 'Space' && p.zone === 'jump') return true;
      if (p.zone !== 'run') continue;
      const back = p.x0 - p.x > this.BACK;
      if (code === 'ArrowRight' && !back) return true;
      if (code === 'ArrowLeft' && back) return true;
    }
    return false;
  },

  // para dibujar los indicadores: qué dedo está apretado
  active(zone) {
    for (const p of this.ptrs.values()) if (p.zone === zone) return true;
    return false;
  },
};
