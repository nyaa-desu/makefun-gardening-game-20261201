// Keyboard and pointer input. One-shot presses (start, pause, end day, refill) are queued
// as bit flags and taken once by the loop, so a press between two frames is never lost and
// never counted twice. Pointer position is tracked for the hovered plot and the watering-can
// cursor; clicks are delivered as plot or panel hits for the game to answer.

import { TOOL_CAN, TOOL_HAND, TOOL_TROWEL } from './world.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_REFILL = 8;
export const ACTION_MUTE = 16;

const TOOL_KEYS = { KeyH: TOOL_HAND, KeyW: TOOL_CAN, KeyT: TOOL_TROWEL };
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const END_DAY = new Set(['KeyE']);
const REFILL = new Set(['KeyR']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas) {
  let actions = 0;
  let mouseX = -1;
  let mouseY = -1;
  let clicked = false;
  let clickX = 0;
  let clickY = 0;
  const toolPresses = [];
  const seedPresses = [];
  let compostPress = false;

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    if (TOOL_KEYS[code] !== undefined) {
      toolPresses.push(TOOL_KEYS[code]);
    } else if (CONFIRM.has(code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (END_DAY.has(code)) {
      if (!event.repeat) actions |= ACTION_END_DAY;
    } else if (REFILL.has(code)) {
      if (!event.repeat) actions |= ACTION_REFILL;
    } else if (MUTE.has(code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (code === 'KeyC') {
      if (!event.repeat) compostPress = true;
    } else if (/^Digit[1-8]$/.test(code)) {
      seedPresses.push(Number(code.slice(5)) - 1);
    } else {
      return;
    }
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
  });
  canvas.addEventListener('pointerleave', () => {
    mouseX = -1;
    mouseY = -1;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    clickX = event.clientX - rect.left;
    clickY = event.clientY - rect.top;
    clicked = true;
    event.preventDefault();
  });

  return {
    /** The pointer in CSS pixels over the canvas, or -1 when it is elsewhere. */
    mouse() {
      return { x: mouseX, y: mouseY };
    },
    /** The last click, taken once. */
    takeClick() {
      if (!clicked) return null;
      clicked = false;
      return { x: clickX, y: clickY };
    },
    /** One-shot action flags since the last call. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Tool keys pressed since the last call, in order. */
    takeToolPresses() {
      return toolPresses.splice(0, toolPresses.length);
    },
    /** Seed number keys pressed since the last call, in order. */
    takeSeedPresses() {
      return seedPresses.splice(0, seedPresses.length);
    },
    /** Whether C was pressed since the last call (compost toggle). */
    takeCompostPress() {
      const pressed = compostPress;
      compostPress = false;
      return pressed;
    },
  };
}
