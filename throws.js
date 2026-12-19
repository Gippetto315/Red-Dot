// All phones use the host's trajectory and clock. The release adjustment is local
// to this viewer and fades to zero by impact, keeping the landing point identical.
const throwColors = ['#ff793c', '#e8f2ff', '#53eaff'];

function releaseOffset(round, flight) {
  if (!round.cam || flight.by === round.id || performance.now() - round.tracked > 260) return null;
  const pose = round.poses.find(points => identify(points)?.id === flight.by);
  if (!pose || Math.min(pose[11].v, pose[12].v) < .62) return null;
  const wrist = [pose[16], pose[15]].find(point =>
    point?.v > .65 && point.x >= 0 && point.x < w && point.y >= 0 && point.y < h
  );
  const hand = wrist || {
    x: (pose[11].x + pose[12].x) / 2,
    y: (pose[11].y + pose[12].y) / 2
  };
  const source = pointAt(flight, flight.t);
  const depth = dist(round.me, source);
  const yaw = viewYaw(), pitch = viewPitch();
  const side = (hand.x - w / 2) / focal;
  const up = (h / 2 - hand.y) / focal;
  const forward = Math.cos(pitch) - up * Math.sin(pitch);
  const scale = depth / Math.max(.01, Math.hypot(side, forward));
  const x = round.me.x + scale * (forward * Math.sin(yaw) + side * Math.cos(yaw));
  const z = round.me.z + scale * (forward * Math.cos(yaw) - side * Math.sin(yaw));
  const y = 1.45 + scale * (Math.sin(pitch) + up * Math.cos(pitch));
  return {x: x - source.x, y: y - source.y, z: z - source.z};
}

function visiblePoint(flight, time, offset) {
  const point = pointAt(flight, time);
  if (offset) {
    const remaining = clamp((flight.land - time) / flight.time, 0, 1);
    point.x += offset.x * remaining;
    point.y += offset.y * remaining;
    point.z += offset.z * remaining;
  }
  return point;
}

function traceFlight(flight, time, offset, color) {
  const start = Math.max(flight.t, time - 150);
  let previous;
  for (let i = 0; i <= 8; i++) {
    const point = project(visiblePoint(flight, start + (time - start) * i / 8, offset));
    if (point && previous) {
      ctx.globalAlpha = .085 * i;
      line(previous.x, previous.y, point.x, point.y, color, 1 + i * .65);
    }
    previous = point;
  }
  ctx.globalAlpha = 1;
}

function drawLanding(point, color, pulse) {
  const center = project(point);
  if (!center || center.k > 2600) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = .88;
  const size = clamp(center.k * (.18 + .08 * pulse), 9, 82);
  ctx.beginPath();
  ctx.ellipse(center.x, center.y, size, size * .38, 0, 0, tau);
  ctx.stroke();
  dot(center.x, center.y, 3, color);
  ctx.restore();
}

function drawDirection(round, point, screen, color) {
  const inside = screen && screen.x >= 0 && screen.x <= w && screen.y >= 0 && screen.y <= h;
  if (inside) return;
  const angle = ang(round.me, point) - viewYaw();
  let dx = screen ? screen.x - w / 2 : Math.sin(angle);
  let dy = screen ? screen.y - h / 2 : -Math.cos(angle);
  if (dist(round.me, point) < .2) { dx = 0; dy = 1; }
  const radius = Math.min(w * .42 / (Math.abs(dx) || .001), h * .27 / (Math.abs(dy) || .001));
  ctx.save();
  ctx.translate(w / 2 + radius * dx, h / 2 + radius * dy);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.fillStyle = color;
  ctx.strokeStyle = '#17191d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, -10);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, 10);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

function incomingSound() {
  if (D.muted || !audioCtx) return;
  const audio = audioCtx, time = audio.currentTime;
  const gain = audio.createGain(), oscillator = audio.createOscillator();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(780, time);
  oscillator.frequency.exponentialRampToValueAtTime(380, time + .24);
  gain.gain.setValueAtTime(.001, time);
  gain.gain.linearRampToValueAtTime(.09, time + .035);
  gain.gain.exponentialRampToValueAtTime(.001, time + .26);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(time);
  oscillator.stop(time + .27);
}

function drawFlights(round, time) {
  const models = [];
  const launches = round.launches;
  const active = new Set();
  let incoming = null, count = 0;
  for (const flight of round.s.throws) {
    const key = flight.by + '/' + flight.t;
    active.add(key);
    if (!launches.has(key)) launches.set(key, {offset: null, announced: false});
    const local = launches.get(key);
    if (time < flight.t) {
      local.offset = releaseOffset(round, flight) || local.offset;
      continue;
    }
    if (!local.started) {
      local.offset = releaseOffset(round, flight) || local.offset;
      local.started = true;
    }
    const color = throwColors[flight.kind];
    const target = pointAt(flight, flight.land);
    const remaining = flight.land - time;
    if (remaining < 0) continue;
    const point = visiblePoint(flight, time, local.offset);
    const screen = project(point);
    const danger = flight.by !== round.id && dist(target, round.me) <= impactRadius[flight.kind];
    if (danger) {
      count++;
      if (!local.announced) {
        local.announced = true;
        incomingSound();
      }
      if (!incoming || remaining < incoming.remaining) incoming = {flight, remaining, color, point, screen};
    }
    const pulse = .5 + .5 * Math.cos(remaining * .018);
    drawLanding(target, color, pulse);
    traceFlight(flight, time, local.offset, color);
    if (!screen) continue;
    const radius = clamp(screen.k * .096, 8, Math.min(w, h) * .17);
    if (screen.x < -radius || screen.y < -radius || screen.x > w + radius || screen.y > h + radius) continue;
    const spin = (time - flight.t) * .007 + flight.by;
    models.push({key, kind: flight.kind, x: screen.x, y: screen.y, radius, spin});
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = .6 + .4 * pulse;
    ctx.beginPath();
    ctx.arc(screen.x, screen.y, radius * 1.33 + 3, 0, tau);
    ctx.stroke();
    ctx.restore();
    if (!viewmodel) {
      // A visible fallback while the 3D foreground loads or if WebGL is unavailable.
      ctx.save();
      ctx.translate(screen.x, screen.y);
      ctx.rotate(spin);
      dot(0, 0, radius, '#20272a');
      line(-radius, 0, radius, 0, color, radius * .5);
      ctx.fillStyle = '#d3d7d9';
      ctx.fillRect(-radius * .44, -radius * 1.28, radius * .92, radius * .4);
      ctx.restore();
    }
  }
  for (const key of launches.keys()) if (!active.has(key)) launches.delete(key);
  viewmodel?.showThrows(models);
  if (!incoming) return;
  const {flight, remaining, color, point, screen} = incoming;
  drawDirection(round, point, screen, color);
  const sender = round.s.players[flight.by].name.slice(0, 14);
  const more = count > 1 ? '  +' + (count - 1) : '';
  const message = throwable[flight.kind].toUpperCase() + '  ·  ' + sender + '  ·  ' + (remaining / 1000).toFixed(1) + 's' + more;
  const y = Math.max(83, h * .28);
  ctx.save();
  ctx.fillStyle = '#090e14e6';
  ctx.fillRect(w / 2 - 129, y - 21, 258, 34);
  ctx.fillStyle = color;
  ctx.fillRect(w / 2 - 129, y + 11, 258 * remaining / flight.time, 2);
  textAt(message, w / 2, y + 3, color, 17);
  ctx.restore();
}

function drawImpact(round, effect, time) {
  const u = clamp((time - effect.t) / (effect.until - effect.t), 0, 1);
  const smoke = effect.kind === 1;
  // Project the cloud or burst at its own location, even inside the effect radius.
  // Damage, pulse and smoke exposure are separate from visibility of the source.
  const point = project(effect, smoke ? .96 : .16);
  if (smoke && dist(effect, round.me) < impactRadius[1]) {
    ctx.save();
    ctx.globalAlpha = .52 * Math.min(1, u * 16, (1 - u) * 6);
    ctx.fillStyle = '#919fae';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  if (!point) return;
  const {x, y} = point;
  const size = Math.min(point.k * impactRadius[effect.kind], Math.hypot(w, h) * 1.45);
  if (x < -size * 1.5 || x > w + size * 1.5 || y < -size * 1.5 || y > h + size * 1.5) return;
  ctx.save();
  if (smoke) {
    ctx.globalAlpha = Math.min(1, u * 16, (1 - u) * 6);
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4 + u;
      const cx = x + Math.sin(angle) * size * .45;
      const cy = y + Math.cos(angle) * size * .35 - u * size * .23;
      const r = size * (.42 + Math.min(.4, 2 * u));
      const cloud = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      cloud.addColorStop(0, '#a1afbcec');
      cloud.addColorStop(1, '#56606c00');
      dot(cx, cy, r, cloud);
    }
  } else {
    const r = size * (.08 + Math.sqrt(u));
    const pulse = effect.kind === 2;
    ctx.globalAlpha = 1 - u;
    const burst = ctx.createRadialGradient(x, y, 0, x, y, r);
    burst.addColorStop(0, pulse ? '#a9fcffcc' : '#ffdf8be6');
    burst.addColorStop(.62, pulse ? '#3acffe55' : '#ff6b255e');
    burst.addColorStop(1, '#12141900');
    dot(x, y, r, burst);
    if (pulse) {
      ctx.strokeStyle = '#79f9ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, tau);
      ctx.stroke();
    } else {
      for (let i = 0; i < 24; i++) {
        const angle = 2.4 * i;
        const span = r * (.22 + (i * 13 % 23) / 30);
        const dx = Math.cos(angle) * span, dy = Math.sin(angle) * span + u * u * size * .27;
        line(x + dx * .86, y + dy * .86, x + dx, y + dy, '#ffb34d', 2);
      }
    }
  }
  ctx.restore();
}


// One-phone rehearsal uses exactly the receiver's projection and effect renderer.
function replayIncoming(kind) {
  const round = game;
  if (!round || round.s.mode !== 'preview') return;
  const source = round.s.players[1];
  const release = Math.max(round.s.start, now() + 380);
  const yaw = ang(source, round.me);
  const range = dist(source, round.me) - .8;
  round.s.throws = [projectile(source, yaw, range, kind, release)];
  round.s.puffs.length = 0;
  round.kind = kind;
  round.launches.clear();
  round.seenPuff = 0;
  for (const [index, button] of Array.from($('hud').children).entries()) {
    button.setAttribute('aria-pressed', String(index === kind));
  }
}

