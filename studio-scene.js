// The room is drawn at 320×192 and scaled up by whole numbers only.
// Every pixel comes from the palette below, and every object gets the same
// 1px dark-plum outline, so nothing looks traced from a different source.
const studio = (() => {
  const canvas = document.querySelector('#tiles');
  const context = canvas.getContext('2d');
  const width = 320;
  const height = 192;
  const C = {
    void: '#2b1638', line: '#3a1a40',
    cream: '#f8eab4', creamShade: '#ecd697',
    honey: '#e3a556', honeyShade: '#d6944a', seam: '#a9542f', shine: '#f6e1a0',
    rust: '#b0603a', rustLight: '#c8773f',
    wine: '#8b2a4a', wineDark: '#6c1f3b',
    peri: '#6e6fc6', periLight: '#9d9ee3',
    paper: '#fdf6d8', dogLine: '#1b0e22', fur: '#3b2d47', furLight: '#6a577a', muzzle: '#cdb69a'
  };
  const floorTop = 46;
  const rooms = [{ x: 16, w: 136 }, { x: 168, w: 136 }];
  const hall = { x: 150, w: 20, y: 94, h: 38 };
  canvas.width = width;
  canvas.height = height;
  context.imageSmoothingEnabled = false;

  let ink = context;
  function rect(color, x, y, w, h, target = ink) {
    target.fillStyle = color;
    target.fillRect(Math.round(x), Math.round(y), w, h);
  }

  // Outlined box: the single drawing rule shared by all furniture.
  function box(x, y, w, h, fill, target = ink) {
    rect(C.line, x, y, w, h, target);
    rect(fill, x + 1, y + 1, w - 2, h - 2, target);
  }

  // Small pixel maps: one character per pixel, '.' is transparent.
  function pixels(rows, legend, x, y, flip = false) {
    const w = rows[0].length;
    rows.forEach((row, j) => {
      for (let i = 0; i < w; i++) {
        const color = legend[row[i]];
        if (color) rect(color, x + (flip ? w - 1 - i : i), y + j, 1, 1);
      }
    });
  }

  // ---------- static layer: built once ----------
  const backdrop = document.createElement('canvas');
  backdrop.width = width;
  backdrop.height = height;
  const bg = backdrop.getContext('2d');

  function planks(x0, y0, w, h) {
    for (let y = y0; y < y0 + h; y++) {
      const row = Math.floor((y - floorTop) / 8);
      const r = (y - floorTop) % 8;
      const shade = row % 3 === 1 ? C.honeyShade : C.honey;
      for (let x = x0; x < x0 + w; x++) {
        const k = (x + (row % 2) * 16) % 32;
        const plank = Math.floor((x + (row % 2) * 16) / 32);
        let color = shade;
        if (r === 7 || k === 0) color = C.seam;
        else if ((r === 3 || r === 4) && k >= 5 && k < 12 && (plank * 7 + row * 3) % 5 < 3) color = C.shine;
        rect(color, x, y, 1, 1, bg);
      }
    }
  }

  function archWindow(x) {
    pixels([
      '....LLLLLLLL....',
      '..LLccccccccLL..',
      '.LccpPPPPPPpccL.',
      'LccpPPPPPPPPpccL',
      'LcpPPPPPPPPPPpcL',
      'LcpPPPPLLPPPPpcL',
      'LcpPPPPLLPPPPpcL',
      'LcLLLLLLLLLLLLcL',
      'LcpPPPPLLPPPPpcL',
      'LcpPPPPLLPPPPpcL',
      'LcpPPPPLLPPPPpcL',
      'LcpppppLLpppppcL',
      'LLLLLLLLLLLLLLLL',
      'LrrrrrrrrrrrrrrL',
      'LLLLLLLLLLLLLLLL'
    ], { L: C.line, c: C.creamShade, p: C.peri, P: C.periLight, r: C.rustLight }, x, 20);
  }

  function rug(x, y, w, h) {
    box(x, y, w, h, C.wine, bg);
    rect(C.cream, x + 3, y + 3, w - 6, 1, bg);
    rect(C.cream, x + 3, y + h - 4, w - 6, 1, bg);
    rect(C.cream, x + 3, y + 3, 1, h - 6, bg);
    rect(C.cream, x + w - 4, y + 3, 1, h - 6, bg);
    // Checkered corner knots, mirrored into all four corners.
    const knot = ['c.c', '.c.', 'c.c'];
    for (const [cx, cy] of [[x + 5, y + 5], [x + w - 8, y + 5], [x + 5, y + h - 8], [x + w - 8, y + h - 8]]) {
      knot.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'c') rect(C.cream, cx + i, cy + j, 1, 1, bg); }));
    }
  }

  function buildBackdrop() {
    rect(C.void, 0, 0, width, height, bg);
    for (const { x, w } of rooms) rect(C.line, x - 2, 14, w + 4, 164, bg);
    rect(C.line, hall.x, hall.y - 2, hall.w, hall.h + 4, bg);
    for (const { x, w } of rooms) {
      rect(C.cream, x, 16, w, floorTop - 16, bg);
      rect(C.creamShade, x, floorTop - 4, w, 3, bg);
      rect(C.line, x, floorTop - 1, w, 1, bg);
      planks(x, floorTop, w, 176 - floorTop);
    }
    planks(hall.x, hall.y, hall.w, hall.h);
    rug(50, 90, 62, 30);
    rug(188, 86, 62, 28);
  }

  // ---------- characters ----------
  const sprites = { down: [], up: [], left: [], right: [] };
  function recolor(data) {
    // The sweater was green; walk it onto the room's periwinkle so the
    // character belongs to the same palette as everything around her.
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
      if (a < 128 || !(g > r + 12 && g > b)) continue;
      const lit = (r + g + b) / 3 > 140;
      const hex = lit ? C.periLight : C.peri;
      data[i] = parseInt(hex.slice(1, 3), 16);
      data[i + 1] = parseInt(hex.slice(3, 5), 16);
      data[i + 2] = parseInt(hex.slice(5, 7), 16);
    }
  }
  for (const dir of Object.keys(sprites)) {
    for (let f = 0; f < 4; f++) {
      const image = new Image();
      image.addEventListener('load', () => {
        // Source art is exported at 10×; sample it back to one pixel per pixel.
        const w = Math.floor(image.width / 10);
        const h = Math.floor(image.height / 10);
        const frame = document.createElement('canvas');
        frame.width = w;
        frame.height = h;
        const g = frame.getContext('2d');
        g.imageSmoothingEnabled = false;
        g.drawImage(image, 0, 0, w * 10, h * 10, 0, 0, w, h);
        const pixelsData = g.getImageData(0, 0, w, h);
        recolor(pixelsData.data);
        g.putImageData(pixelsData, 0, 0);
        let minX = w, maxX = 0, maxY = 0;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          if (pixelsData.data[(y * w + x) * 4 + 3] > 128) {
            minX = Math.min(minX, x); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
          }
        }
        sprites[dir][f] = { frame, ox: Math.round((minX + maxX + 1) / 2), oy: maxY + 1 };
        if (state) draw(state);
      });
      image.src = 'images/' + dir + '_walking-' + f + '.png';
    }
  }

  const dogBody = [
    '............LLLL....',
    '...........LFfFfL...',
    '..LL......LfFffFfL..',
    '.LFfL....LFfeffffmL.',
    '.LfFL....LfFfffmmmnL',
    '..LfL....LFfFffmmmL.',
    '..LfLLLLLLfFfLLLLL..',
    '..LfFfFfFfLpppL.....',
    '..LFfFfFfFfFfFL.....',
    '..LfFfFfFfFfFfL.....',
    '...LLLLLLLLLLL......'
  ];
  const dogLegs = [
    ['...Lf.Lf...Lf.Lf....', '...Lf.Lf...Lf.Lf....', '...LL.LL...LL.LL....'],
    ['..Lf...Lf.Lf...Lf...', '.Lf.....LfLf.....Lf.', '.LL.....LLLL.....LL.'],
    ['....LfLf....LfLf....', '....LfLf....LfLf....', '....LLLL....LLLL....']
  ];
  const dogLegend = { L: C.dogLine, f: C.fur, F: C.furLight, m: C.muzzle, n: C.dogLine, e: C.dogLine, p: C.peri };

  function shadow(x, y, w) {
    rect(C.seam, x - w / 2 + 1, y - 1, w - 2, 1);
    rect(C.seam, x - w / 2 + 2, y, w - 4, 1);
  }

  function person({ x, y, phase, dir }) {
    const px = Math.round(x * width);
    const py = Math.round(y * height);
    const frames = sprites[dir] ?? sprites.down;
    const sprite = frames[phase ? Math.floor(phase * 4) % 4 : 0] ?? frames[0];
    shadow(px, py, 12);
    if (sprite) context.drawImage(sprite.frame, px - sprite.ox, py - sprite.oy);
  }

  function brazos({ dogX, dogY, dogFrame, dogLeft, alert }) {
    const x = Math.round(dogX * width);
    const y = Math.round(dogY * height);
    shadow(x, y, 14);
    pixels([...dogBody, ...dogLegs[dogFrame]], dogLegend, x - 10, y - 14, dogLeft);
    if (alert) {
      pixels([
        'LLLLLLL',
        'LwwLwwL',
        'LwwLwwL',
        'LwwwwwL',
        'LwwLwwL',
        'LLLLLLL',
        '..LL...'
      ], { L: C.line, w: C.paper }, x - 3, y - 24);
    }
  }

  // ---------- furniture (each is also a clickable prop) ----------
  function desk(x, y) {
    rect(C.seam, x + 2, y + 34, 52, 1);
    box(x + 2, y + 26, 6, 9, C.rust);
    box(x + 46, y + 26, 6, 9, C.rust);
    box(x, y + 12, 54, 16, C.rust);
    rect(C.rustLight, x + 1, y + 13, 52, 8);
    rect(C.line, x + 1, y + 21, 52, 1);
    box(x + 36, y + 22, 14, 5, C.rustLight);
    rect(C.paper, x + 42, y + 24, 2, 1);
    // laptop with code on the screen
    box(x + 18, y, 22, 14, C.line);
    rect(C.peri, x + 19, y + 1, 20, 11);
    for (const [dx, dy, w, c] of [[2, 2, 8, C.paper], [4, 4, 10, C.periLight], [4, 6, 6, C.shine], [2, 8, 9, C.paper], [2, 10, 4, C.periLight]]) {
      rect(c, x + 19 + dx, y + 1 + dy - 1, w, 1);
    }
    box(x + 16, y + 13, 26, 4, C.periLight);
    // notes and a mug
    box(x + 4, y + 14, 10, 6, C.paper);
    rect(C.seam, x + 6, y + 16, 6, 1);
    rect(C.seam, x + 6, y + 18, 4, 1);
    box(x + 45, y + 11, 6, 7, C.paper);
    rect(C.wine, x + 47, y + 13, 2, 2);
  }

  function chair(x, y) {
    rect(C.seam, x + 1, y + 13, 12, 1);
    rect(C.line, x + 2, y + 9, 2, 4);
    rect(C.line, x + 10, y + 9, 2, 4);
    box(x, y, 14, 10, C.peri);
    rect(C.periLight, x + 1, y + 1, 12, 2);
  }

  function shelf(x, y) {
    rect(C.seam, x + 1, y + 30, 31, 1);
    box(x, y, 32, 30, C.rust);
    rect(C.rustLight, x + 1, y + 1, 30, 2);
    const books = [C.peri, C.wine, C.paper, C.periLight, C.wineDark, C.peri, C.shine];
    for (let s = 0; s < 3; s++) {
      const top = y + 3 + s * 9;
      box(x + 3, top, 26, 8, C.line);
      let bx = x + 4;
      for (let i = 0; bx < x + 28; i++) {
        if (s === 1 && bx > x + 18) {
          // a ball of yarn on the middle shelf
          pixels(['.ww.', 'wWww', 'wwWw', '.ww.'], { w: C.wine, W: C.cream }, x + 21, top + 3);
          break;
        }
        const bw = 2 + ((i + s) % 2);
        const bh = 4 + ((i * 2 + s) % 3);
        rect(books[(i * 3 + s) % books.length], bx, top + 7 - bh, bw, bh);
        bx += bw + 1;
      }
    }
  }

  function table(x, y) {
    rect(C.seam, x + 3, y + 30, 42, 1);
    // chair tucked in behind the table
    box(x + 16, y, 14, 9, C.peri);
    rect(C.periLight, x + 17, y + 1, 12, 1);
    box(x + 2, y + 18, 5, 12, C.rust);
    box(x + 39, y + 18, 5, 12, C.rust);
    box(x, y + 6, 46, 15, C.rust);
    rect(C.rustLight, x + 1, y + 7, 44, 10);
    // cheesecake on a plate, one slice already gone
    rect(C.line, x + 14, y + 15, 18, 1);
    rect(C.paper, x + 14, y + 13, 18, 2);
    pixels([
      'LLLLLL...',
      'LcwccwLL.',
      'LccccccL.',
      'LssssssL.',
      'LLLLLLLL.'
    ], { L: C.line, c: C.shine, w: C.wine, s: C.rustLight }, x + 18, y + 9);
    box(x + 34, y + 12, 7, 4, C.paper);
    rect(C.shine, x + 36, y + 13, 3, 1);
  }

  function cabinet(x, y) {
    rect(C.seam, x + 1, y + 31, 38, 1);
    box(x, y + 6, 39, 26, C.rust);
    box(x - 1, y + 4, 41, 4, C.rustLight);
    for (const top of [y + 9, y + 16, y + 23]) {
      box(x + 3, top, 33, 7, C.rustLight);
      rect(C.line, x + 18, top + 3, 3, 1);
    }
    // a bone label on the top drawer
    pixels(['ww...ww', '.wwwww.', 'ww...ww'], { w: C.paper }, x + 8, y + 11);
    // treat jar
    pixels([
      '.LLLLLLL.',
      '.LwwwwwL.',
      'LLLLLLLLL',
      'LPPPPPPPL',
      'LPsPPsPPL',
      'LPPsPPsPL',
      'LsPPsPPPL',
      'LLLLLLLLL'
    ], { L: C.line, w: C.wine, P: C.periLight, s: C.shine }, x + 25, y - 3);
  }

  function recorder(x, y) {
    rect(C.seam, x + 4, y + 21, 16, 1);
    box(x + 5, y + 14, 3, 8, C.rust);
    box(x + 16, y + 14, 3, 8, C.rust);
    box(x + 3, y + 10, 18, 6, C.rustLight);
    rect(C.line, x + 8, y + 10, 8, 1);
    rect(C.line, x + 11, y + 3, 2, 8);
    pixels([
      '.LLLL.',
      'LPPpPL',
      'LpPpPL',
      'LPpPpL',
      'LpPpPL',
      'LPPPPL',
      '.LLLL.'
    ], { L: C.line, P: C.periLight, p: C.peri }, x + 9, y - 4);
    rect(C.wine, x + 17, y + 12, 1, 1);
  }

  function door(x, y) {
    // Doormat first, then the door set into the kitchen's east wall.
    box(x + 1, y + 13, 12, 12, C.wine);
    rect(C.cream, x + 3, y + 15, 8, 1);
    rect(C.cream, x + 3, y + 22, 8, 1);
    box(x + 14, y, 8, 38, C.line);
    box(x + 15, y + 1, 6, 36, C.rust);
    rect(C.rustLight, x + 16, y + 2, 1, 34);
    rect(C.shine, x + 16, y + 19, 2, 2);
  }

  function brazosPortrait(x, y) {
    box(x, y, 14, 12, C.rust);
    rect(C.cream, x + 2, y + 2, 10, 8);
    pixels(['..ff..', '.fffff', 'ffffmm', '.ffff.'], { f: C.fur, m: C.muzzle }, x + 4, y + 4);
  }

  function dogBed(x, y) {
    pixels([
      '..LLLLLLLLLLLLLLLLLL..',
      '.LwwwwwwwwwwwwwwwwwwL.',
      'LwPPPPPPPPPPPPPPPPPPwL',
      'LwPPPPPPPPPPPPPPPPPPwL',
      '.LwwwwwwwwwwwwwwwwwwL.',
      '..LLLLLLLLLLLLLLLLLL..'
    ], { L: C.line, w: C.wine, P: C.periLight }, x, y);
  }

  const furniture = [
    ['desk', 26, 38, 54, 35, desk],
    ['shelf', 107, 20, 32, 30, shelf],
    ['table', 198, 76, 46, 31, table],
    ['cabinet', 263, 43, 39, 31, cabinet],
    ['recorder', 116, 111, 23, 22, recorder],
    ['door', 282, 100, 22, 38, door]
  ];
  for (const [key, x, y, w, h] of furniture) {
    const button = document.querySelector('[data-story="' + key + '"]');
    Object.assign(button.style, {
      left: x / width * 100 + '%',
      top: y / height * 100 + '%',
      width: w / width * 100 + '%',
      height: h / height * 100 + '%'
    });
  }

  buildBackdrop();
  // Wall decorations and floor-level pieces never overlap anyone, so they
  // live on the static layer too.
  const draws = [() => archWindow(84), () => archWindow(220), () => brazosPortrait(184, 24),
    () => dogBed(210, 132)];
  ink = bg;
  draws.forEach(paint => paint());
  ink = context;

  let state;
  function draw(next) {
    state = next;
    context.drawImage(backdrop, 0, 0);
    const objects = [
      ...furniture.map(([, x, y, , h, paint]) => ({ depth: y + h, paint: () => paint(x, y) })),
      { depth: 80, paint: () => chair(44, 66) },
      { depth: state.y * height, paint: () => person(state) },
      { depth: state.dogY * height, paint: () => brazos(state) }
    ];
    objects.sort((a, b) => a.depth - b.depth).forEach(object => object.paint());
  }

  function walkable(x, y) {
    return x >= .055 && x <= .945 && y >= .25 && y <= .91 &&
      (x < .48 || x > .52 || (y >= .5 && y <= .67));
  }

  function waypoint(x, y, goalX, goalY) {
    if ((x < .48 && goalX > .52) || (x > .52 && goalX < .48) || (x >= .48 && x <= .52)) {
      return [x < .48 ? .525 : x > .52 ? .475 : goalX < .48 ? .475 : .525, .59];
    }
    return [goalX, goalY];
  }

  return { draw, walkable, waypoint };
})();
