// All distances are in CSS pixels, time in seconds. Each bat has a place
// in the same sweeping arc, with independent wingbeats and banking.
const tau = 2 * Math.PI;
const { sin, cos } = Math;
const clamp = (n: number) => Math.max(0, Math.min(n, 1));
const smooth = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));

function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function flock(seed: number, compact: boolean, small = false) {
  const rand = random(seed);
  const count = small ? 8 : compact ? 25 : 39;
  const direction = small && seed % 2 === 0 ? -1 : 1;
  return Array.from({ length: count }, (_, i) => {
    const lead = !small && i === count - 1;
    const depth = lead ? 1 : (i + rand()) / count * (small ? .61 : .94);
    const second = !lead && !small && i % 3 === 0;
    return {
      depth, direction: second ? -direction : direction,
      start: lead ? 1.13 : (second ? 1.46 : 0) + rand() * .97 + depth * .42,
      duration: (compact ? 4.1 : 4.75) - 1.73 * depth + rand() * .5,
      lane: lead ? -.17 : (rand() + rand() - 1) * .78,
      phase: rand() * tau,
      frequency: 4.15 - 1.85 * depth + rand() * .42,
      arc: rand() - .5,
      turn: rand() * tau,
      drift: 0, speed: 0, side: 0, lateral: 0,
    };
  });
}

type Bat = ReturnType<typeof flock>[number];
type Pen = CanvasRenderingContext2D;

function wing(pen: Pen, side: number, beat: number, bank: number, glide: number, rim: boolean) {
  // Rotate the arm and the outer fingers separately. The wrist leads
  // the tips on the downstroke and folds in on the recovery stroke.
  const stroke = (a: number) => sin(a) * (1 - glide) - .24 * glide;
  const sweep = (.5 - .5 * cos(beat)) * (1 - glide);
  const arm = .68 * stroke(beat) + bank * side * .25;
  const fingers = .96 * stroke(beat - .72) + .25 * sweep;
  const wrist = 43 * cos(arm) - 6 * sweep;
  const lift = -22 + 31 * sin(arm);
  const span = wrist + 56 * cos(fingers);
  const tip = lift - 3 + 38 * sin(fingers);
  const flex = 1 - .38 * sweep;
  const knuckle = wrist + (span - wrist) * .53;
  const web = lift + (tip - lift) * .53 + 37 * flex;
  const spur = wrist * .87;
  const edge = 22 + lift * .35;
  pen.save();
  pen.scale(side * (1 + side * bank * .35), 1);
  pen.beginPath();
  pen.moveTo(4, -5);
  pen.quadraticCurveTo(wrist * .52, lift * .25 - 4, wrist, lift);
  pen.quadraticCurveTo(wrist + (span - wrist) * .45, lift - 11, span, tip);
  // The three taut membrane bays form the silhouette even at small sizes.
  pen.quadraticCurveTo(knuckle + 5, web - 34 * flex, knuckle, web);
  pen.quadraticCurveTo(spur + 10, edge - 28 * flex, spur, edge);
  pen.quadraticCurveTo(20, edge - 14, 4, 21);
  pen.closePath();
  pen.fill();
  if (rim) pen.stroke();
  pen.restore();
}

export function drawBat(pen: Pen, beat: number, bank: number, size: number, dark: boolean, glide: number) {
  pen.fillStyle = dark ? "#060406" : "#191419";
  pen.strokeStyle = dark ? "rgba(255,95,68,.38)" : "rgba(0,0,0,.28)";
  pen.lineWidth = Math.min(2, 112 / size);
  pen.lineJoin = "round";
  wing(pen, -1, beat, bank, glide, size > 46);
  wing(pen, 1, beat + .06, bank, glide, size > 46);
  pen.beginPath();
  pen.moveTo(-10, -21);
  pen.lineTo(-3, -10);
  pen.lineTo(3, -10);
  pen.lineTo(10, -21);
  pen.bezierCurveTo(7, -5, 13, -1, 6, 17);
  pen.lineTo(0, 29);
  pen.lineTo(-6, 17);
  pen.bezierCurveTo(-13, -1, -7, -5, -10, -21);
  pen.fill();
}

export function sky(w: number, h: number, dark: boolean, dpr: number) {
  // Render the grain once, independently of the moving layer.
  const disc = document.createElement("canvas");
  const r = Math.min(h * .24, w * .31);
  const side = Math.ceil(r * 6 * dpr);
  disc.width = disc.height = side;
  const pen = disc.getContext("2d")!;
  pen.translate(side / 2, side / 2);
  pen.scale(dpr, dpr);
  const halo = pen.createRadialGradient(0, 0, r * .4, 0, 0, r * 3);
  halo.addColorStop(0, dark ? "#c5202590" : "#ff402c46");
  halo.addColorStop(.46, dark ? "#9b261827" : "#ff402c16");
  halo.addColorStop(1, "#a0041000");
  pen.fillStyle = halo;
  pen.fillRect(-3*r, -3*r, 6*r, 6*r);
  pen.beginPath();
  pen.arc(0, 0, r, 0, tau);
  pen.clip();
  const ink = pen.createLinearGradient(0, -r, 0, r);
  ink.addColorStop(0, "#ff4835");
  ink.addColorStop(.5, "#da1421");
  ink.addColorStop(1, dark ? "#38020f00" : "#ff503900");
  pen.fillStyle = ink;
  pen.fillRect(-r, -r, 2*r, 2*r);
  const rand = random(81);
  // Layers of soft, irregular mottling keep the disc from reading as a flat logo.
  const texture = document.createElement("canvas");
  const brush = texture.getContext("2d")!;
  for (const n of [12, 32, 70, 160, 360]) {
    texture.width = texture.height = n;
    const pixels = brush.createImageData(n, n);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const warm = rand() > .5;
      pixels.data[i] = warm ? 255 : 53;
      pixels.data[i + 1] = warm ? 99 : 10;
      pixels.data[i + 2] = warm ? 70 : 14;
      pixels.data[i + 3] = rand() * (n > 300 ? 48 : 21) * (1 - smooth((i / pixels.data.length - .44) * 2));
    }
    brush.putImageData(pixels, 0, 0);
    pen.drawImage(texture, -r, -r, 2*r, 2*r);
  }
  return disc;
}

export function paint(pen: Pen, birds: Bat[], w: number, h: number,
  time: number, dt: number, pointer: { x: number; y: number }, dark: boolean) {
  pen.clearRect(0, 0, w, h);
  const mobile = w < 1024;
  const radius = Math.min(h * .24, w * .31);
  const cx = w * .5;
  const cy = h * .31;
  for (const b of birds) {
    const u = (time - b.start) / b.duration;
    if (u <= 0 || u >= 1) continue;
    const z = b.depth;
    const lead = z === 1;
    // The two streams cross in front of the moon at different heights.
    // Follow a shared path, spreading at the edges and gathering at the disc.
    const travel = u - .036 * sin(tau * u);
    const v = 2 * travel - 1;
    // The middle flock banks back toward a single distant vanishing point.
    const retreat = !lead && z < .76 ? smooth((u - .53) / .47) : 0;
    const x = cx + b.direction * w * (.78 * v * (1 - retreat) + .32 * retreat);
    const turn = 3.65 * v + b.arc * .8;
    const wave = b.direction === 1 ? -.12 : -.47;
    const arc = wave + .57 * sin(turn + .84) - .62 * v;
    const glide = smooth(1 - Math.abs(v - .04 - .22*b.arc) / (lead ? .48 : .26));
    const beat = b.phase + tau * b.frequency * time + .32 * sin(time * 3 + b.turn);
    const approach = smooth((u - .26) / .64);
    const size = (mobile ? .76 : 1) * (19 + 112 * z ** 3);
    const width = size * (1 - .93 * retreat) * (.73 + .84 * approach) * (lead ? 1.42 + .83 * approach : 1);
    if (x < -width || x > w + width) continue;
    const pathY = cy + radius * (
      arc + b.lane * (.69 + v*v * 1.45) + .12 * sin(b.turn + v * 5)
      - (lead ? .36 : 0) + (.012 + .017*z) * sin(beat - .5) * (1 - glide)
    );
    const y = pathY + (cy - radius*.69 - pathY) * retreat;
    // Separate in two dimensions around the pointer, then ease back into
    // formation. Use the unperturbed path to avoid feedback oscillations.
    const dx = x - pointer.x;
    const dy = y - pointer.y;
    const range = Math.min(225, w * .31 + 34);
    const distance = Math.hypot(dx,dy);
    const force = smooth(1 - distance / range) * (1 - retreat);
    const sign = sin(b.phase) > 0 ? 1 : -1;
    const target = range * .8 * force * Math.tanh(dy/32 + sign*.72);
    const across = range * .32 * force * Math.tanh(dx/52 + b.arc);
    const rate = force > .05 ? 20 : 8;
    const decay = Math.exp(-rate * dt);
    const error = b.drift - target;
    const velocity = b.speed + rate * error;
    b.drift = target + (error + velocity * dt) * decay;
    b.speed = (b.speed - velocity * rate * dt) * decay;
    const errorX = b.side - across;
    const vx = b.lateral + rate * errorX;
    b.side = across + (errorX + vx * dt) * decay;
    b.lateral = (b.lateral - vx * rate * dt) * decay;
    const bank = b.direction * (.47 * sin(turn + .4) + .18 * sin(v * 6 + b.turn) + .16*b.arc + .45*retreat);
    pen.save();
    pen.globalAlpha = (.58 + .42 * z) * smooth(u * 9) * smooth((1 - u) * 9);
    pen.translate(x + b.side, y + b.drift);
    pen.rotate(bank + b.direction * Math.tanh(b.speed / 800) * .62);
    pen.scale(width / 200, width / 200);
    drawBat(pen, beat, bank, width, dark, glide);
    pen.restore();
  }
  pen.globalAlpha = 1;
}
