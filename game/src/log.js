// The expedition log: everything found, in order, newest first.
export function createLog(maxLines = 7) {
  return { lines: [], maxLines };
}

export function addLog(log, text, kind = '') {
  log.lines.unshift({ text, kind });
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
