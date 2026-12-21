const $ = id => document.getElementById(id);
const form = $('download-form');
const activePhases = new Set(['starting', 'downloading', 'processing']);
let active = false;
let submitting = false;
const descriptions = {1: 'Best compatibility with most players and editors.', 2: 'Efficient video compression, widely supported in browsers.', 3: 'Modern, efficient compression. Requires a compatible player.'};

function refreshForm() {
  const video = form.elements.format.value === 'mp4';
  const clip = form.elements.range.value === 'clip';
  $('codec-field').hidden = !video;
  $('codec').disabled = !video || active || submitting;
  $('clip-fields').hidden = !clip;
  $('start').disabled = !clip || active || submitting;
  $('end').disabled = !clip || active || submitting;
  $('codec-hint').textContent = descriptions[$('codec').value];
  $('button-label').textContent = active || submitting ? 'Download in progress' : `Download ${video ? 'video' : 'audio'}`;
  $('download-button').disabled = active || submitting;
  form.querySelectorAll('input[name="format"], input[name="range"], #url').forEach(el => el.disabled = active || submitting);
}

function bytes(value) {
  if (value == null) return '—';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = value > 0 ? Math.min(units.length - 1, Math.floor(Math.log(value) / Math.log(1024))) : 0;
  return `${(value / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`;
}
function duration(value) {
  if (value == null) return '—';
  const minutes = Math.floor(value / 60);
  return `${minutes ? minutes + 'm ' : ''}${Math.floor(value % 60)}s`;
}
function text(id, value) { if ($(id).textContent !== value) $(id).textContent = value; }
function render(data) {
  active = activePhases.has(data.phase);
  refreshForm();
  $('status').className = `status ${active ? 'active' : data.phase}`;
  text('status-label', {idle: 'Ready', starting: 'Connecting', downloading: 'Downloading', processing: 'Processing', complete: 'Complete', error: 'Failed'}[data.phase]);
  text('transfer-title', data.title || (data.phase === 'idle' ? 'No active download' : data.phase === 'error' ? 'Download failed' : 'YouTube download'));
  text('transfer-message', data.phase === 'idle' ? 'Your download progress will appear here.' : data.message);
  $('item').hidden = !data.item;
  text('item', data.item || '');
  const percent = data.progress == null ? null : Math.round(data.progress);
  $('progress-track').classList.toggle('indeterminate', active && percent === null);
  $('progress-fill').style.width = percent === null ? '' : `${percent}%`;
  if (percent === null) $('progress-track').removeAttribute('aria-valuenow');
  else $('progress-track').setAttribute('aria-valuenow', percent);
  text('progress-label', percent === null ? '—' : `${percent}%`);
  text('transferred', data.downloaded == null ? '—' : bytes(data.downloaded));
  text('speed', data.speed == null ? '—' : `${bytes(data.speed)}/s`);
  text('eta', duration(data.eta));
  text('log-count', String(data.logs.length));
  const logText = data.logs.length ? data.logs.join('\n') : 'No activity yet.';
  if ($('logs').textContent !== logText) {
    const atEnd = $('logs').scrollHeight - $('logs').scrollTop - $('logs').clientHeight < 25;
    $('logs').textContent = logText;
    if (atEnd) $('logs').scrollTop = $('logs').scrollHeight;
  }
  if (data.phase === 'error') document.querySelector('.logs').open = true;
  text('folder-path', data.folder);
  const history = JSON.stringify(data.history);
  if ($('history-list').dataset.history !== history) {
    $('history-list').dataset.history = history;
    if (data.history.length) {
      $('history-list').replaceChildren(...data.history.map(entry => {
        const row = document.createElement('div'); row.className = 'history-row';
        const info = document.createElement('div');
        const title = document.createElement('strong'); title.textContent = entry.title; title.title = entry.title;
        const label = document.createElement('small'); label.textContent = entry.label;
        const result = document.createElement('span'); result.className = `result ${entry.phase}`; result.textContent = entry.phase === 'complete' ? 'Saved' : 'Failed';
        info.append(title, label); row.append(info, result); return row;
      }));
    }
  }
}
async function poll() {
  try {
    const response = await fetch('/api/status', {cache: 'no-store'});
    if (!response.ok) throw new Error('Connection failed');
    render(await response.json());
    $('connection').classList.remove('offline');
    $('connection').lastChild.textContent = ' Local connection';
  } catch {
    $('connection').classList.add('offline');
    $('connection').lastChild.textContent = ' Disconnected';
  }
  setTimeout(poll, active ? 700 : 1800);
}
form.addEventListener('change', refreshForm);
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (active || submitting) return;
  const data = Object.fromEntries(new FormData(form));
  if (data.range !== 'clip') { data.start = ''; data.end = ''; }
  if (data.format === 'mp3') data.codec = '1';
  delete data.range;
  submitting = true;
  $('form-error').hidden = true;
  refreshForm();
  try {
    const response = await fetch('/api/download', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data)});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    active = true;
    const state = await fetch('/api/status').then(res => res.json());
    render(state);
  } catch (error) {
    $('form-error').hidden = false;
    $('form-error').textContent = error.message || 'Could not start the download. Check the local connection.';
  } finally {
    submitting = false;
    refreshForm();
  }
});
refreshForm();
poll();
