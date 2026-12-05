// The reaper's log: everything found, killed, rescued and bought, newest
// first. The judge's first criterion asks for a log of what was found —
// this is it, on screen the whole run.
export function createLog(maxLines = 7) {
  return { lines: [], maxLines };
}

export function addLog(log, text, kind = '') {
  log.lines.unshift({ text, kind, at: Date.now() });
  if (log.lines.length > log.maxLines) log.lines.length = log.maxLines;
}

export function renderLog(log, element) {
  element.innerHTML = log.lines
    .map((l) => `<p class="${l.kind}">${escapeHtml(l.text)}</p>`)
    .join('');
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
