const studio = (() => {
  const canvas = document.querySelector('#tiles');
  const context = canvas.getContext('2d');
  const width = 320;
  const height = 192;
  const palette = {
    ink: '#282333', plum: '#443448', mortar: '#65526a', wall: '#9b7f98',
    trim: '#bda0ac', oak: '#af7959', lightOak: '#bc8560', darkOak: '#a36e52',
    seam: '#8b5c4d', floorLight: '#c7956b', glow: '#d9a976', rug: '#735975',
    rugEdge: '#b38b91', shadow: '#79524d', hair: '#493538', skin: '#d9a48a',
    shirt: '#a681ac', shirtLight: '#c29bbd', shoe: '#f2d7b3'
  };
  const furniture = [
    ['desk', 'desk', 26, 38, 54, 35],
    ['shelf', 'shelf', 107, 20, 32, 30],
    ['table', 'cheesecake', 201, 38, 53, 35],
    ['cabinet', 'treat-cabinet', 263, 43, 39, 31],
    ['recorder', 'recorder', 116, 111, 23, 22],
    ['door', 'door', 268, 112, 25, 36]
  ];
  const images = new Map();
  let state;
  canvas.width = width;
  canvas.height = height;
  context.imageSmoothingEnabled = false;

  function rect(color, x, y, w, h) {
    context.fillStyle = color;
    context.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function load(name) {
    const image = new Image();
    image.addEventListener('load', () => { if (state) draw(state); });
    image.src = 'images/studio/' + name + '.png';
    images.set(name, image);
  }

  function sprite(name, x, y, w, h, flip = false) {
    const image = images.get(name);
    if (!image?.naturalWidth) return;
    context.save();
    context.translate(Math.round(x) + (flip ? w : 0), Math.round(y));
    if (flip) context.scale(-1, 1);
    context.drawImage(image, 0, 0, w, h);
    context.restore();
  }

  for (const [key, name, x, y, w, h] of furniture) {
    load(name);
    const button = document.querySelector('[data-story="' + key + '"]');
    Object.assign(button.style, {
      left: x / width * 100 + '%',
      top: y / height * 100 + '%',
      width: w / width * 100 + '%',
      height: h / height * 100 + '%'
    });
  }
  for (let i = 0; i < 3; i++) load('brazos-' + i);

  function floor() {
    rect(palette.ink, 0, 0, width, height);
    for (let row = 1; row < 11; row++) {
      for (let col = 1; col < 19; col++) {
        const x = col * 16;
        const y = row * 16;
        const boards = [palette.oak, palette.lightOak, palette.darkOak];
        rect(boards[(row + col * 2) % 3], x, y, 16, 16);
        for (let plank = 0; plank < 2; plank++) {
          rect(palette.seam, x, y + plank * 8, 16, 1);
          rect(palette.seam, x + ((row + plank) % 2) * 8, y + plank * 8, 1, 8);
          rect(palette.floorLight, x + 4 + plank * 6, y + 3 + plank * 8, 4, 1);
        }
      }
    }
    rect(palette.wall, 16, 16, 288, 20);
    rect(palette.trim, 16, 16, 288, 2);
    rect(palette.mortar, 16, 34, 288, 3);
    rect(palette.plum, 16, 37, 320 - 32, 3);
    rect(palette.plum, 154, 16, 12, 75);
    rect(palette.wall, 156, 17, 8, 69);
    rect(palette.mortar, 154, 88, 12, 3);
    rect(palette.plum, 154, 137, 12, 39);
    rect(palette.wall, 156, 137, 8, 37);
    rect(palette.trim, 154, 134, 12, 3);
    rect(palette.darkOak, 154, 95, 12, 1);
    rect(palette.darkOak, 154, 131, 12, 1);
    for (const [x, y, w] of [[56, 93, 52], [221, 104, 36]]) {
      rect(palette.rugEdge, x, y, w, 23);
      rect(palette.rug, x + 2, y + 2, w - 4, 19);
      for (let i = 5; i < w - 2; i += 6) {
        rect(palette.rugEdge, x + i, y + 4, 2, 2);
        rect(palette.rugEdge, x + i, y + 17, 2, 2);
      }
    }
    // One desk lamp. The two hard-edged color bands share the tile grid.
    rect(palette.floorLight, 28, 71, 42, 7);
    rect(palette.glow, 33, 72, 31, 4);
  }

  function person({ x, y, phase, facing }) {
    const px = Math.round(x * width);
    const py = Math.round(y * height);
    const step = phase === 0 ? 0 : Math.sign(Math.sin(phase * 2 * Math.PI));
    rect(palette.shadow, px - 6, py - 2, 12, 2);
    rect(palette.ink, px - 4 + step, py - 7, 3, 6);
    rect(palette.ink, px + 1 - step, py - 7, 3, 6);
    rect(palette.shoe, px - 4 + step, py - 2 - (step > 0), 3, 1);
    rect(palette.shoe, px + 1 - step, py - 2 - (step < 0), 3, 1);
    rect(palette.shirt, px - 5, py - 14, 10, 8);
    rect(palette.shirtLight, px - 2, py - 13, 3, 5);
    rect(palette.hair, px - 5, py - 23, 10, 11);
    rect(palette.hair, px - 3 - facing * 2, py - 25, 5, 5);
    rect(palette.skin, px - 3 + facing, py - 20, 6, 6);
    rect(palette.ink, px + facing * 2, py - 18, 1, 1);
  }

  function draw(next) {
    state = next;
    floor();
    const objects = [
      ...furniture.map(([, name, x, y, w, h]) => ({ depth: y + h, paint: () => sprite(name, x, y, w, h) })),
      { depth: state.y * height, paint: () => person(state) },
      { depth: state.dogY * height, paint: () => {
        const x = state.dogX * width;
        const y = state.dogY * height;
        sprite('brazos-' + state.dogFrame, x - 10, y - 14, 20, 15, state.dogLeft);
        if (state.alert) {
          rect(palette.shoe, x - 3, y - 22, 7, 8);
          rect(palette.ink, x, y - 21, 1, 4);
          rect(palette.ink, x, y - 16, 1, 1);
        }
      }}
    ];
    objects.sort((a, b) => a.depth - b.depth).forEach(object => object.paint());
  }

  function walkable(x, y) {
    return x >= .055 && x <= .945 && y >= .24 && y <= .91 &&
      (x < .48 || x > .52 || (y >= .49 && y <= .68));
  }

  function waypoint(x, y, goalX, goalY) {
    if ((x < .48 && goalX > .52) || (x > .52 && goalX < .48) || (x >= .48 && x <= .52)) {
      return [x < .48 ? .525 : x > .52 ? .475 : goalX < .48 ? .475 : .525, .59];
    }
    return [goalX, goalY];
  }

  return { draw, walkable, waypoint };
})();
