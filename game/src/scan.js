// Scanning: hold near a site and the scan answers — what it is, what it pays,
// and what it unlocks. A scan costs fuel and time, so every route is a decision.
import { CONFIG } from './config.js';

export function createScanner() {
  return { active: false, target: null, progress: 0 };
}

// Returns an event object when a scan completes, else null.
export function updateScanner(scanner, target, scanning, dt, onTick) {
  if (!target || target.charted) { scanner.active = false; scanner.target = null; scanner.progress = 0; return null; }
  if (!scanning) { scanner.active = false; scanner.progress = Math.max(0, scanner.progress - dt * 0.5); return null; }
  scanner.active = true;
  scanner.target = target;
  scanner.progress += dt / CONFIG.scanSeconds;
  if (onTick) onTick(scanner.progress);
  if (scanner.progress >= 1) {
    scanner.progress = 0;
    scanner.active = false;
    target.charted = true;
    return { type: 'charted', site: target };
  }
  return null;
}
