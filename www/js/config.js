// Claves de localStorage y endpoints. Centralizados acá para no tener
// strings mágicos repetidos por todo el código.

export const STORAGE_KEYS = {
  API_KEY: 'yt_glitch_apikey',
  HISTORY: 'yt_glitch_history',
};

export const YT_API_BASE = 'https://www.googleapis.com/youtube/v3';

// maxResults tope permitido por la API para playlistItems.list
export const PLAYLIST_PAGE_SIZE = 50;
