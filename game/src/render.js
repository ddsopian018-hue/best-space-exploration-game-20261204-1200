// Canvas rendering: nebulae, planets that read as places, stations,
// wrecks, pirates, bosses, tracer fire, salvage beams and the sector
// edge. One frame, no assets — every shape is drawn code.
import { CONFIG } from './config.js';

export function drawScene(ctx, w, h, state) {
  const { world, ship, camera, time } = state;
  ctx.fillStyle = '#04060e';
  ctx.fillRect(0, 0, w, h);
  const cx = w / 2 - camera.x;
  const cy = h / 2 - camera.y;

  for (const n of world.nebulae) {
    const g = ctx.createRadialGradient(n.x + cx, n.y + cy, 0, n.x + cx, n.y + cy, n.radius);
    g.addColorStop(0, n.color + '4d');
    g.addColorStop(1, n.color + '00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(n.x + cx, n.y + cy, n.radius, 0, 6.283); ctx.fill();
  }
  for (const s of world.stars) {
    const tw = 0.55 + 0.45 * Math.sin(time * 2 + s.tw);
    ctx.globalAlpha = tw;
    ctx.fillStyle = s.warm ? '#ffd9a0' : '#cfe4ff';
    ctx.fillRect(s.x + cx - s.size / 2, s.y + cy - s.size / 2, s.size, s.size);
  }
  ctx.globalAlpha = 1;

  // Sector boundary: a faint rectangle the ship bounces off.
  ctx.strokeStyle = 'rgba(126,224,255,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-CONFIG.worldW / 2 + cx, -CONFIG.worldH / 2 + cy, CONFIG.worldW, CONFIG.worldH);
  ctx.fillStyle = 'rgba(126,224,255,0.65)';
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillText(`— ${world.def.name} · SECTOR ${world.index + 1}/5 —`, -CONFIG.worldW / 2 + cx + 14, -CONFIG.worldH / 2 + cy - 12);

  for (const p of world.planets) drawPlanet(ctx, p, cx, cy);
  for (const st of world.stations) drawStation(ctx, st, cx, cy, time);
  drawGate(ctx, world.gate, cx, cy, time, world);
  for (const wk of world.wrecks) drawWreck(ctx, wk, cx, cy);
  for (const pod of world.pods) drawPod(ctx, pod, cx, cy, time);
  for (const a of world.asteroids) drawAsteroid(ctx, a, cx, cy);

  drawSalvageBeam(ctx, state, cx, cy);
  for (const e of state.enemies) drawEnemy(ctx, e, cx, cy, time);
  for (const b of state.bullets) drawBolt(ctx, b, cx, cy, '#ffe9a8');
  for (const b of state.ebullets) drawBolt(ctx, b, cx, cy, '#ff8a7a');
  for (const p of state.loot) drawLoot(ctx, p, cx, cy, time);
  drawShip(ctx, ship, cx, cy, time);

  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x + cx, p.y + cy, p.size, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.max);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 14px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x + cx, f.y + cy);
    ctx.textAlign = 'left';
  }
  ctx.globalAlpha = 1;

  if (state.autopilotTarget) {
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(141,255,158,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ship.x + cx, ship.y + cy);
    ctx.lineTo(state.autopilotTarget.x + cx, state.autopilotTarget.y + cy);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  drawObjectiveStrip(ctx, w, h, state);
}

function drawPlanet(ctx, p, cx, cy) {
  const x = p.x + cx;
  const y = p.y + cy;
  const g = ctx.createRadialGradient(x - p.radius * 0.35, y - p.radius * 0.35, p.radius * 0.1, x, y, p.radius);
  g.addColorStop(0, '#e8e0d0');
  g.addColorStop(0.5, p.color);
  g.addColorStop(1, '#0a0f1e');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, p.radius, 0, 6.283); ctx.fill();
  if (p.ring) {
    ctx.strokeStyle = 'rgba(232,224,208,0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(x, y, p.radius * 1.6, p.radius * 0.42, -0.4, 0, 6.283); ctx.stroke();
  }
}

function drawStation(ctx, st, cx, cy, time) {
  const x = st.x + cx;
  const y = st.y + cy;
  const pulse = 1 + 0.03 * Math.sin(time * 1.5);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.08);
  ctx.strokeStyle = '#c9d8f2';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, st.radius * pulse, 0, 6.283); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, st.radius * 0.55, 0, 6.283); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * 6.283;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * st.radius * 0.55, Math.sin(a) * st.radius * 0.55);
    ctx.lineTo(Math.cos(a) * st.radius, Math.sin(a) * st.radius);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#8dff9e';
  ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(st.name.toUpperCase(), x, y - st.radius - 12);
  ctx.fillStyle = '#9db4dd';
  ctx.font = '11px Verdana, sans-serif';
  ctx.fillText('SHOP · SHIPYARD · HIRE — dock with F', x, y + st.radius + 18);
  ctx.textAlign = 'left';
}

function drawGate(ctx, gate, cx, cy, time, world) {
  const x = gate.x + cx;
  const y = gate.y + cy;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = world.gate.open ? '#8dff9e' : '#5a6a8a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, gate.radius, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = world.gate.open ? '#8dff9e' : '#3a4a6a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, gate.radius * 0.7, time, time + 4.2); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = world.gate.open ? '#8dff9e' : '#9db4dd';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.gate.open ? 'GATE OPEN — PRESS G' : 'WARP GATE — LOCKED', x, y - gate.radius - 12);
  ctx.textAlign = 'left';
}

function drawWreck(ctx, wk, cx, cy) {
  const x = wk.x + cx;
  const y = wk.y + cy;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wk.rot);
  ctx.globalAlpha = wk.stripped ? 0.35 : 1;
  ctx.fillStyle = '#7a6a58';
  ctx.strokeStyle = '#c9a75c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, 0); ctx.lineTo(10, 12); ctx.lineTo(-22, 10); ctx.lineTo(-28, -6); ctx.lineTo(-8, -12);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff9d5c';
  ctx.beginPath(); ctx.arc(-14, 2, 3, 0, 6.283); ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.fillStyle = wk.stripped ? '#7a8a9a' : '#ffd166';
  ctx.font = '12px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(wk.stripped ? `${wk.name} — stripped` : `${wk.name} — hold E to salvage`, x, y + 44);
  ctx.textAlign = 'left';
}

function drawPod(ctx, pod, cx, cy, time) {
  if (pod.rescued) return;
  const x = pod.x + cx;
  const y = pod.y + cy + Math.sin(time * 2 + pod.drift) * 4;
  ctx.strokeStyle = '#8dff9e';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, pod.radius, 0, 6.283); ctx.stroke();
  ctx.fillStyle = '#8dff9e';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SOS', x, y + 4);
  ctx.fillStyle = '#c9d8f2';
  ctx.font = '11px Verdana, sans-serif';
  ctx.fillText('Escape pod — press E to rescue', x, y + pod.radius + 16);
  ctx.textAlign = 'left';
}

function drawAsteroid(ctx, a, cx, cy) {
  ctx.save();
  ctx.translate(a.x + cx, a.y + cy);
  ctx.rotate(a.rot);
  ctx.fillStyle = '#5a5148';
  ctx.strokeStyle = '#8a7f72';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const an = (i / 7) * 6.283;
    const rr = a.radius * (0.75 + 0.25 * Math.sin(i * 2.7));
    const px = Math.cos(an) * rr;
    const py = Math.sin(an) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawEnemy(ctx, e, cx, cy, time) {
  const x = e.x + cx;
  const y = e.y + cy;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(e.angle);
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : e.color;
  ctx.strokeStyle = '#1a0a10';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (e.boss) {
    // Bosses are big wedges with a turret spine.
    ctx.moveTo(e.radius, 0);
    ctx.lineTo(-e.radius * 0.7, e.radius * 0.75);
    ctx.lineTo(-e.radius * 0.4, 0);
    ctx.lineTo(-e.radius * 0.7, -e.radius * 0.75);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.22, 0, 6.283); ctx.fill();
  } else if (e.behavior === 'ram') {
    ctx.moveTo(e.radius, 0); ctx.lineTo(-e.radius, e.radius * 0.8); ctx.lineTo(-e.radius * 0.4, 0); ctx.lineTo(-e.radius, -e.radius * 0.8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (e.behavior === 'siege') {
    ctx.rect(-e.radius, -e.radius * 0.7, e.radius * 2, e.radius * 1.4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(0, -3, e.radius, 6);
  } else {
    ctx.moveTo(e.radius, 0); ctx.lineTo(-e.radius * 0.8, e.radius * 0.8); ctx.lineTo(-e.radius * 0.3, 0); ctx.lineTo(-e.radius * 0.8, -e.radius * 0.8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  // Health bar over anything damaged.
  if (e.hp < e.hpMax) {
    const bw = e.boss ? 120 : 40;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - bw / 2, y - e.radius - 14, bw, 6);
    ctx.fillStyle = e.boss ? '#ff5c7a' : '#ff9d5c';
    ctx.fillRect(x - bw / 2, y - e.radius - 14, bw * Math.max(0, e.hp / e.hpMax), 6);
  }
  if (e.boss) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(e.name, x, y - e.radius - 22);
    ctx.textAlign = 'left';
  }
}

function drawBolt(ctx, b, cx, cy, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(b.x + cx - b.vx * 0.02, b.y + cy - b.vy * 0.02);
  ctx.lineTo(b.x + cx, b.y + cy);
  ctx.stroke();
}

function drawLoot(ctx, p, cx, cy, time) {
  const x = p.x + cx;
  const y = p.y + cy + Math.sin(time * 3 + p.x) * 2;
  if (p.kind === 'credit') {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#7a5c00';
    ctx.font = 'bold 9px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('¢', x, y + 3);
    ctx.textAlign = 'left';
  } else {
    ctx.fillStyle = '#8dff9e';
    ctx.fillRect(x - 5, y - 5, 10, 10);
    ctx.strokeStyle = '#2a5a3a';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 5, y - 5, 10, 10);
  }
}

function drawSalvageBeam(ctx, state, cx, cy) {
  const s = state.salvage;
  if (!s || !s.target || s.progress <= 0) return;
  const x1 = state.ship.x + cx;
  const y1 = state.ship.y + cy;
  const x2 = s.target.x + cx;
  const y2 = s.target.y + cy;
  ctx.strokeStyle = 'rgba(141,255,158,0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#8dff9e';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SALVAGING ${s.target.name.toUpperCase()} ${Math.round(s.progress * 100)}%`, x2, y2 - 40);
  ctx.textAlign = 'left';
}

function drawShip(ctx, ship, cx, cy, time) {
  for (const p of ship.trail) {
    ctx.globalAlpha = Math.max(0, p.life / 0.4) * 0.8;
    ctx.fillStyle = '#ff9d5c';
    ctx.beginPath(); ctx.arc(p.x + cx, p.y + cy, 3 + p.life * 6, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(ship.x + cx, ship.y + cy);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.sin(time * 40) * 5;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.moveTo(-12, 5); ctx.lineTo(-12 - flick, 0); ctx.lineTo(-12, -5); ctx.closePath(); ctx.fill();
  }
  if (ship.invuln > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#e8f4ff';
  ctx.strokeStyle = ship.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  const shape = ship.shape;
  ctx.moveTo(shape[0][0], shape[0][1]);
  for (let i = 1; i < shape.length; i++) ctx.lineTo(shape[i][0], shape[i][1]);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(4, 0, 3, 0, 6.283); ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  // Shield ring.
  if (ship.shield > 0) {
    ctx.strokeStyle = `rgba(126,224,255,${0.25 + 0.45 * (ship.shield / ship.shieldMax)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ship.x + cx, ship.y + cy, 26, 0, 6.283); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(232,244,255,0.9)';
  ctx.font = '11px Verdana, sans-serif';
  ctx.fillText(ship.name, ship.x + cx - 20, ship.y + cy + 34);
}

function drawObjectiveStrip(ctx, w, h, state) {
  const world = state.world;
  const goal = world.def.boss && !world.bossDefeated
    ? (world.piratesLeft > 0 ? `Clear ${world.piratesLeft} pirates — then ${world.def.boss.toUpperCase()} wakes` : `${world.def.boss.toUpperCase()} is here — kill it`)
    : (world.gate.open ? 'Gate open — press G to warp on' : `Clear ${world.piratesLeft} pirates to open the gate`);
  ctx.fillStyle = 'rgba(6,10,22,0.82)';
  ctx.fillRect(w / 2 - 330, h - 34, 660, 24);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`OBJECTIVE: ${goal}`, w / 2, h - 18);
  ctx.textAlign = 'left';
}
