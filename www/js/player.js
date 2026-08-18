// Dos backends de reproducción detrás de una sola interfaz. La cola no
// necesita saber cuál está sonando: playTrackAt() elige el backend según
// track.type y a partir de ahí todo (next/prev/loop/shuffle) es agnóstico.
import { state, playbackOrder } from './state.js';
import { renderQueue, onQueueTrackSelected } from './queueUI.js';
import { logPlay } from './historyUI.js';

let ytPlayer = null;
let ytReady = false;
const audioEl = new Audio();

const els = {
  cover: document.getElementById('coverImg'),
  title: document.getElementById('trackTitle'),
  channel: document.getElementById('trackChannel'),
  playBtn: document.getElementById('playBtn'),
  loopBtn: document.getElementById('loopBtn'),
  loop1Btn: document.getElementById('loop1Btn'),
  shuffleBtn: document.getElementById('shuffleBtn'),
};

export function initPlayer(){
  window.onYouTubeIframeAPIReady = () => {
    ytPlayer = new YT.Player('ytplayer', {
      height: '200',
      width: '200',
      playerVars: { autoplay: 0, controls: 0 },
      events: {
        onReady: () => { ytReady = true; },
        onStateChange: handleYouTubeStateChange,
      },
    });
  };

  audioEl.addEventListener('play', () => onPlaybackStarted());
  audioEl.addEventListener('pause', () => { els.playBtn.textContent = '▶'; });
  audioEl.addEventListener('ended', () => handleTrackEnded());
}

function activeBackendIsYouTube(){
  const track = state.queue[state.currentIndex];
  return track && track.type === 'youtube';
}

function handleYouTubeStateChange(event){
  if(event.data === YT.PlayerState.PLAYING) onPlaybackStarted();
  if(event.data === YT.PlayerState.PAUSED) els.playBtn.textContent = '▶';
  if(event.data === YT.PlayerState.ENDED) handleTrackEnded();
}

function onPlaybackStarted(){
  els.playBtn.textContent = '⏸';
  if(!state.loggedCurrentPlay){
    const getDuration = () => activeBackendIsYouTube() ? ytPlayer.getDuration() : audioEl.duration;
    logPlay(getDuration);
    state.loggedCurrentPlay = true;
  }
}

function handleTrackEnded(){
  if(state.loopSingle){
    playTrackAt(state.currentIndex);
  }else{
    nextTrack();
  }
}

export function playTrackAt(idx){
  if(idx < 0 || idx >= state.queue.length) return;

  // pausar el backend que haya quedado sonando del tema anterior, sea cual sea
  audioEl.pause();
  if(ytReady) ytPlayer.stopVideo();

  state.currentIndex = idx;
  state.loggedCurrentPlay = false;
  const track = state.queue[idx];

  if(track.type === 'youtube'){
    if(!ytReady) return;
    ytPlayer.loadVideoById(track.id);
  }else{
    audioEl.src = track._objectUrl;
    audioEl.play();
  }

  els.cover.src = track.thumbnail || placeholderCover();
  els.cover.hidden = false;
  els.title.textContent = track.title;
  els.channel.textContent = track.artist;

  renderQueue();
}

function placeholderCover(){
  // silueta simple en la paleta del proyecto para temas locales sin carátula
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect width="100" height="100" fill="#161619"/>
    <circle cx="50" cy="40" r="18" fill="none" stroke="#39ff14" stroke-width="3"/>
    <path d="M20 85 Q50 55 80 85" fill="none" stroke="#9966CC" stroke-width="3"/>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

export function nextTrack(){
  if(state.queue.length === 0) return;
  const order = playbackOrder();
  const pos = order.indexOf(state.currentIndex) + 1;

  if(pos >= order.length){
    if(state.loopAll) return playTrackAt(order[0]);
    return;
  }
  playTrackAt(order[pos]);
}

export function prevTrack(){
  if(state.queue.length === 0) return;
  const order = playbackOrder();
  const pos = order.indexOf(state.currentIndex) - 1;

  if(pos < 0){
    if(state.loopAll) return playTrackAt(order[order.length - 1]);
    return;
  }
  playTrackAt(order[pos]);
}

function togglePlayPause(){
  if(state.currentIndex === -1) return;
  if(activeBackendIsYouTube()){
    if(!ytReady) return;
    const ytState = ytPlayer.getPlayerState();
    if(ytState === YT.PlayerState.PLAYING) ytPlayer.pauseVideo();
    else ytPlayer.playVideo();
  }else{
    if(audioEl.paused) audioEl.play();
    else audioEl.pause();
  }
}

function buildShuffleOrder(){
  const order = state.queue.map((_, i) => i);
  for(let i = order.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const currentPos = order.indexOf(state.currentIndex);
  if(currentPos > -1){
    order.splice(currentPos, 1);
    order.unshift(state.currentIndex);
  }
  return order;
}

export function initPlayerControls(){
  document.getElementById('playBtn').addEventListener('click', togglePlayPause);
  document.getElementById('nextBtn').addEventListener('click', nextTrack);
  document.getElementById('prevBtn').addEventListener('click', prevTrack);

  els.loopBtn.addEventListener('click', () => {
    state.loopAll = !state.loopAll;
    els.loopBtn.classList.toggle('active', state.loopAll);
  });

  els.loop1Btn.addEventListener('click', () => {
    state.loopSingle = !state.loopSingle;
    els.loop1Btn.classList.toggle('active', state.loopSingle);
  });

  els.shuffleBtn.addEventListener('click', () => {
    state.shuffleActive = !state.shuffleActive;
    els.shuffleBtn.classList.toggle('active', state.shuffleActive);
    state.shuffleOrder = state.shuffleActive ? buildShuffleOrder() : [];
  });

  onQueueTrackSelected(playTrackAt);
}
