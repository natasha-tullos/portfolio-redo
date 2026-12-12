const studio = (() => {
  const canvas = document.querySelector('#tiles');
  const ctx = canvas.getContext('2d');
  const W = canvas.width = 1672;
  const H = canvas.height = 941;
  const cast = new Image();
  const plate = new Image();
  let state;
  const refresh = () => { if (state) draw(state); };
  cast.onload = plate.onload = refresh;
  cast.src = 'images/studio/studio-cast.png';
  plate.src = 'images/studio/illustrated-room.png';

  function sceneImage(name) {
    const image = new Image();
    image.onload = refresh;
    image.src = 'images/studio/' + name + '.png';
    return image;
  }
  const vertical = {down:sceneImage('walk-front'), up:sceneImage('walk-back')};
  const deskPose = sceneImage('desk-seated');
  const seatedKnitter = sceneImage('knitting-seated');
  const matchingChair = sceneImage('dining-chair');

  // Polygons trace the original art. Anchors sit at the character's feet.
  const torso = new Path2D('M775 473 L775 461 784 455 781 440 782 430 792 419 805 418 812 426 832 425 846 431 851 428 862 435 868 446 865 456 859 457 857 473 853 475 858 483 849 490 844 490 847 499 855 512 856 523 863 528 864 535 857 540 851 537 849 542 813 544 805 541 799 547 790 546 784 540 788 529 808 498 801 493 792 499 791 493 784 495 787 484 779 485 784 474 Z');
  const nearArm = new Path2D('M812 496 Q820 489 828 501 Q830 509 820 520 L806 539 799 547 790 546 784 540 788 529 Z');
  const farArm = new Path2D('M842 499 L848 503 855 512 856 523 863 528 864 535 857 540 851 537 848 528 Z');
  const core = new Path2D('M770 415 H875 V490 H844 L850 541 809 544 813 519 808 507 807 499 H770 Z');
  const backLeg = new Path2D('M808 536 L835 538 829 555 811 574 808 589 800 596 794 594 781 579 781 568 793 561 803 547 Z');
  const frontLeg = new Path2D('M827 538 L847 537 850 548 862 568 871 567 877 574 875 583 858 593 850 593 841 578 828 565 818 553 Z');
  const dog = new Path2D('M1241 548 L1244 537 1251 532 1251 519 1258 512 1269 508 1274 503 1283 506 1290 503 1304 509 1314 520 1316 531 1323 544 1321 556 1336 565 1349 578 1359 593 1364 611 1364 623 1373 622 1378 633 1372 641 1356 646 1337 644 1314 648 1298 647 1296 640 1301 632 1291 630 1286 634 1273 633 1269 627 1274 618 1274 597 1269 585 1271 574 1284 567 1265 566 1251 561 1244 555 Z');
  function piece(shape) {
    ctx.save();
    ctx.clip(shape);
    ctx.drawImage(cast, 0, 0, W, H);
    ctx.restore();
  }
  function joint(shape, angle, x = 831, y = 542) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.translate(-x, -y);
    piece(shape);
    ctx.restore();
  }
  function actor(x, y, flip, fn) {
    ctx.save();
    ctx.translate(x * W, y * H);
    ctx.scale(flip ? -1 : 1, 1);
    fn();
    ctx.restore();
  }
  const diningChair = new Path2D('M964 545 Q972 524 989 536 L1017 588 1030 587 1031 638 1021 652 1018 682 1010 686 1009 658 992 659 986 704 976 704 979 653 981 614 Z');
  const diningTable = new Path2D('M1027 507 L1056 504 1051 488 1064 487 1060 475 1074 470 1085 457 1103 464 1114 456 1127 466 1142 471 1149 487 1141 505 1188 505 1194 631 1181 641 1176 721 1157 723 1156 643 1068 643 1064 723 1043 724 1042 640 1027 634 Z');
  function diningLayer() {
    ctx.save();
    ctx.clip(diningTable);
    ctx.drawImage(plate,0,0,W,H);
    ctx.restore();
    ctx.save();
    ctx.translate(989,704);
    ctx.scale(1.15,1.15);
    ctx.translate(-989,-704);
    ctx.clip(diningChair);
    ctx.drawImage(plate,0,0,W,H);
    ctx.restore();
  }
  function secondChair() {
    if (matchingChair.naturalWidth) ctx.drawImage(matchingChair,1181,509,127,199);
  }
  function knittingProject() {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#7a4874';
    // The working yarn feeds from the ball into the live edge at the needles.
    ctx.stroke(new Path2D('M1144 592 C1144 612 1155 615 1160 607 S1176 596 1186 609 Q1202 630 1230 633'));
    ctx.fillStyle = '#b880a9';
    ctx.beginPath();ctx.ellipse(1139,590,13,11,-.3,0,Math.PI*2);
    ctx.fill();ctx.stroke();
    ctx.stroke(new Path2D('M1129 585q8 1 16 12 M1133 581q10 3 16 12 M1128 591q8 -1 14 -10 M1130 596q7 -1 12 -6'));
    // A little tee drapes over the table edge, with the unfinished hem
    // gathered toward the seated character.
    const tee = new Path2D('M1163 577l9 -5q5 6 10 2l11 6 8 12 -8 5 -6 -6 3 16q7 11 19 15l20 6 -2 6 -24 -5q-16 -4 -25 -16l-10 -20 -3 7 -10 -6z');
    ctx.fillStyle='#c98eae';ctx.fill(tee);ctx.stroke(tee);
    ctx.strokeStyle='#9b658e';
    ctx.stroke(new Path2D('M1172 575q5 8 11 2 M1160 590l7 4 M1192 591l6 -3 M1180 601l2 3 1 -4 M1185 608l2 3 1 -4 M1194 619l3 2 0 -3 M1207 625l3 2 1 -3'));
    ctx.strokeStyle='#915778';
    ctx.stroke(new Path2D('M1228 632 Q1215 628 1197 610 Q1184 594 1180 571 L1184 557'));
    ctx.restore();
  }
  function draw(next) {
    state = next;
    if (!plate.naturalWidth) return;
    ctx.drawImage(plate, 0, 0, W, H);
    // A wood threshold and brass handle mark the end of the entrance runner.
    ctx.fillStyle = '#653c40'; ctx.fillRect(760,776,117,23);
    ctx.fillStyle = '#a86e55'; ctx.fillRect(765,780,107,15);
    ctx.fillStyle = '#eac283'; ctx.fillRect(845,784,14,4);
    // Scale the office seat around its wheelbase, keeping the desk fixed.
    ctx.save();
    ctx.translate(332,657);
    ctx.scale(1.18,1.18);
    ctx.translate(-332,-657);
    ctx.clip(new Path2D('M272 559 Q273 542 301 540 L316 542 Q320 505 354 493 Q386 479 394 498 L392 548 Q391 573 374 578 L350 583 340 590 338 609 377 610 387 627 381 636 374 633 369 623 338 622 338 653 329 659 321 652 323 624 296 629 289 643 280 645 274 638 281 621 315 610 320 589 Q290 588 273 575 Z'));
    ctx.drawImage(plate,0,0,W,H);
    ctx.restore();
    if (!cast.naturalWidth) return;
    const stride = next.phase ? (1 - Math.cos(next.phase * Math.PI * 2)) / 2 : 0;
    const person = () => actor(next.seated ? 333/W : next.x, next.seated ? 645/H : next.y, next.seated || (!vertical[next.dir] && next.facing < 0), () => {
      // Match the knitting portrait’s bun-to-chin measurement and keep feet anchored.
      ctx.scale(1.42,1.42);
      const portrait = vertical[next.dir];
      if (portrait?.naturalWidth) {
        const w = portrait.width;
        const h = portrait.height;
        const waist = 116;
        const lift = Math.round(2 * stride);
        ctx.drawImage(portrait,0,0,w,waist,-w/2,-h-lift,w,waist);
        ctx.save();
        if (next.phase >= .5) ctx.scale(-1,1);
        ctx.drawImage(portrait,0,waist,w,h-waist,-w/2,waist-h-lift,w,h-waist+lift);
        ctx.restore();
        return;
      }
      ctx.translate(-830, -595 - 3 * stride);
      joint(backLeg, -.68 * stride);
      joint(frontLeg, .68 * stride);
      joint(farArm, .54 * stride, 844, 501);
      ctx.save();
      ctx.clip(core);
      piece(torso);
      ctx.restore();
      joint(nearArm, -.95 * stride, 818, 501);
    });
    const pet = () => actor(next.dogX, next.dogY, !next.dogLeft, () => {
      ctx.translate(-1310, -648 - (next.dogFrame === 2 ? 3 : 0));
      piece(dog);
      if (next.alert) ctx.drawImage(cast, 1269, 465, 38, 38, 1269, 465, 38, 38);
    });
    const layers = [[next.dogY, pet], [.77, diningLayer]];
    if (next.knitting && seatedKnitter.naturalWidth) {
      layers.push([.772, () => {
        // Anchor the shoes and chair. Move only the hands and needles
        // through a short stitch, tapering motion to zero at both seams.
        ctx.save();
        ctx.translate(1098,396);
        ctx.scale(1.1,1.1);
        const beat = Math.sin(performance.now()/235);
        const w = seatedKnitter.width;
        const h = seatedKnitter.height;
        const wristEdge = 108;
        ctx.drawImage(seatedKnitter,wristEdge,0,w-wristEdge,h,wristEdge,0,w-wristEdge,h);
        for (let row=0;row<h;row+=2) {
          const influence = Math.max(0,1-Math.abs(row-139)/28);
          const shift = beat*2.7*influence;
          ctx.drawImage(seatedKnitter,0,row,wristEdge,2,shift,row,wristEdge-shift,2);
        }
        ctx.restore();
      }]);
      layers.push([.773, knittingProject]);
    } else {
      const deskVisitor = () => {
        if (!deskPose.naturalWidth) return;
        const t = Math.min(1, Math.max(0,(performance.now()-next.sitStarted)/320));
        const settle = 1-Math.pow(1-t,3);
        ctx.drawImage(deskPose,219+8*settle,323+18*settle,165,211);
        // The chair back sits between the visitor and the camera.
        ctx.save();
        ctx.translate(332,657);
        ctx.scale(1.18,1.18);
        ctx.translate(-332,-657);
        ctx.clip(new Path2D('M314 551 Q315 495 370 490 Q396 484 394 510 L389 551 Q386 577 365 580 L334 580 Q316 579 314 566 Z'));
        ctx.drawImage(plate,0,0,W,H);
        ctx.restore();
      };
      layers.push([next.y,next.seated ? deskVisitor : person],[.753,secondChair]);
    }
    layers.sort(([a],[b]) => a-b).forEach(([,paint]) => paint());
  }
  // Each object has a floor position where the visitor can approach it.
  const props = {
    desk: [244, 350, 129, 134, .27, .71],
    book: [108,474,90,64,.151,.725],
    chair: [269,493,127,162,.26,.72],
    shelf: [492, 202, 199, 367, .36, .65],
    cabinet: [1172, 428, 73, 102, .735, .607],
    chest: [767,462,106,85,.49,.59],
    plant: [25,553,150,199,.145,.784],
    cake: [1197,344,103,68,.771,.595],
    coffee: [379,420,56,56,.251,.666],
    basket: [1494,585,132,158,.913,.785],
    door: [758,771,121,30,.49,.834],
    // The little shelf with the microphone, above the knitting basket.
    recorder: [1495,370,140,130,.92,.62]
  };
  for (const [id, [x,y,w,h]] of Object.entries(props)) {
    const button = document.querySelector('[data-story="'+id+'"]');
    Object.assign(button.style, { left:x/W*100+'%', top:y/H*100+'%', width:w/W*100+'%', height:h/H*100+'%' });
  }
  function walkable(x,y) {
    if (x >= .458 && x <= .52 && y >= .62 && y <= .848) return true;
    if (x < .14 || x > .96 || y < .585 || y > .795) return false;
    if (x > .42 && x < .56 && y > .665) return false;
    if (x > .575 && x < .748 && y > .637 && y < .775) return false;
    return !(x < .247 && y < .71);
  }
  const junctions = [[.49,.635],[.265,.635],[.265,.74],[.39,.635],[.56,.635],[.565,.784],[.756,.784],[.756,.623],[.565,.623],[.735,.605]];
  // Brazos is about 140px long but anchored at one point between his paws.
  // Testing both ends of his body keeps his head and tail out of the
  // furniture and walls, not just his feet.
  const DOG_REACH = 70 / W;
  function dogWalkable(x,y) {
    return walkable(x,y) && walkable(x-DOG_REACH,y) && walkable(x+DOG_REACH,y);
  }
  // Routes keep a little clearance so rounding never tips him into an edge.
  const PAD_X = 12 / W;
  const PAD_Y = 8 / H;
  function dogRoomy(x,y) {
    return dogWalkable(x,y) && dogWalkable(x-PAD_X,y) && dogWalkable(x+PAD_X,y) &&
      dogWalkable(x,y-PAD_Y) && dogWalkable(x,y+PAD_Y);
  }
  // The closest spot where `ok` holds, searching outward in small rings.
  function nearestOpen(x,y,ok) {
    if (ok(x,y)) return [x,y];
    for (let r=1;r<=60;r++) {
      for (let a=0;a<24;a++) {
        const nx = x+Math.cos(a/24*Math.PI*2)*r*4/W;
        const ny = y+Math.sin(a/24*Math.PI*2)*r*4/H;
        if (ok(nx,ny)) return [nx,ny];
      }
    }
    return [x,y];
  }
  function clearPath(x,y,gx,gy,ok=walkable) {
    const steps = Math.ceil(Math.hypot(gx-x,gy-y)*250);
    for (let i=1;i<=steps;i++) {
      if (!ok(x+(gx-x)*i/steps,y+(gy-y)*i/steps)) return false;
    }
    return true;
  }
  function waypoint(x,y,gx,gy,ok=walkable) {
    if (clearPath(x,y,gx,gy,ok)) return [gx,gy];
    const nodes = [[x,y], ...junctions.map(([jx,jy]) => nearestOpen(jx,jy,ok)), [gx,gy]];
    const costs = nodes.map(() => Infinity);
    const first = [];
    const visited = new Set();
    costs[0] = 0;
    while (visited.size < nodes.length) {
      let best = -1;
      for (let i=0;i<nodes.length;i++) {
        if (!visited.has(i) && costs[i] < (costs[best] ?? Infinity)) best=i;
      }
      if (best < 0) break;
      if (best === nodes.length-1) return nodes[first[best]];
      visited.add(best);
      const [ax,ay] = nodes[best];
      nodes.forEach(([bx,by],i) => {
        const cost = costs[best]+Math.hypot((ax-bx)*W,(ay-by)*H);
        if (cost < costs[i] && clearPath(ax,ay,bx,by,ok)) {
          costs[i]=cost;
          first[i]=best===0 ? i : first[best];
        }
      });
    }
    return [x,y];
  }
  // Brazos routes over a fine floor grid instead of the person's turn points,
  // which are too tight for his body. Each cell is open if he fits there.
  const grid = { x0: .12, y0: .57, cw: 1/150, ch: 1/220, cols: 128, rows: 64 };
  const openCell = [];
  for (let r=0;r<grid.rows;r++) for (let c=0;c<grid.cols;c++) {
    openCell.push(dogRoomy(grid.x0+(c+.5)*grid.cw, grid.y0+(r+.5)*grid.ch));
  }
  const cellAt = (x,y) => {
    const c = Math.min(grid.cols-1, Math.max(0, Math.floor((x-grid.x0)/grid.cw)));
    const r = Math.min(grid.rows-1, Math.max(0, Math.floor((y-grid.y0)/grid.ch)));
    return r*grid.cols+c;
  };
  const centre = i => [grid.x0+(i%grid.cols+.5)*grid.cw, grid.y0+(Math.floor(i/grid.cols)+.5)*grid.ch];
  function gridPath(from,to) {
    const previous = new Int32Array(openCell.length).fill(-1);
    previous[from] = from;
    const queue = [from];
    for (let q=0;q<queue.length;q++) {
      const i = queue[q];
      if (i === to) break;
      const c = i%grid.cols;
      for (const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
        if (c+dc < 0 || c+dc >= grid.cols) continue;
        const n = i+dr*grid.cols+dc;
        if (n < 0 || n >= openCell.length || previous[n] !== -1 || !openCell[n]) continue;
        previous[n] = i;
        queue.push(n);
      }
    }
    if (previous[to] === -1) return null;
    const path = [to];
    while (path[0] !== from) path.unshift(previous[path[0]]);
    return path;
  }
  // Brazos's next step toward a goal: step out of anything he starts inside,
  // aim for the nearest spot where his whole body fits, and head for the
  // farthest point along the grid route he can reach in a straight line.
  function dogWaypoint(x,y,gx,gy) {
    if (!dogRoomy(x,y)) return nearestOpen(x,y,dogRoomy);
    const [tx,ty] = nearestOpen(gx,gy,dogRoomy);
    if (clearPath(x,y,tx,ty,dogRoomy)) return [tx,ty];
    let to = cellAt(tx,ty);
    if (!openCell[to]) to = cellAt(...nearestOpen(tx,ty,(cx,cy) => openCell[cellAt(cx,cy)]));
    const path = gridPath(cellAt(x,y), to);
    if (!path) return [x,y];
    for (let k=path.length-1;k>0;k--) {
      const [px,py] = k === path.length-1 ? [tx,ty] : centre(path[k]);
      if (clearPath(x,y,px,py,dogRoomy)) return [px,py];
    }
    return centre(path[Math.min(1,path.length-1)]);
  }
  return { draw, walkable, waypoint, dogWaypoint, dogWalkable, approach: id => props[id].slice(4) };
})();
