// Canvas rendering: nebulae, stars, planets that read as places, the ship,
// thrust flame, scan ring and discovery bursts. One frame, no assets.
import { CONFIG } from './config.js';

export function drawScene(ctx, w, h, world, ship, scanner, camera, time, particles, autopilotTarget) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, w, h);
  const cx = w / 2 - camera.x;
  const cy = h / 2 - camera.y;
  for (const n of world.nebulae) {
    const g = ctx.createRadialGradient(n.x + cx, n.y + cy, 0, n.x + cx, n.y + cy, n.radius);
    g.addColorStop(0, n.color + '55');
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
  // Sector boundary: a faint ring the ship bounces off.
  ctx.strokeStyle = 'rgba(126,224,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, CONFIG.worldRadius, 0, 6.283); ctx.stroke();
  ctx.fillStyle = 'rgba(126,224,255,0.7)';
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillText('— THE VEIL · sector edge —', cx - 90, cy - CONFIG.worldRadius - 12);

  for (const site of world.sites) drawSite(ctx, site, cx, cy, time);
  for (const a of world.asteroids) {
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
      const px = Math.cos(an) * rr, py = Math.sin(an) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  drawShip(ctx, ship, cx, cy, time);
  if (scanner.active && scanner.target) {
    const t = scanner.target;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(t.x + cx, t.y + cy, t.radius + 14, -1.57, -1.57 + scanner.progress * 6.283); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 14px Verdana, sans-serif';
    ctx.fillText(`SCANNING ${t.name.toUpperCase()} ${Math.round(scanner.progress * 100)}%`, t.x + cx - 90, t.y + cy - t.radius - 24);
  }
  if (autopilotTarget) {
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(141,255,158,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(ship.x + cx, ship.y + cy); ctx.lineTo(autopilotTarget.x + cx, autopilotTarget.y + cy); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x + cx, p.y + cy, p.size, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Compass strip: where the uncharted sites lie.
  ctx.fillStyle = 'rgba(6,10,22,0.8)';
  ctx.fillRect(w / 2 - 260, h - 34, 520, 24);
  ctx.fillStyle = '#9db4dd';
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillText('UNCHARTED:', w / 2 - 250, h - 18);
  let x = w / 2 - 160;
  for (const s of world.sites) {
    if (s.charted) continue;
    const d = Math.round(Math.hypot(s.x - ship.x, s.y - ship.y));
    ctx.fillStyle = s.color;
    ctx.fillText(`${s.name} ${d}m`, x, h - 18);
    x += ctx.measureText(`${s.name} ${d}m`).width + 16;
    if (x > w / 2 + 240) break;
  }
}

function drawSite(ctx, site, cx, cy, time) {
  const x = site.x + cx, y = site.y + cy;
  const pulse = 1 + 0.04 * Math.sin(time * 2 + site.angle * 3);
  const r = site.radius * pulse;
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, lighten(site.color));
  g.addColorStop(0.6, site.color);
  g.addColorStop(1, '#0a0f1e');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
  // Atmosphere ring for the big worlds.
  if (site.kind !== 'station' && site.kind !== 'wreck') {
    ctx.strokeStyle = site.color + '88';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r + 5, 0, 6.283); ctx.stroke();
  }
  if (site.kind === 'station' || site.kind === 'wreck') {
    ctx.strokeStyle = '#e8f4ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - r * 0.7, y - 6, r * 1.4, 12);
  }
  if (site.kind === 'gate') {
    ctx.strokeStyle = '#ff5c8a';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r * 0.6, time, time + 4.5); ctx.stroke();
  }
  ctx.fillStyle = site.charted ? '#8dff9e' : '#ffffff';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(site.charted ? `✓ ${site.name}` : site.name, x, y - r - 12);
  ctx.textAlign = 'left';
  if (!site.charted) {
    ctx.fillStyle = '#ffd166';
    ctx.font = '11px Verdana, sans-serif';
    ctx.fillText('— uncharted —', x - 34, y + r + 18);
  }
}

function drawShip(ctx, ship, cx, cy, time) {
  for (const p of ship.trail) {
    ctx.globalAlpha = Math.max(0, p.life / 0.45) * 0.8;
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
  ctx.fillStyle = '#e8f4ff';
  ctx.strokeStyle = '#7ee0ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 0); ctx.lineTo(-10, 9); ctx.lineTo(-5, 0); ctx.lineTo(-10, -9);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(4, 0, 3, 0, 6.283); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(126,224,255,0.9)';
  ctx.font = '11px Verdana, sans-serif';
  ctx.fillText('SS LUMEN', ship.x + cx - 26, ship.y + cy + 30);
}

function lighten(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 90);
  const g = Math.min(255, ((n >> 8) & 255) + 90);
  const b = Math.min(255, (n & 255) + 90);
  return `rgb(${r},${g},${b})`;
}
