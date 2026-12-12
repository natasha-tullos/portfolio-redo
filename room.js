const stories = {
  book: { title: 'On my desk', pages: ["Ah, I'm still reading Clean Architecture by Robert C. Martin"] },
  cabinet: { title: 'Treat cabinet', pages: ['Brazos... is asking for snacks from the treat cabinet again.'] },
  recorder: {
    title: 'Audio guide',
    pages: ['This is where you can ask about the work in this room. The ElevenLabs guide uses a synthetic version of my voice, so it’s an AI conversation.']
  },
  desk: {
    title: 'My desk',
    pages: [
      'Okay, so I needed a grid where long values could cut off neatly and you could still read the whole thing. I tried tables first. We already had Flexbox in the app, so I tried to make that work too. I ended up with CSS Grid and MUI, and we used the same three-by-three limit across the app.',
      'I also spent a lot of time on Jest mocks that weren’t mocking what we thought they were 😅 It made me think more about whether a test would actually fail if I broke the thing I was trying to test. Then we moved to Vitest.'
    ],
    links: [['Experience', 'career.html'], ['GitHub', 'https://github.com/natasha-tullos']]
  },
  table: {
    title: 'Kitchen table',
    pages: [
      'If a PM brings me in early, I like asking how they got the feedback. What did the customer actually say? What was going on when they asked? I’m way more useful once I know that part.',
      'Sometimes we try a little version and find out it doesn’t make sense. I’m good with that. I’d rather give it a shot together if we can. Also, there’s cheesecake on the counter if you want a slice 👀'
    ]
  },
  shelf: {
    title: 'Hobby shelf',
    pages: [
      'I’m 300+ hours into Super Fantasy Kingdom, which is an entirely reasonable amount of time to spend figuring out where to put my archers 😂 Some units have passives that help the others, so I keep finding new things I want to try.',
      'I’ve also been crocheting and knitting since high school. I learn a lot from my mistakes, and sometimes doing the same pattern over and over is exactly what I want after a long day. Brazos, my cockapoo and absolutely my son, is also very important around here.'
    ]
  },
  door: {
    title: 'Keepsake chest',
    pages: [
      'Some of the best help I’ve gotten while looking for work started with someone saying, “Hey, I know someone you should talk to.” If you’re working on something interesting or just want to talk React, I’d love to hear from you 😁'
    ],
    links: [['LinkedIn', 'https://www.linkedin.com/in/natasha-tullos/'], ['X', 'https://x.com/natashatullos'], ['Projects', 'projects.html']]
  }
};

const room = document.querySelector('#room');
const hint = document.querySelector('#hint');
const dialogue = document.querySelector('#dialogue');
const choices = document.querySelector('#choices');
const cabinet = room.querySelector('[data-story="cabinet"]');
let dogLeft = true;
let dogX = 1310/1672;
let dogY = 648/941;
let dogDistance = 0;
let dogFrame = 0;
let dogState = 'rest';
let attentionUntil = 0;
let cabinetOpened = false;

function updateBrazos(elapsed, time) {
  if (!cabinetOpened && dogState === 'rest' && x < .4) dogState = 'follow';
  if (dogState === 'attention' && time >= attentionUntil) dogState = 'lead';
  const width = room.clientWidth;
  const height = room.clientHeight;
  let dx = 0;
  let dy = 0;
  if (dogState === 'follow') {
    dx = (x - dogX) * width;
    dy = (y - dogY) * height;
    if (Math.hypot(dx, dy) < 38) {
      dogState = 'attention';
      attentionUntil = time + 850;
      hint.textContent = 'Brazos is trying to get your attention.';
    }
  } else if (dogState === 'lead') {
    const [cx, cy] = studio.approach('cabinet');
    dx = (cx - dogX) * width;
    dy = (cy - dogY) * height;
    if (Math.hypot(dx, dy) < 4) {
      dogState = 'waiting';
      hint.textContent = 'Brazos is waiting by the treat cabinet.';
    }
  }
  const distance = Math.hypot(dx, dy);
  const moving = dogState === 'follow' || dogState === 'lead';
  if (moving && distance) {
    const [targetX, targetY] = studio.waypoint(dogX, dogY, dogX + dx / width, dogY + dy / height);
    dx = (targetX - dogX) * width;
    dy = (targetY - dogY) * height;
    const legDistance = Math.hypot(dx, dy);
    const step = Math.min(legDistance, elapsed * .115);
    if (legDistance > 0) {
      dogX += dx / legDistance * step / width;
      dogY += dy / legDistance * step / height;
    }
    dogDistance += step;
    if (Math.abs(dx) > 1) dogLeft = dx < 0;
  }
  dogFrame = moving ? 1 + Math.floor(dogDistance / 7) % 2 : 0;
  drawScene();
}

const props = [...room.querySelectorAll('[data-story]')];
const keys = new Map();
const directions = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0]
};
let x = .5;
let y = 595/941;
let phase = 0;
let facing = 1;
let dir = 'down';
let seated = false;

const petButton = document.querySelector('#pet-brazos');
let petTimer;
function petBrazos() {
  petButton.classList.remove('petted');
  void petButton.offsetWidth;
  petButton.classList.add('petted');
  hint.textContent = 'Brazos leans in for another ear scratch 😊';
  clearTimeout(petTimer);
  petTimer = setTimeout(() => petButton.classList.remove('petted'), 1600);
}
petButton.addEventListener('click', petBrazos);
function withinPettingDistance() {
  return Math.hypot((x-dogX)*1672,(y-dogY)*941) <= 110;
}
function drawScene() {
  petButton.style.left = (dogX * 100) + '%';
  petButton.style.top = (dogY * 100) + '%';
  studio.draw({ x, y, seated, phase, facing, dir, dogX, dogY, dogFrame, dogLeft,
    alert: !cabinetOpened && ['attention', 'lead', 'waiting'].includes(dogState) });
}
let traveled = 0;
let destination;
let nearby;
let previousTime;
let animation;

function bounds(prop) {
  return { left: prop.offsetLeft, top: prop.offsetTop, right: prop.offsetLeft + prop.offsetWidth,
    bottom: prop.offsetTop + prop.offsetHeight };
}

function update() {
  drawScene();
  const px = x * room.clientWidth;
  const py = y * room.clientHeight;
  const previous = nearby;
  const nearest = closestProp();
  nearby = nearest.distance < 105 ? nearest.prop : undefined;
  if (previous !== nearby) {
    previous?.classList.remove('near');
    nearby?.classList.add('near');
    hint.textContent = nearby ? 'Enter to open ' + nearby.textContent.trim() : 'Walk up to an object to interact.';
  }
}

function movePlayer(nextX, nextY) {
  if (studio.walkable(nextX, y) && Math.abs(nextX - x) > 1e-7) {
    facing = Math.sign(nextX - x);
    x = nextX;
  }
  if (studio.walkable(x, nextY)) y = nextY;
}

function openStory(prop, page = 0) {
  keys.clear();
  destination = undefined;
  if (prop.dataset.story === 'chair') {
    beginInterview();
    return;
  }
  if (prop === cabinet) {
    cabinetOpened = true;
    if (dogState !== 'rest') dogState = 'waiting';
    updateBrazos(0, 0);
  }
  const entry = stories[prop.dataset.story];
  document.querySelector('#speaker').textContent = entry.title;
  const story = document.querySelector('#story');
  story.textContent = entry.pages[page];
  if (prop.dataset.story === 'recorder' && !agentId()) {
    story.textContent = 'The audio guide is still being set up. In the meantime, the desk and kitchen table have stories you can read.';
  }
  choices.replaceChildren();
  if (entry.pages.length > 1) {
    const more = document.createElement('button');
    more.textContent = page === 0 ? 'Tell me one more thing' : 'Back to the first story';
    more.addEventListener('click', () => openStory(prop, page === 0 ? 1 : 0));
    choices.append(more);
    if (dialogue.open) more.focus();
  }
  for (const [label, url] of entry.links ?? []) {
    const link = document.createElement('a');
    link.textContent = label;
    link.href = url;
    choices.append(link);
  }
  if (prop.dataset.story === 'desk') {
    const sit = document.createElement('button');
    sit.textContent = 'Sit down for an interview';
    sit.onclick = () => { dialogue.close(); walkTo(room.querySelector('[data-story="chair"]')); };
    choices.prepend(sit);
  }
  if (prop.dataset.story === 'recorder' && agentId()) {
    const launch = document.createElement('button');
    launch.textContent = 'Open the AI voice guide';
    launch.addEventListener('click', () => {
      dialogue.close();
      openVoice(agentId());
    });
    choices.append(launch);
  }
  if (!dialogue.open) dialogue.showModal();
}

function frame(time) {
  const elapsed = Math.min(time - (previousTime ?? time), 40);
  previousTime = time;
  let dx = 0;
  let dy = 0;
  for (const [horizontal, vertical] of keys.values()) {
    dx += horizontal;
    dy += vertical;
  }
  const px = x * room.clientWidth;
  const py = y * room.clientHeight;
  let arrived = false;
  if (destination) {

    const width = room.clientWidth;
    const height = room.clientHeight;
    const [goalX, goalY] = studio.approach(destination.dataset.story);
    const [targetX, targetY] = studio.waypoint(x, y, goalX, goalY);
    arrived = Math.hypot(goalX * width - px, goalY * height - py) < 4;
    dx = targetX * width - px;
    dy = targetY * height - py;
  }
  const distance = Math.hypot(dx, dy);
  if (destination && arrived) openStory(destination);
  else if (distance && elapsed) {
    const velocity = .094 + .036 * Math.sin((traveled % 12) / 12 * Math.PI);
    const step = destination ? Math.min(distance, velocity * elapsed) : velocity * elapsed;
    movePlayer((px + dx / distance * step) / room.clientWidth,
      (py + dy / distance * step) / room.clientHeight);
    const motion = Math.hypot(x * room.clientWidth - px, y * room.clientHeight - py);
    traveled += motion;
    phase = motion ? (traveled % 24) / 24 : 0;

    if (motion) dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    update();
  }
  updateBrazos(elapsed, time);
  if (destination || keys.size || ['follow', 'attention', 'lead'].includes(dogState)) animation = requestAnimationFrame(frame);
  else {
    animation = undefined;
    previousTime = undefined;
    phase = 0;
    drawScene();
  }
}

function wake() {
  if (animation === undefined) animation = requestAnimationFrame(frame);
}

function walkTo(prop) {
  if (seated) leaveInterview();
  room.focus({ preventScroll: true });
  keys.clear();
  destination = prop;
  wake();
}

function closestProp() {
  let best = {distance: Infinity};
  for (const prop of props) {
    const [px,py] = studio.approach(prop.dataset.story);
    const distance = Math.hypot((x-px)*1672,(y-py)*941);
    if (distance < best.distance) best = {prop,distance};
  }
  return best;
}
function interact() {
  if (seated || dialogue.open) return;
  const nearest = closestProp();
  if (withinPettingDistance() && nearest.distance > Math.hypot((x-dogX)*1672,(y-dogY)*941)) petBrazos();
  else if (nearest.distance < 105) openStory(nearest.prop);
  else walkTo(nearest.prop);
}
document.addEventListener('keydown', event => {
  if (seated || dialogue.open || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.target.closest('input,textarea,select,[contenteditable],a')) return;
  if (event.key === 'Enter' && event.target.closest('button')) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (Object.hasOwn(directions, key)) {
    event.preventDefault();
    destination = undefined;
    keys.set(event.code, directions[key]);
    wake();
  } else if (key === 'Enter') {
    event.preventDefault();
    if (!event.repeat) interact();
  }
});
window.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());
window.addEventListener('resize', update);
room.addEventListener('focusout', () => keys.clear());
props.forEach(prop => prop.addEventListener('click', () => walkTo(prop)));
document.querySelector('#interact').addEventListener('click', interact);
document.querySelectorAll('[data-key]').forEach(button => {
  button.addEventListener('pointerdown', event => {
    if (seated || event.button !== 0) return;
    button.focus();
    button.setPointerCapture(event.pointerId);
    destination = undefined;
    keys.set(event.pointerId, directions[button.dataset.key]);
    wake();
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(name, event => keys.delete(event.pointerId));
  }
  button.addEventListener('click', event => {
    if (seated || event.detail !== 0) return;
    const [dx, dy] = directions[button.dataset.key];
    movePlayer(x + dx * 12 / room.clientWidth, y + dy * 12 / room.clientHeight);
    update();
    wake();
  });
});
function agentId() {
  return room.querySelector('[data-story="desk"]').dataset.agentId.trim() || room.querySelector('[data-story="recorder"]').dataset.agentId.trim();
}
const interview = document.querySelector('#interview');
const answer = document.querySelector('#answer');
function beginInterview() {
  seated = true;
  keys.clear();
  phase = 0;
  interview.hidden = false;
  answer.textContent = 'Pull up a chair 😊 What would you like to ask me?';
  document.querySelector('#stand').focus();
  drawScene();
}
function leaveInterview() {
  seated = false;
  interview.hidden = true;
  document.querySelector('#voice-widget').replaceChildren();
  document.querySelector('#voice-feedback').textContent = '';
  room.focus({preventScroll:true});
  update();
}
document.querySelector('#stand').onclick = leaveInterview;
interview.addEventListener('keydown', event => { if (event.key === 'Escape') leaveInterview(); });
interview.querySelectorAll('[data-question]').forEach(button => {
  button.onclick = () => { answer.textContent = button.dataset.question === 'grid' ? stories.desk.pages[0] : stories.table.pages[0]; };
});
document.querySelector('#interview-voice').onclick = () => {
  if (agentId()) openVoice(agentId());
  else answer.textContent = 'My AI voice interview is still being set up. You can ask either question here in the meantime.';
};
dialogue.addEventListener('close', () => room.focus({ preventScroll: true }));
update();

function openVoice(agentId) {
  const host = document.querySelector('#voice-widget');
  const status = document.querySelector('#voice-feedback');
  if (host.firstElementChild) return;
  const widget = document.createElement('elevenlabs-convai');
  widget.setAttribute('agent-id', agentId);
  const script = document.createElement('script');
  script.src = 'https://unpkg.com/@elevenlabs/convai-widget-embed';
  script.async = true;
  status.textContent = 'Loading the ElevenLabs guide…';
  script.addEventListener('load', () => { status.textContent = ''; });
  script.addEventListener('error', () => {
    host.replaceChildren();
    status.textContent = 'The guide couldn’t load. Visit the recorder to try again.';
  });
  host.append(widget, script);
}

updateBrazos(0, 0);
