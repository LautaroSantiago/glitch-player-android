import { state, persistApiKey } from './state.js';
import { extractListId, extractVideoId, fetchVideoMeta, fetchPlaylistItems } from './youtubeApi.js';
import { pickFiles, pickFolder, buildTrackFromFile, supportsDirectoryPicker } from './localLibrary.js';
import { renderQueue, initQueueUI } from './queueUI.js';
import { initHistoryUI } from './historyUI.js';
import { initPlayer, initPlayerControls, playTrackAt } from './player.js';
import { initStorageUI } from './storage.js';
import { setStatus } from './dom.js';

const apiKeyInput = document.getElementById('apiKeyInput');
const urlInput = document.getElementById('urlInput');
const filesBtn = document.getElementById('filesBtn');
const folderBtn = document.getElementById('folderBtn');

apiKeyInput.value = state.apiKey;
if(!supportsDirectoryPicker){
  folderBtn.title = 'Tu navegador no soporta elegir carpetas con permiso recordado; igual junta todos los archivos de audio de la carpeta elegida.';
}

document.getElementById('saveKeyBtn').addEventListener('click', () => {
  state.apiKey = apiKeyInput.value.trim();
  persistApiKey();
  setStatus('API Key guardada.');
});

// ---------- YouTube ----------

document.getElementById('loadBtn').addEventListener('click', async () => {
  const url = urlInput.value.trim();
  if(!url) return;

  const listId = extractListId(url);
  if(listId){
    await loadPlaylist(listId);
  }else{
    const videoId = extractVideoId(url);
    if(!videoId){
      setStatus('Link no reconocido.');
      return;
    }
    await addSingleVideo(videoId);
  }
  urlInput.value = '';
});

async function addSingleVideo(videoId){
  setStatus('Agregando video...');
  const meta = await fetchVideoMeta(videoId, state.apiKey);
  addTracksToQueue([{
    id: videoId,
    type: 'youtube',
    title: meta.title,
    artist: meta.channel,
    thumbnail: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
  }], { replace: false });
  setStatus('Video agregado.');
}

async function loadPlaylist(listId){
  if(!state.apiKey){
    setStatus('Falta la API Key para cargar playlists.');
    return;
  }

  setStatus('Cargando playlist...');
  let items;
  try{
    items = await fetchPlaylistItems(listId, state.apiKey);
  }catch(err){
    setStatus(`Error al cargar la playlist: ${err.message}`);
    return;
  }

  if(items.length === 0){
    setStatus('La playlist no tiene videos accesibles.');
    return;
  }

  const tracks = items.map(item => ({
    id: item.videoId,
    type: 'youtube',
    title: item.title,
    artist: item.channel,
    thumbnail: item.thumbnail,
  }));

  addTracksToQueue(tracks, { replace: true });
  setStatus(`Playlist cargada: ${items.length} temas.`);
}

// ---------- archivos locales ----------

filesBtn.addEventListener('click', async () => {
  const files = await pickFiles();
  if(files.length === 0) return;
  await loadLocalFiles(files);
});

folderBtn.addEventListener('click', async () => {
  setStatus('Leyendo carpeta...');
  let files;
  try{
    files = await pickFolder();
  }catch{
    setStatus(''); // el usuario canceló el picker, no es un error
    return;
  }
  if(files.length === 0){
    setStatus('No se encontraron archivos de audio en esa carpeta.');
    return;
  }
  await loadLocalFiles(files);
});

async function loadLocalFiles(files){
  setStatus(`Leyendo metadata de ${files.length} archivo(s)...`);
  const tracks = await Promise.all(files.map(buildTrackFromFile));
  addTracksToQueue(tracks, { replace: false });
  setStatus(`${tracks.length} archivo(s) agregado(s).`);
}

// ---------- cola compartida ----------

function addTracksToQueue(tracks, { replace }){
  if(replace){
    state.queue = tracks;
    state.currentIndex = -1;
    state.shuffleActive = false;
    state.shuffleOrder = [];
    document.getElementById('shuffleBtn').classList.remove('active');
    renderQueue();
    playTrackAt(0);
  }else{
    const wasEmpty = state.queue.length === 0;
    state.queue.push(...tracks);
    renderQueue();
    if(wasEmpty) playTrackAt(0);
  }
}

// ---- wiring inicial ----
initPlayer();
initPlayerControls();
initQueueUI();
initHistoryUI();
initStorageUI();
renderQueue();
