// Keyboard and mouse, translated into game intentions. main.js supplies
// the handlers; this file owns listeners, key state, and button hit-tests.

import { buttons } from './hud.js';

export function createInput(canvas, handlers) {
  const input = {
    held: false,        // reel / charge button (Space or mouse)
    left: false,
    right: false,
    mouseX: 800,
    mouseY: 420,
    mouseSeen: false,
  };

  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    const p = toGame(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseSeen = true;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toGame(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    handlers.wake();
    // Buttons first: a click on Log should not also cast.
    for (const b of buttons) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        handlers.button(b.id);
        return;
      }
    }
    if (!input.held) {
      input.held = true;
      handlers.press();
    }
  });

  const release = () => {
    if (input.held) {
      input.held = false;
      handlers.release();
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointerleave', release);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    handlers.wake();
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      if (key === 'enter') { handlers.button('enter'); return; }
      if (!input.held) {
        input.held = true;
        handlers.press();
      }
    } else if (key === 'a' || key === 'arrowleft') input.left = true;
    else if (key === 'd' || key === 'arrowright') input.right = true;
    else if (key === 'l') handlers.button('panel:log');
    else if (key === 'b') handlers.button('panel:shop');
    else if (key === 'h') handlers.button('panel:help');
    else if (key === 'm') handlers.button('mute');
    else if (key === 'p' || key === 'escape') handlers.button('pause');
    else if (key === '1' || key === '2' || key === '3') handlers.button(`spot:${Number(key) - 1}`);
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ') release();
    else if (key === 'a' || key === 'arrowleft') input.left = false;
    else if (key === 'd' || key === 'arrowright') input.right = false;
  });

  return input;
}
