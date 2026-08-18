import { state, currentTrack, persistHistory } from './state.js';
import { escapeHtml } from './dom.js';

const els = {
  toggle: document.getElementById('history-toggle'),
  panel: document.getElementById('history-panel'),
  list: document.getElementById('history-list'),
  plays: document.getElementById('statPlays'),
  minutes: document.getElementById('statMinutes'),
  topTrack: document.getElementById('statTopTrack'),
  topArtist: document.getElementById('statTopArtist'),
  avg: document.getElementById('statAvg'),
  copyBtn: document.getElementById('copyLinksBtn'),
};

export function logPlay(getDurationSeconds){
  const track = currentTrack();
  if(!track) return;

  const seconds = getDurationSeconds ? getDurationSeconds() : 0;
  state.history.push({
    trackId: track.id,
    title: track.title,
    artist: track.artist,
    type: track.type,
    timestamp: new Date().toISOString(),
    minutes: seconds ? seconds / 60 : 0,
  });
  persistHistory();
  renderHistory();
}

function mostFrequent(key){
  const counts = {};
  for(const h of state.history){
    if(!h[key]) continue;
    counts[h[key]] = (counts[h[key]] || 0) + 1;
  }
  let top = '-', max = 0;
  for(const [k, v] of Object.entries(counts)){
    if(v > max){ max = v; top = k; }
  }
  return top;
}

export function renderHistory(){
  const plays = state.history.length;
  const totalMinutes = state.history.reduce((sum, h) => sum + (h.minutes || 0), 0);

  els.plays.textContent = plays;
  els.minutes.textContent = totalMinutes.toFixed(1);
  els.topTrack.textContent = plays ? mostFrequent('title') : '-';
  els.topArtist.textContent = plays ? mostFrequent('artist') : '-';
  els.avg.textContent = plays ? (totalMinutes / plays).toFixed(1) : '0';

  els.list.innerHTML = state.history
    .slice()
    .reverse()
    .slice(0, 100)
    .map(h => {
      const date = new Date(h.timestamp).toLocaleString();
      const tag = h.type === 'youtube' ? '▶' : '♪';
      return `<li>
        <div class="ht">${tag} ${escapeHtml(h.title)}</div>
        <div class="hd">${escapeHtml(h.artist || '')} — ${date}</div>
      </li>`;
    })
    .join('');
}

export function initHistoryUI(){
  els.toggle.addEventListener('click', () => {
    els.panel.classList.toggle('open');
  });

  els.copyBtn.addEventListener('click', async () => {
    // solo tiene sentido copiar links de lo que efectivamente tiene un link:
    // los temas locales no tienen URL para compartir
    const uniqueLinks = [...new Set(
      state.history
        .filter(h => h.type === 'youtube')
        .map(h => `https://www.youtube.com/watch?v=${h.trackId}`)
    )];
    await navigator.clipboard.writeText(uniqueLinks.join('\n'));
  });

  renderHistory();
}
