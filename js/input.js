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
// Mitad derecha: avanzar, salvo sobre el botón de ir hacia atrás (abajo, a la izquierda del de
// avanzar). El dedo derecho puede pasar de uno a otro sin levantarse.
const Touch = {
  used: (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })(),
  ptrs: new Map(),   // id → { zone: 'run' | 'back' | 'jump' }
  tap: false,        // toque nuevo en este frame (sirve de "confirmar" en los menús)
  jumped: false,     // dedo nuevo en la mitad de saltar en este frame
  inBack: () => false, // lo define game.js: ¿este punto de la pantalla cae en el botón de atrás?

  start(e) {
    const zone = e.clientX < innerWidth / 2 ? 'jump' : this.runZone(e);
    this.ptrs.set(e.pointerId, { zone });
    if (zone === 'jump') this.jumped = true;
    this.tap = true;
  },

  runZone(e) { return this.inBack(e.clientX, e.clientY) ? 'back' : 'run'; },

  move(e) {
    const p = this.ptrs.get(e.pointerId);
    if (p && p.zone !== 'jump') p.zone = this.runZone(e);
  },

  end(e) { this.ptrs.delete(e.pointerId); },
  clear() { this.ptrs.clear(); },

  holds(code) {
    const zone = { Space: 'jump', ArrowRight: 'run', ArrowLeft: 'back' }[code];
    return !!zone && this.active(zone);
  },

  // para dibujar los indicadores: qué dedo está apretado
  active(zone) {
    for (const p of this.ptrs.values()) if (p.zone === zone) return true;
    return false;
  },
};
