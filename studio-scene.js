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

  const vertical = {};
  for (const dir of ['up','down']) {
    vertical[dir] = Array.from({length:4}, (_,i) => {
      const frame = new Image();
      frame.onload = refresh;
      frame.src = 'images/studio/natasha-'+dir+'-'+i+'.png';
      return frame;
    });
  }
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
    ctx.clip(diningChair);
    ctx.drawImage(plate,0,0,W,H);
    ctx.restore();
  }
  function secondChair() {
    ctx.save();
    ctx.translate(2271,-1);
    ctx.scale(-1,1);
    ctx.clip(diningChair);
    ctx.drawImage(plate,0,0,W,H);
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
    if (!cast.naturalWidth) return;
    const stride = next.phase ? (1 - Math.cos(next.phase * Math.PI * 2)) / 2 : 0;
    const person = () => actor(next.knitting ? 1273/W : next.seated ? 333/W : next.x, next.knitting ? 696/H : next.seated ? 624/H : next.y, next.knitting || next.seated || next.facing < 0, () => {
      if (next.seated || next.knitting) {
        ctx.translate(-830,-595);
        joint(backLeg,-.95);
        joint(frontLeg,-.52);
        piece(torso);
        if (next.knitting) {
          const stitch = Math.sin(performance.now()/175);
          ctx.fillStyle = '#ad789e';
          ctx.fillRect(832,532,29,16);
          ctx.strokeStyle = '#704a36';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(835,540); ctx.lineTo(863,514+stitch*6);
          ctx.moveTo(855,540); ctx.lineTo(837,513-stitch*6);
          ctx.stroke();
          joint(nearArm, -1.05+.08*stitch,818,501);
        }
        return;
      }
      if (next.x >= .45 && next.x <= .53 && vertical[next.dir]) {
        const frame = vertical[next.dir][Math.floor(next.phase*4)%4];
        if (frame.naturalWidth) {
          const w = Math.round(174*frame.naturalWidth/frame.naturalHeight);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(frame,-w/2,-174,w,174);
          return;
        }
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
    const layers = [[next.knitting ? .765 : next.y, person], [next.dogY, pet], [.753, secondChair], [.77, diningLayer]];
    layers.sort(([a],[b]) => a-b).forEach(([,paint]) => paint());
  }
  // Each object has a floor position where the visitor can approach it.
  const props = {
    desk: [244, 350, 129, 134, .27, .71],
    book: [108,474,90,64,.151,.725],
    chair: [269,493,127,162,.26,.72],
    shelf: [492, 202, 199, 367, .36, .65],
    table: [1029, 503, 164, 220, .756, .76],
    cabinet: [1172, 428, 73, 102, .735, .607],
    chest: [767,462,106,85,.49,.59],
    plant: [25,553,150,199,.145,.784],
    cake: [1197,344,103,68,.771,.595],
    coffee: [379,420,56,56,.251,.666],
    basket: [1494,585,132,158,.913,.785],
    door: [758,771,121,30,.49,.834]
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
  function clearPath(x,y,gx,gy) {
    const steps = Math.ceil(Math.hypot(gx-x,gy-y)*250);
    for (let i=1;i<=steps;i++) {
      if (!walkable(x+(gx-x)*i/steps,y+(gy-y)*i/steps)) return false;
    }
    return true;
  }
  function waypoint(x,y,gx,gy) {
    if (clearPath(x,y,gx,gy)) return [gx,gy];
    const nodes = [[x,y], ...junctions, [gx,gy]];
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
        if (cost < costs[i] && clearPath(ax,ay,bx,by)) {
          costs[i]=cost;
          first[i]=best===0 ? i : first[best];
        }
      });
    }
    return [x,y];
  }
  return { draw, walkable, waypoint, approach: id => props[id].slice(4) };
})();
