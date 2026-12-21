const $ = id => document.getElementById(id);
const form = $('download-form');
const activePhases = new Set(['starting', 'downloading', 'processing']);
let active = false;
let submitting = false;
let source = {url: '', state: 'empty', media: null, detail: ''};
let lookupTimer;
let lookupController;
let rangeError = '';
const descriptions = {1: 'Best compatibility with most players and editors.', 2: 'Efficient video compression, widely supported in browsers.', 3: 'Modern, efficient compression. Requires a compatible player.'};

function refreshForm() {
  const video = form.elements.format.value === 'mp4';
  const clip = form.elements.range.value === 'clip';
  const busy = active || submitting;
  const awaitingSource = source.state === 'checking';
  $('codec-field').hidden = !video;
  $('codec').disabled = !video || busy;
  $('clip-fields').hidden = !clip;
  $('start').disabled = !clip || busy;
  $('end').disabled = !clip || busy;
  $('start-slider').disabled = !clip || busy || !mediaDuration();
  $('end-slider').disabled = !clip || busy || !mediaDuration();
  $('retry-link').disabled = busy;
  $('codec-hint').textContent = descriptions[$('codec').value];
  text('button-label', busy ? 'Download in progress' : awaitingSource ? 'Checking link…' : `Download ${video ? 'video' : 'audio'}`);
  $('download-button').disabled = busy || awaitingSource || ['empty', 'invalid'].includes(source.state) || (clip && Boolean(rangeError));
  form.querySelectorAll('input[name="format"], input[name="range"], #url').forEach(el => el.disabled = busy);
}

function isYouTubeLink(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
      && ['', '80', '443'].includes(url.port)
      && (host === 'youtu.be' || host === 'youtube.com' || host.endsWith('.youtube.com'));
  } catch {
    return false;
  }
}

function mediaDuration() {
  const value = source.media?.duration;
  return Number.isFinite(value) && value > 0 ? Math.round(value * 1000) / 1000 : null;
}

function timestamp(value) {
  const milliseconds = Math.round(value * 1000);
  const hours = Math.floor(milliseconds / 3600000);
  const minutes = Math.floor(milliseconds / 60000) % 60;
  const seconds = Math.floor(milliseconds / 1000) % 60;
  const fraction = String(milliseconds % 1000).padStart(3, '0').replace(/0+$/, '');
  return `${hours ? `${hours}:` : ''}${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}${fraction ? `.${fraction}` : ''}`;
}

function parseTimestamp(value) {
  value = value.trim();
  if (!value) return null;
  if (!/^(?:\d+:){0,2}\d+(?:\.\d+)?$/.test(value)) return NaN;
  const parts = value.split(':').map(Number);
  if (parts.slice(1).some(part => part >= 60)) return NaN;
  const seconds = parts.reduce((total, part) => total * 60 + part, 0);
  return Number.isFinite(seconds) ? seconds : NaN;
}

function updateClip() {
  const total = mediaDuration();
  const start = parseTimestamp($('start').value) ?? 0;
  const end = parseTimestamp($('end').value) ?? total;
  let invalidStart = Number.isNaN(start);
  let invalidEnd = Number.isNaN(end);
  rangeError = '';
  if (invalidStart || invalidEnd) {
    rangeError = 'Enter seconds, MM:SS, or HH:MM:SS.';
  } else if (total && start >= total) {
    invalidStart = true;
    rangeError = 'Start time must be before the end of the video.';
  } else if (total && end > total) {
    invalidEnd = true;
    rangeError = `End time cannot be later than ${timestamp(total)}.`;
  } else if (end !== null && end <= start) {
    invalidStart = invalidEnd = true;
    rangeError = 'End time must be after start time.';
  }
  $('start').setAttribute('aria-invalid', String(invalidStart));
  $('end').setAttribute('aria-invalid', String(invalidEnd));
  $('range-error').hidden = !rangeError;
  text('range-error', rangeError);
  $('clip-timeline').hidden = !total;

  if (total) {
    $('end').placeholder = timestamp(total);
    text('range-hint', 'Drag either handle or enter exact timestamps.');
    text('timeline-duration', timestamp(total));
    if (!rangeError) {
      $('start-slider').value = start;
      $('end-slider').value = end;
      $('start-slider').setAttribute('aria-valuetext', timestamp(start));
      $('end-slider').setAttribute('aria-valuetext', timestamp(end));
      $('timeline-selection').style.left = `${100 * start / total}%`;
      $('timeline-selection').style.right = `${100 * (total - end) / total}%`;
    }
    text('clip-length', rangeError ? '—' : timestamp(end - start));
  } else {
    $('end').placeholder = 'End of video';
    const manualHint = 'Enter seconds, MM:SS, or HH:MM:SS. Blank means the beginning or end.';
    const context = source.media?.kind === 'playlist' ? 'Times apply to each video in the playlist. '
      : source.state === 'checking' ? 'Waiting for the video length. '
      : source.state === 'verified' || source.state === 'unverified' ? 'Video length is unavailable. ' : '';
    text('range-hint', context + manualHint);
  }
  refreshForm();
}

function setSliderEdge(edge, position, snap = true) {
  const total = mediaDuration();
  if (!total || active || submitting) return;
  let start = Number($('start-slider').value);
  let end = Number($('end-slider').value);
  const precision = !snap ? 1000 : total < 1 ? 100 : 1;
  const value = position >= total ? total : Math.round(position * precision) / precision;
  const gap = Math.min(.001, total / 2);
  if (edge === 'start') start = Math.max(0, Math.min(value, end - Math.min(gap, end)));
  else end = Math.min(total, Math.max(value, start + Math.min(gap, total - start)));
  $('start').value = timestamp(start);
  $('end').value = timestamp(end);
  updateClip();
}

function renderSource() {
  const {state, media, detail} = source;
  $('url').dataset.state = state;
  $('url').setAttribute('aria-invalid', String(state === 'invalid'));
  $('source-feedback').dataset.state = state;
  const messages = {
    empty: 'Paste a video or playlist link.',
    checking: 'Checking YouTube link…',
    invalid: 'Enter a valid YouTube video or playlist link.',
    unverified: 'Couldn’t verify the link. Retry or attempt a download.',
    verified: media?.kind === 'playlist' ? 'Playlist verified' : 'Video verified',
  };
  text('url-status', messages[state]);
  $('source-detail').hidden = !detail;
  text('source-detail', detail);
  $('retry-link').hidden = state !== 'unverified';
  $('source-media').hidden = !media;
  text('source-title', media?.title || '');
  $('source-title').title = media?.title || '';
  const total = mediaDuration();
  $('source-length').hidden = !total;
  text('source-length', total ? timestamp(total) : '');
  if (total) {
    for (const id of ['start-slider', 'end-slider']) $(id).max = total;
    if (!$('start').value) $('start').value = '00:00';
    if (!$('end').value) $('end').value = timestamp(total);
  }
  updateClip();
}

async function inspectSource(url) {
  if (url !== source.url) return;
  if (!isYouTubeLink(url)) {
    source = {...source, state: 'invalid'};
    renderSource();
    return;
  }
  const controller = new AbortController();
  lookupController = controller;
  const timeout = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch('/api/inspect', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({url}), signal: controller.signal,
    });
    const data = await response.json();
    if (lookupController !== controller || source.url !== url) return;
    if (!response.ok) {
      source = {...source, state: response.status === 400 ? 'invalid' : 'unverified', detail: data.error || 'YouTube metadata could not be retrieved.'};
    } else {
      source = {...source, state: 'verified', media: data, detail: ''};
      const total = mediaDuration();
      if (total) {
        $('start-slider').max = total;
        $('end-slider').max = total;
        $('start-slider').value = 0;
        $('end-slider').value = total;
        $('timeline-selection').style.left = '0%';
        $('timeline-selection').style.right = '0%';
      }
    }
    renderSource();
  } catch (error) {
    if (lookupController !== controller || source.url !== url) return;
    source = {...source, state: 'unverified', detail: error.name === 'AbortError' ? 'The lookup timed out.' : 'The metadata request failed. Check the local connection.'};
    renderSource();
  } finally {
    clearTimeout(timeout);
    if (lookupController === controller) lookupController = null;
  }
}

function scheduleInspection(retry = false) {
  const url = $('url').value.trim();
  if (!retry && url === source.url) return;
  clearTimeout(lookupTimer);
  lookupController?.abort();
  lookupController = null;
  if (!retry) {
    $('start').value = '';
    $('end').value = '';
    $('form-error').hidden = true;
  }
  source = {url, state: url ? 'checking' : 'empty', media: null, detail: ''};
  renderSource();
  if (url) lookupTimer = setTimeout(() => inspectSource(url), retry ? 0 : 400);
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
$('url').addEventListener('input', () => scheduleInspection());
$('retry-link').addEventListener('click', () => scheduleInspection(true));
for (const id of ['start', 'end']) {
  $(id).addEventListener('input', updateClip);
  const slider = $(`${id}-slider`);
  slider.addEventListener('input', () => setSliderEdge(id, Number(slider.value)));
  slider.addEventListener('keydown', event => {
    const directions = {ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1};
    if (!(event.key in directions)) return;
    event.preventDefault();
    const step = mediaDuration() < 1 ? .01 : event.shiftKey ? 10 : 1;
    setSliderEdge(id, Number(slider.value) + directions[event.key] * step, false);
  });
}
$('timeline-slider').addEventListener('click', event => {
  if (event.target instanceof HTMLInputElement || active || submitting || !mediaDuration()) return;
  const rect = $('timeline-slider').getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left - 13) / (rect.width - 26)));
  const position = ratio * mediaDuration();
  const start = Math.abs(position - Number($('start-slider').value));
  const end = Math.abs(position - Number($('end-slider').value));
  const edge = start <= end ? 'start' : 'end';
  setSliderEdge(edge, position);
  $(`${edge}-slider`).focus({preventScroll: true});
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  if ($('download-button').disabled) return;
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
renderSource();
if ($('url').value.trim()) scheduleInspection();
poll();
