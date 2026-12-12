const map = document.querySelector('#map');
const player = document.querySelector('#player');
const signs = [...map.querySelectorAll('.sign')];
const status = document.querySelector('#map-status');
const controls = document.querySelector('#touch');
const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const shortcuts = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
let x = 50;
let y = 85;
let nearby;
let facing = 'down';
let previousFrame;
let frame;
const held = new Map();

function updateNearby() {
  const avatar = player.getBoundingClientRect();
  nearby = signs.find(sign => {
    const rect = sign.getBoundingClientRect();
    return avatar.right + 14 > rect.left && avatar.left - 14 < rect.right &&
      avatar.bottom + 14 > rect.top && avatar.top - 14 < rect.bottom;
  });
  signs.forEach(sign => sign.classList.toggle('nearby', sign === nearby));
  const message = nearby ? 'Open ' + nearby.textContent : 'Walk up to a sign to interact.';
  if (status.textContent !== message) status.textContent = message;
}

function move(direction, distance) {
  const [horizontal, vertical] = directions[direction];
  x = Math.max(5, Math.min(95, x + horizontal * distance / map.clientWidth * 100));
  y = Math.max(8, Math.min(92, y + vertical * distance / map.clientHeight * 100));
  player.style.left = x + '%';
  player.style.top = y + '%';
  if (direction !== facing) {
    facing = direction;
    player.src = 'images/' + direction + '_walking.gif';
  }
  updateNearby();
}

function interact() {
  updateNearby();
  if (!nearby) return;
  const target = document.querySelector(nearby.hash);
  nearby.click();
  target.focus({ preventScroll: true });
}

document.querySelector('#start').addEventListener('click', () => {
  controls.hidden = false;
  map.focus();
  updateNearby();
});
function walk(timestamp) {
  if (!held.size) {
    frame = undefined;
    previousFrame = undefined;
    return;
  }
  if (previousFrame !== undefined) {
    const elapsed = Math.min(timestamp - previousFrame, 32);
    move([...held.values()].at(-1), elapsed * 0.17);
  }
  previousFrame = timestamp;
  frame = requestAnimationFrame(walk);
}

function beginWalking(input, direction) {
  held.set(input, direction);
  if (frame === undefined) frame = requestAnimationFrame(walk);
}

function stopWalking() {
  held.clear();
  if (frame !== undefined) cancelAnimationFrame(frame);
  frame = undefined;
  previousFrame = undefined;
}

map.addEventListener('keydown', event => {
  if (event.target !== map) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (Object.hasOwn(shortcuts, key)) {
    event.preventDefault();
    if (!event.repeat) beginWalking(event.code, shortcuts[key]);
  } else if (key === 'Enter' && !event.repeat) {
    event.preventDefault();
    interact();
  }
});
window.addEventListener('keyup', event => held.delete(event.code));
window.addEventListener('blur', stopWalking);
map.addEventListener('blur', stopWalking);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopWalking();
});
controls.querySelectorAll('[data-move]').forEach(button => {
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    button.focus({ preventScroll: true });
    button.setPointerCapture(event.pointerId);
    move(button.dataset.move, 5);
    beginWalking(event.pointerId, button.dataset.move);
  });
  for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(eventName, event => held.delete(event.pointerId));
  }
  button.addEventListener('click', event => {
    if (event.detail === 0) move(button.dataset.move, 14);
  });
});
document.querySelector('#interact').addEventListener('click', interact);

const voice = document.querySelector('#voice-guide');
const agentId = voice.dataset.agentId.trim();
if (agentId) {
  voice.hidden = false;
  const launch = document.querySelector('#voice-launch');
  const notice = document.querySelector('#voice-status');
  launch.addEventListener('click', () => {
    launch.disabled = true;
    notice.textContent = 'Loading the guide…';
    const widget = document.createElement('elevenlabs-convai');
    widget.setAttribute('agent-id', agentId);
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/@elevenlabs/convai-widget-embed';
    script.onload = () => { notice.textContent = 'Use the ElevenLabs widget to start.'; };
    script.onerror = () => {
      widget.remove();
      script.remove();
      launch.disabled = false;
      notice.textContent = 'The guide couldn’t load. Try again or read the interview above.';
    };
    voice.append(widget, script);
  });
}
