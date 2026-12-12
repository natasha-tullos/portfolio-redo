const room = document.querySelector('#room');
// Narration: once a visitor turns it on at the recording shelf, every story
// they open is read aloud from audio/stories/<story>-<page>.mp3, recorded
// ahead of time by scripts/narrate.mjs.
const narrator = new Audio();
narrator.preload = 'auto';
let narrating = false;
function narrate(key, page) {
  narrator.pause();
  if (!narrating) return;
  narrator.src = `audio/stories/${key}-${page}.mp3`;
  narrator.currentTime = 0;
  narrator.play().catch(() => {});
}
function setNarration(on) {
  narrating = on;
  if (on) {
    // Play once inside this click so browsers allow narration to start
    // later, when a story opens after the character finishes walking.
    narrator.src = 'audio/stories/recorder-0.mp3';
    narrator.muted = true;
    narrator.play().then(() => { narrator.pause(); narrator.muted = false; }, () => { narrator.muted = false; });
  } else {
    narrator.pause();
  }
  hint.textContent = on ? 'Narration is on. Visit anything to hear it in my voice.' : 'Narration is off.';
}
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
let dogStuckFor = 0;

// Walking speeds in screen pixels per millisecond. Footsteps follow distance
// walked, so the stride animation keeps pace with whatever speed is set here.
const WALK_SPEED = .127;
const DOG_SPEED = .155;
// Where Brazos sits while he waits: just beside the cabinet, not on the
// spot you stand to open it.
const DOG_TREAT_SPOT = [.79, .615];
// While leading, he goes on ahead only so far, then looks back for you
// (scene pixels; he waits past LEASH and goes on again inside HEEL).
const LEASH = 300;
const HEEL = 190;
let lookingBack = false;
// The leg of his route he is walking now. He finishes a leg before picking
// the next, so he can't flip between two targets at a tight spot.
let dogLeg = null;
// Where he was a moment ago, to notice when he isn't getting anywhere.
let dogProbe = null;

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
    const [cx, cy] = DOG_TREAT_SPOT;
    dx = (cx - dogX) * width;
    dy = (cy - dogY) * height;
    const apart = Math.hypot((x - dogX) * 1672, (y - dogY) * 941);
    if (Math.hypot(dx, dy) < 4) {
      dogState = 'waiting';
      lookingBack = false;
      if (!cabinetOpened) hint.textContent = 'Brazos is waiting by the treat cabinet.';
    } else if (!cabinetOpened && !lookingBack && apart > LEASH) {
      lookingBack = true;
      hint.textContent = 'Brazos looks back to check you’re following.';
    } else if (lookingBack && (apart < HEEL || cabinetOpened)) {
      lookingBack = false;
      hint.textContent = 'Brazos is leading you to the treat cabinet.';
    }
    if (lookingBack) {
      dogLeft = x < dogX;
      dx = dy = 0;
    }
  }
  const distance = Math.hypot(dx, dy);
  const moving = (dogState === 'follow' || dogState === 'lead') && !lookingBack;
  let stepped = false;
  if (moving && distance) {
    const goalX = dogX + dx / width;
    const goalY = dogY + dy / height;
    const legLeft = dogLeg && Math.hypot((dogLeg[0] - dogX) * width, (dogLeg[1] - dogY) * height);
    const goalMoved = dogLeg && Math.hypot((dogLeg[2] - goalX) * width, (dogLeg[3] - goalY) * height);
    if (!dogLeg || legLeft < 2 || goalMoved > 24) {
      dogLeg = [...studio.dogWaypoint(dogX, dogY, goalX, goalY), goalX, goalY];
    }
    const [targetX, targetY] = dogLeg;
    dx = (targetX - dogX) * width;
    dy = (targetY - dogY) * height;
    const legDistance = Math.hypot(dx, dy);
    const step = Math.min(legDistance, elapsed * DOG_SPEED);
    if (legDistance > 0) {
      // Only take a step that leaves his whole body clear; slide along an
      // edge when one axis is blocked. If he is somehow inside something
      // already, let him walk out.
      const nextX = dogX + dx / legDistance * step / width;
      const nextY = dogY + dy / legDistance * step / height;
      const fits = (fx, fy) => !studio.dogWalkable(dogX, dogY) || studio.dogWalkable(fx, fy);
      const [fromX, fromY] = [dogX, dogY];
      if (fits(nextX, nextY)) { dogX = nextX; dogY = nextY; }
      else if (fits(nextX, dogY)) dogX = nextX;
      else if (fits(dogX, nextY)) dogY = nextY;
      // Count only the ground he actually covered, so a blocked step
      // reads as stuck instead of walking on the spot.
      const moved = Math.hypot((dogX - fromX) * width, (dogY - fromY) * height);
      dogDistance += moved;
      stepped = moved > .01;
      // A blocked leg gets replanned next frame.
      if (!stepped) dogLeg = null;
    }
    if (Math.abs(dx) > 1) dogLeft = dx < 0;
  }
  // If he can't get any closer, because you're somewhere he doesn't fit,
  // treat that as arriving so he moves on instead of waiting forever.
  dogStuckFor = moving && !stepped ? dogStuckFor + elapsed : 0;
  // Shuffling back and forth without getting anywhere counts as stuck too.
  if (!moving) dogProbe = null;
  else if (!dogProbe) dogProbe = [dogX, dogY, time];
  else if (time - dogProbe[2] > 1200) {
    const progress = Math.hypot((dogX - dogProbe[0]) * width, (dogY - dogProbe[1]) * height);
    dogProbe = [dogX, dogY, time];
    if (progress < 10) dogStuckFor = Infinity;
  }
  if (dogStuckFor > 400) {
    dogStuckFor = 0;
    dogLeg = null;
    dogProbe = null;
    if (dogState === 'follow') {
      dogState = 'attention';
      attentionUntil = time + 850;
      hint.textContent = 'Brazos is trying to get your attention.';
    } else if (dogState === 'lead') {
      dogState = 'waiting';
      if (!cabinetOpened) hint.textContent = 'Brazos is waiting by the treat cabinet.';
    }
  }
  // Stand still, not walk on the spot, when he can't get any closer.
  dogFrame = moving && stepped ? 1 + Math.floor(dogDistance / 7) % 2 : 0;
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
let dir = 'right';
let seated = false;
let sitStarted = 0;
let knitting = false;
let headingToSeat = false;
const knitExit = document.querySelector('#knit-exit');
function standFromKnitting() {
  knitting = false;
  knitExit.hidden = true;
  room.focus();
  update();
}
knitExit.onclick = standFromKnitting;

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
// Brazos can be petted only when you walk up to him while he is settled,
// not while he is trotting after you or heading for the treat cabinet.
function canPet() {
  return withinPettingDistance() && !['follow', 'lead'].includes(dogState);
}
function drawScene() {
  petButton.style.left = (dogX * 100) + '%';
  petButton.style.top = (dogY * 100) + '%';
  // Out of reach, the button is gone, so it never covers other objects.
  petButton.hidden = !canPet();
  studio.draw({ x, y, seated, sitStarted, knitting, phase, facing, dir, dogX, dogY, dogFrame, dogLeft,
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
    hint.textContent = nearby ? 'Enter to interact with ' + nearby.textContent.trim() : 'Walk up to an object to interact.';
  }
}

function movePlayer(nextX, nextY) {
  if (studio.walkable(nextX, y) && Math.abs(nextX - x) > 1e-7) {
    facing = Math.sign(nextX - x);
    x = nextX;
  }
  if (studio.walkable(x, nextY) && nextY !== y) {
    dir = nextY > y ? 'down' : 'up';
    y = nextY;
  }
}

function openStory(prop, page = 0) {
  keys.clear();
  destination = undefined;
  if (prop.dataset.story === 'basket') {
    if (!headingToSeat) {
      headingToSeat = true;
      destination = prop;
    } else {
      headingToSeat = false;
      knitting = true;
      knitExit.hidden = false;
      knitExit.focus();
    }
    wake();
    return;
  }
  if (prop === cabinet) {
    cabinetOpened = true;
    // If he's already on his way, let him trot over for his treat.
    if (dogState === 'follow' || dogState === 'attention') dogState = 'waiting';
    else if (dogState === 'lead') wake();
    updateBrazos(0, 0);
  }
  const entry = stories[prop.dataset.story === 'chair' ? 'desk' : prop.dataset.story];
  document.querySelector('#speaker').textContent = entry.title;
  const story = document.querySelector('#story');
  story.textContent = entry.pages[page];
  narrate(prop.dataset.story === 'chair' ? 'desk' : prop.dataset.story, page);
  if (prop.dataset.story === 'cake') {
    const heart = document.querySelector('#cake-heart');
    heart.style.left = x*100+'%';
    heart.style.top = (y-.295)*100+'%';
    heart.hidden = false;
    heart.getAnimations().forEach(animation => animation.cancel());
    const rise = heart.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-1.4em)'}],1800);
    rise.onfinish = () => { heart.hidden = true; };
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
  if (prop.dataset.story === 'recorder') {
    const toggle = document.createElement('button');
    toggle.textContent = narrating ? 'Turn off narration' : 'Yes, read them to me';
    toggle.onclick = () => { setNarration(!narrating); dialogue.close(); };
    choices.append(toggle);
  }
  if (['desk','chair'].includes(prop.dataset.story)) {
    sitStarted = performance.now();
    seated = true;
    wake();
    phase = 0;
    drawScene();
    const sit = document.createElement('button');
    sit.textContent = 'Yes, start the interview';
    sit.onclick = () => { dialogue.close(); beginInterview(); };
    const cancel = document.createElement('button');
    cancel.textContent = 'Maybe later';
    cancel.onclick = () => dialogue.close();
    choices.append(cancel);
    choices.prepend(sit);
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
    const [goalX, goalY] = headingToSeat ? [.777,.752] : studio.approach(destination.dataset.story);
    const [targetX, targetY] = studio.waypoint(x, y, goalX, goalY);
    arrived = Math.hypot(goalX * width - px, goalY * height - py) < 4;
    dx = targetX * width - px;
    dy = targetY * height - py;
  }
  const distance = Math.hypot(dx, dy);
  if (destination && arrived) openStory(destination);
  else if (distance && elapsed) {
    const velocity = WALK_SPEED * (1 + .38 * Math.sin((traveled % 12) / 12 * Math.PI));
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
  if ((seated && time-sitStarted<340) || knitting || destination || keys.size || ['follow', 'attention', 'lead'].includes(dogState)) animation = requestAnimationFrame(frame);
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
  if (knitting) standFromKnitting();
  headingToSeat = false;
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
  if (canPet() && nearest.distance > Math.hypot((x-dogX)*1672,(y-dogY)*941)) petBrazos();
  else if (nearest.distance < 105) openStory(nearest.prop);
  else walkTo(nearest.prop);
}
document.addEventListener('keydown', event => {
  if (knitting) {
    if (event.key === 'Enter') { event.preventDefault(); if (!event.repeat) standFromKnitting(); }
    return;
  }
  if (dialogue.open || event.altKey || event.metaKey || event.ctrlKey) return;
  // Typing to the voice guide stays with the guide.
  if (event.target.closest('input,textarea,select,[contenteditable],a,elevenlabs-convai')) return;
  if (seated) {
    // Walking away from the desk ends the interview, like clicking elsewhere.
    const walk = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (!Object.hasOwn(directions, walk)) return;
    leaveInterview();
  }
  if (event.key === 'Enter' && event.target.closest('button')) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (Object.hasOwn(directions, key)) {
    event.preventDefault();
    headingToSeat = false;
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
    if (knitting || seated || event.button !== 0) return;
    button.focus();
    button.setPointerCapture(event.pointerId);
    headingToSeat = false;
    destination = undefined;
    keys.set(event.pointerId, directions[button.dataset.key]);
    wake();
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(name, event => keys.delete(event.pointerId));
  }
  button.addEventListener('click', event => {
    if (knitting || seated || event.detail !== 0) return;
    const [dx, dy] = directions[button.dataset.key];
    movePlayer(x + dx * 12 / room.clientWidth, y + dy * 12 / room.clientHeight);
    update();
    wake();
  });
});
function agentId() {
  return room.querySelector('[data-story="desk"]').dataset.agentId.trim();
}
const interview = document.querySelector('#interview');
const answer = document.querySelector('#answer');
function beginInterview() {
  seated = true;
  keys.clear();
  phase = 0;
  interview.hidden = false;
  answer.textContent = agentId() ? '' : 'My voice interview is still being set up.';
  if (agentId()) openVoice(agentId());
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
dialogue.addEventListener('close', () => {
  if (seated && interview.hidden) leaveInterview();
  else if (!seated) room.focus({preventScroll:true});
});
update();

function openVoice(agentId) {
  const host = document.querySelector('#voice-widget');
  const status = document.querySelector('#voice-feedback');
  if (host.firstElementChild) return;
  const widget = document.createElement('elevenlabs-convai');
  widget.setAttribute('agent-id', agentId);
  // Let visitors minimize the panel so it never traps them over the room.
  widget.setAttribute('dismissible', 'true');
  const script = document.createElement('script');
  script.src = 'https://unpkg.com/@elevenlabs/convai-widget-embed';
  script.async = true;
  status.textContent = 'Loading the ElevenLabs guide…';
  script.addEventListener('load', () => { status.textContent = ''; });
  script.addEventListener('error', () => {
    host.replaceChildren();
    status.textContent = 'The guide couldn’t load. Visit the computer to try again.';
  });
  host.append(widget, script);
}

updateBrazos(0, 0);

// Stop reading when the story card closes.
dialogue.addEventListener('close', () => narrator.pause());
