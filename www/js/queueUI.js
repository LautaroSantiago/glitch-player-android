import { state } from './state.js';
import { escapeHtml } from './dom.js';

const listEl = document.getElementById('queue');
const countEl = document.getElementById('queueCount');

let onTrackSelected = () => {};
export function onQueueTrackSelected(cb){
  onTrackSelected = cb;
}

export function renderQueue(){
  countEl.textContent = `${state.queue.length} temas en cola`;

  listEl.innerHTML = state.queue.map((track, idx) => `
    <li class="${idx === state.currentIndex ? 'playing' : ''}" data-idx="${idx}">
      <span class="src-tag" title="${track.type === 'youtube' ? 'YouTube' : 'Archivo local'}">
        ${track.type === 'youtube' ? '▶' : '♪'}
      </span>
      <img src="${track.thumbnail || ''}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
      <div class="info">
        <div class="t">${escapeHtml(track.title)}</div>
        <div class="c">${escapeHtml(track.artist)}</div>
      </div>
      <div class="qbtns">
        <button data-act="up" data-idx="${idx}" title="Subir">▲</button>
        <button data-act="down" data-idx="${idx}" title="Bajar">▼</button>
      </div>
      <button class="rm" data-act="rm" data-idx="${idx}" title="Quitar">✕</button>
    </li>
  `).join('');
}

export function moveTrack(idx, direction){
  const target = idx + direction;
  if(target < 0 || target >= state.queue.length) return;

  [state.queue[idx], state.queue[target]] = [state.queue[target], state.queue[idx]];

  if(state.currentIndex === idx) state.currentIndex = target;
  else if(state.currentIndex === target) state.currentIndex = idx;

  renderQueue();
}

export function removeTrack(idx){
  // si se borra un archivo local vigente, liberamos su Object URL para no
  // dejar memoria pisada durante toda la sesión
  const track = state.queue[idx];
  if(track?._objectUrl) URL.revokeObjectURL(track._objectUrl);

  state.queue.splice(idx, 1);

  if(idx < state.currentIndex) state.currentIndex--;
  else if(idx === state.currentIndex) state.currentIndex = -1;

  renderQueue();
}

export function initQueueUI(){
  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if(!btn) return;
    const idx = Number(btn.dataset.idx);

    switch(btn.dataset.act){
      case 'up': moveTrack(idx, -1); break;
      case 'down': moveTrack(idx, 1); break;
      case 'rm': removeTrack(idx); break;
    }
  });

  listEl.addEventListener('dblclick', (e) => {
    const li = e.target.closest('li[data-idx]');
    if(li) onTrackSelected(Number(li.dataset.idx));
  });
}
