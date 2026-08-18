// Mismo esquema que la versión solo-YouTube, con dos agregados: el track
// ahora tiene un "type" ('local' | 'youtube') y los locales cargan una
// referencia directa al File del navegador en _file — ese campo nunca se
// persiste ni se exporta, porque un File no sobrevive a un reload de página.
import { STORAGE_KEYS } from './config.js';

export const state = {
  apiKey: localStorage.getItem(STORAGE_KEYS.API_KEY) || '',

  // track = { id, type, title, artist, duration, thumbnail, _file? }
  queue: [],
  currentIndex: -1,

  loopAll: false,
  loopSingle: false,

  shuffleActive: false,
  shuffleOrder: [],

  history: JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY) || '[]'),

  loggedCurrentPlay: false,
};

export function currentTrack(){
  return state.queue[state.currentIndex] || null;
}

export function playbackOrder(){
  return state.shuffleActive
    ? state.shuffleOrder
    : state.queue.map((_, i) => i);
}

export function persistHistory(){
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(state.history));
}

export function persistApiKey(){
  localStorage.setItem(STORAGE_KEYS.API_KEY, state.apiKey);
}
