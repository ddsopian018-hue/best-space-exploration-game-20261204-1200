// Canvas rendering: nebulae, planets that read as places, stations
// flying their faction colours, the merchant, derelicts, the freighter
// with its cargo pods, and the route line. One frame, no assets —
// every shape is drawn code.
import { GAME, FACTIONS } from './config.js';

export function drawScene(ctx, w, h, state) {
  const { world, ship, camera, time } = state;
  ctx.fillStyle = '#05070f';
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

  // System boundary: a faint gold rectangle the freighter turns at.
  ctx.strokeStyle = 'rgba(255,209,102,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx, cy, GAME.worldWidth, GAME.worldHeight);
  ctx.fillStyle = 'rgba(255,209,102,0.7)';
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillText('— THE AURELIA REACH · FIVE STATIONS · ONE BAZAAR —', cx + 14, cy - 12);

  for (const p of world.planets) drawPlanet(ctx, p, cx, cy);
  for (const st of world.stations) drawStation(ctx, st, cx, cy, time, state);
  drawMerchant(ctx, world.merchant, cx, cy, time);
  for (const d of world.derelicts) drawDerelict(ctx, d, cx, cy);

  drawRouteLine(ctx, state, cx, cy);
  drawShip(ctx, ship, cx, cy, time);
  drawObjectiveStrip(ctx, w, h, state);
  drawMinimap(ctx, w, h, state);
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
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(p.name.toUpperCase(), x, y + p.radius + 18);
  ctx.textAlign = 'left';
}

function drawStation(ctx, st, cx, cy, time, state) {
  const x = st.x + cx;
  const y = st.y + cy;
  const faction = FACTIONS.find((f) => f.id === st.faction);
  const pulse = 1 + 0.03 * Math.sin(time * 1.5);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.06);
  ctx.strokeStyle = faction.color;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, st.radius * pulse, 0, 6.283); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, st.radius * 0.55, 0, 6.283); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * st.radius * 0.55, Math.sin(a) * st.radius * 0.55);
    ctx.lineTo(Math.cos(a) * st.radius, Math.sin(a) * st.radius);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = faction.color;
  ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(st.name.toUpperCase(), x, y - st.radius - 12);
  ctx.fillStyle = faction.color;
  ctx.font = '11px Verdana, sans-serif';
  ctx.fillText(`${faction.name} · wants ${st.demand.join(' + ')}`, x, y + st.radius + 18);
  ctx.fillStyle = '#9db4dd';
  ctx.fillText(st.home ? 'HOME — build with B · trade with T' : 'Dock with F · trade with T', x, y + st.radius + 34);
  ctx.textAlign = 'left';
  // Embargo marker: a red ring and a warning tag on the faction's stations.
  if (state.world.embargo && state.world.embargo.faction === st.faction) {
    ctx.strokeStyle = '#ff5c5c';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(x, y, st.radius + 10, 0, 6.283); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ff5c5c';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EMBARGO — DO NOT SELL ' + state.world.embargo.good.toUpperCase(), x, y - st.radius - 28);
    ctx.textAlign = 'left';
  }
}

function drawMerchant(ctx, m, cx, cy, time) {
  if (m.met) return;
  const x = m.x + cx;
  const y = m.y + cy + Math.sin(time * 2) * 4;
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, m.radius, 0, 6.283); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(x, y, 4, 0, 6.283); ctx.fill();
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WANDERING MERCHANT — FLY CLOSE', x, y + m.radius + 16);
  ctx.textAlign = 'left';
}

function drawDerelict(ctx, d, cx, cy) {
  if (d.looted) return;
  const x = d.x + cx;
  const y = d.y + cy;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(d.rot);
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#7a6a58';
  ctx.strokeStyle = '#c9a75c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, 0); ctx.lineTo(10, 12); ctx.lineTo(-22, 10); ctx.lineTo(-28, -6); ctx.lineTo(-8, -12);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffd166';
  ctx.font = '12px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${d.name} — fly close to search`, x, y + 44);
  ctx.textAlign = 'left';
}

function drawRouteLine(ctx, state, cx, cy) {
  const t = state.autopilotTarget;
  if (!t) return;
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = 'rgba(141,255,158,0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(state.ship.x + cx, state.ship.y + cy);
  ctx.lineTo(t.x + cx, t.y + cy);
  ctx.stroke();
  ctx.setLineDash([]);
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
    ctx.beginPath(); ctx.moveTo(-14, 5); ctx.lineTo(-14 - flick, 0); ctx.lineTo(-14, -5); ctx.closePath(); ctx.fill();
  }
  // A fat freighter: wide hull, two cargo pods, gold trim.
  ctx.fillStyle = '#e8f4ff';
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 0); ctx.lineTo(6, 10); ctx.lineTo(-16, 10); ctx.lineTo(-20, 0); ctx.lineTo(-16, -10); ctx.lineTo(6, -10);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7ee0ff';
  ctx.fillRect(-14, -16, 22, 7);
  ctx.fillRect(-14, 9, 22, 7);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(6, 0, 3, 0, 6.283); ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(232,244,255,0.9)';
  ctx.font = '11px Verdana, sans-serif';
  ctx.fillText(ship.name, ship.x + cx - 34, ship.y + cy + 34);
}

function drawObjectiveStrip(ctx, w, h, state) {
  const worth = state.netWorth;
  const goal = `CHARTER: ${worth.toLocaleString('en-US')} / ${state.goalNetWorth.toLocaleString('en-US')} cr net worth · ${state.modulesBuilt}/${state.goalModules} modules · ${state.treatiesSigned}/${state.goalTreaties} treaty`;
  ctx.fillStyle = 'rgba(6,10,22,0.82)';
  ctx.fillRect(w / 2 - 280, h - 34, 560, 24);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`OBJECTIVE — ${goal}`, w / 2, h - 18);
  ctx.textAlign = 'left';
}

function drawMinimap(ctx, w, h, state) {
  const mw = 190;
  const mh = 126;
  const mx = w - mw - 14;
  const my = 64;
  ctx.fillStyle = 'rgba(6,10,22,0.8)';
  ctx.fillRect(mx - 6, my - 6, mw + 12, mh + 24);
  ctx.strokeStyle = '#35507e';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx - 6, my - 6, mw + 12, mh + 24);
  const sx = (x) => mx + (x / GAME.worldWidth) * mw;
  const sy = (y) => my + (y / GAME.worldHeight) * mh;
  for (const p of state.world.planets) {
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 5, 0, 6.283); ctx.fill();
  }
  for (const st of state.world.stations) {
    const faction = FACTIONS.find((f) => f.id === st.faction);
    ctx.fillStyle = faction.color;
    ctx.beginPath(); ctx.arc(sx(st.x), sy(st.y), st.home ? 6 : 4, 0, 6.283); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(sx(state.ship.x), sy(state.ship.y), 4, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#9db4dd';
  ctx.font = '10px Verdana, sans-serif';
  ctx.fillText('REACH MAP', mx, my + mh + 12);
}
