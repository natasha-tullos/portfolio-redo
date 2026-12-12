const studioMap = [
  'wwwwwwwwwwwwwwww', 'wwwwwwwwwwwwwwww',
  '0120210201202102', '2010121202010121',
  '1021202011021202', '0212010120212010',
  '1201020121201020', '2010121022010121',
  '0121202100121202', '1202010121202010'
];
const tileFiles = { w: 'wall', 0: 'oak-0', 1: 'oak-1', 2: 'oak-2' };
const tileCanvas = document.querySelector('#tiles');
const tileContext = tileCanvas.getContext('2d');
tileCanvas.width = studioMap[0].length * 32;
tileCanvas.height = studioMap.length * 32;
for (const [id, file] of Object.entries(tileFiles)) {
  const tile = new Image();
  tile.addEventListener('load', () => {
    studioMap.forEach((row, y) => [...row].forEach((cell, x) => {
      if (cell === id) tileContext.drawImage(tile, x * 32, y * 32);
    }));
  });
  tile.src = 'images/studio/' + file + '.png';
}

const stories = {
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
      'Sometimes we try a little version and find out it doesn’t make sense. I’m good with that. I’d rather give it a shot together if we can. Also, there’s cheesecake on the table if you want a slice 👀'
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
    title: 'Front door',
    pages: [
      'Some of the best help I’ve gotten while looking for work started with someone saying, “Hey, I know someone you should talk to.” If you’re working on something interesting or just want to talk React, I’d love to hear from you 😁'
    ],
    links: [['LinkedIn', 'https://www.linkedin.com/in/natasha-tullos/'], ['X', 'https://x.com/natashatullos'], ['Projects', 'projects.html']]
  }
};

const room = document.querySelector('#room');
const avatar = document.querySelector('#avatar');
const hint = document.querySelector('#hint');
const dialogue = document.querySelector('#dialogue');
const choices = document.querySelector('#choices');
const cabinet = room.querySelector('[data-story="cabinet"]');
const brazos = document.querySelector('#brazos');
const dogSprite = brazos.querySelector('img');
const dogBubble = brazos.querySelector('span');
const dogFrames = [0, 1, 2].map(index => 'images/studio/brazos-' + index + '.png');
let dogX = .69;
let dogY = .71;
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
      dogBubble.hidden = false;
    }
  } else if (dogState === 'lead') {
    const box = bounds(cabinet);
    dx = (box.left + box.right) / 2 - dogX * width;
    dy = Math.min(height * .94, box.bottom + 10) - dogY * height;
    if (Math.hypot(dx, dy) < 4) {
      dogState = 'waiting';
      hint.textContent = 'Brazos is waiting by the treat cabinet.';
    }
  }
  const distance = Math.hypot(dx, dy);
  const moving = dogState === 'follow' || dogState === 'lead';
  if (moving && distance) {
    const step = Math.min(distance, elapsed * .115);
    dogX += dx / distance * step / width;
    dogY += dy / distance * step / height;
    dogDistance += step;
    if (Math.abs(dx) > 1) dogSprite.classList.toggle('faces-left', dx < 0);
  }
  const nextFrame = moving ? 1 + Math.floor(dogDistance / 7) % 2 : 0;
  if (nextFrame !== dogFrame) {
    dogFrame = nextFrame;
    dogSprite.src = dogFrames[dogFrame];
  }
  brazos.style.left = dogX * 100 + '%';
  brazos.style.top = dogY * 100 + '%';
}

const props = [...room.querySelectorAll('[data-story]')];
const keys = new Map();
const directions = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0]
};
let x = .5;
let y = .75;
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
  avatar.style.left = x * 100 + '%';
  avatar.style.top = y * 100 + '%';
  const px = x * room.clientWidth;
  const py = y * room.clientHeight;
  const previous = nearby;
  nearby = props.find(prop => {
    const box = bounds(prop);
    return Math.hypot(px - Math.max(box.left, Math.min(box.right, px)),
      py - Math.max(box.top, Math.min(box.bottom, py))) < 30;
  });
  if (previous !== nearby) {
    previous?.classList.remove('near');
    nearby?.classList.add('near');
    hint.textContent = nearby ? 'Enter to open ' + nearby.textContent.trim() : 'Walk up to an object to interact.';
  }
}

function pose(walking) {
  const phase = (traveled % 24) / 24;
  for (const [side, offset] of [['left', 0], ['right', .5]]) {
    const step = (phase + offset) % 1;
    avatar.style.setProperty('--step-' + side, walking ? 5 * Math.sin(step * Math.PI * 2) + 'px' : '0px');
    avatar.style.setProperty('--lift-' + side, walking && step < .5 ? -6 * Math.sin(step * Math.PI * 2) + 'px' : '0px');
  }
  avatar.style.setProperty('--bob', walking ? -2 * Math.abs(Math.sin(phase * Math.PI * 2)) + 'px' : '0px');
}

function openStory(prop, page = 0) {
  keys.clear();
  destination = undefined;
  if (prop === cabinet) {
    cabinetOpened = true;
    dogBubble.hidden = true;
    if (dogState !== 'rest') dogState = 'waiting';
    updateBrazos(0, 0);
  }
  const entry = stories[prop.dataset.story];
  document.querySelector('#speaker').textContent = entry.title;
  const story = document.querySelector('#story');
  story.textContent = entry.pages[page];
  if (prop.dataset.story === 'recorder' && !prop.dataset.agentId.trim()) {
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
  if (prop.dataset.agentId?.trim()) {
    const launch = document.createElement('button');
    launch.textContent = 'Open the AI voice guide';
    launch.addEventListener('click', () => {
      dialogue.close();
      openVoice(prop.dataset.agentId.trim());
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
  if (destination) {
    const box = bounds(destination);
    dx = (box.left + box.right) / 2 - px;
    dy = Math.min(room.clientHeight - 10, box.bottom + 17) - py;
  }
  const distance = Math.hypot(dx, dy);
  if (destination && distance < 5) openStory(destination);
  else if (distance && elapsed) {
    const velocity = .094 + .036 * Math.sin((traveled % 12) / 12 * Math.PI);
    const step = destination ? Math.min(distance, velocity * elapsed) : velocity * elapsed;
    const nextX = Math.max(.025, Math.min(.975, (px + dx / distance * step) / room.clientWidth));
    const nextY = Math.max(.29, Math.min(.96, (py + dy / distance * step) / room.clientHeight));
    traveled += Math.hypot((nextX - x) * room.clientWidth, (nextY - y) * room.clientHeight);
    pose(nextX !== x || nextY !== y);
    x = nextX;
    y = nextY;
    update();
  }
  updateBrazos(elapsed, time);
  if (destination || keys.size || ['follow', 'attention', 'lead'].includes(dogState)) animation = requestAnimationFrame(frame);
  else {
    animation = undefined;
    previousTime = undefined;
    pose(false);
  }
}

function wake() {
  if (animation === undefined) animation = requestAnimationFrame(frame);
}

function walkTo(prop) {
  room.focus({ preventScroll: true });
  keys.clear();
  destination = prop;
  wake();
}

room.addEventListener('keydown', event => {
  if (event.target !== room) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (Object.hasOwn(directions, key)) {
    event.preventDefault();
    destination = undefined;
    keys.set(event.code, directions[key]);
    wake();
  } else if (key === 'Enter' && nearby) openStory(nearby);
});
window.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());
window.addEventListener('resize', update);
room.addEventListener('focusout', () => keys.clear());
props.forEach(prop => prop.addEventListener('click', () => walkTo(prop)));
document.querySelector('#interact').addEventListener('click', () => { if (nearby) openStory(nearby); });
document.querySelectorAll('[data-key]').forEach(button => {
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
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
    if (event.detail !== 0) return;
    const [dx, dy] = directions[button.dataset.key];
    x = Math.max(.025, Math.min(.975, x + dx * 12 / room.clientWidth));
    y = Math.max(.29, Math.min(.96, y + dy * 12 / room.clientHeight));
    update();
    wake();
  });
});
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
