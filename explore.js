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

function move(direction) {
  const [horizontal, vertical] = directions[direction];
  x = Math.max(5, Math.min(95, x + horizontal * 14 / map.clientWidth * 100));
  y = Math.max(8, Math.min(92, y + vertical * 14 / map.clientHeight * 100));
  player.style.left = x + '%';
  player.style.top = y + '%';
  player.src = 'images/' + direction + '_walking.gif';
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
map.addEventListener('keydown', event => {
  if (event.target !== map) return;
  const direction = shortcuts[event.key];
  if (!direction && event.key !== 'Enter') return;
  event.preventDefault();
  if (direction) move(direction);
  else interact();
});
controls.querySelectorAll('[data-move]').forEach(button => {
  button.addEventListener('click', () => move(button.dataset.move));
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
