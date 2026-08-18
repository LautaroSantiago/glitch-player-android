// Todo lo que pega contra la YouTube Data API v3 vive acá. El resto de la
// app no debería armar URLs de la API a mano.
import { YT_API_BASE, PLAYLIST_PAGE_SIZE } from './config.js';

/**
 * Saca el listId de una URL de playlist (?list=...).
 * Devuelve null si la URL no trae ese parámetro.
 */
export function extractListId(url){
  try{
    return new URL(url).searchParams.get('list');
  }catch{
    return null;
  }
}

/**
 * Saca el videoId tanto de links largos (watch?v=) como de youtu.be/.
 */
export function extractVideoId(url){
  try{
    const u = new URL(url);
    if(u.hostname.includes('youtu.be')) return u.pathname.slice(1);
    return u.searchParams.get('v');
  }catch{
    return null;
  }
}

/**
 * Trae título y canal de un video suelto. Si falla o no hay API key,
 * devuelve un fallback razonable en vez de cortar la carga.
 */
export async function fetchVideoMeta(videoId, apiKey){
  if(!apiKey) return { title: videoId, channel: '' };
  try{
    const res = await fetch(`${YT_API_BASE}/videos?part=snippet&id=${videoId}&key=${apiKey}`);
    const data = await res.json();
    const item = data.items && data.items[0];
    if(!item) return { title: videoId, channel: '' };
    return { title: item.snippet.title, channel: item.snippet.channelTitle };
  }catch{
    return { title: videoId, channel: '' };
  }
}

/**
 * Trae TODOS los items de una playlist, paginando con nextPageToken.
 * Filtra videos privados/eliminados (aparecen en la respuesta pero sin
 * datos útiles) y videos sin resourceId.videoId (huecos raros de la API).
 *
 * Funciona igual para playlists públicas y no listadas: la API no
 * distingue el nivel de privacidad, solo requiere el id de la playlist,
 * que viaja en la URL que el usuario pega.
 *
 * Lanza un Error con el mensaje de la API si la respuesta viene con error
 * (key inválida, quota agotada, playlist inexistente, etc).
 */
export async function fetchPlaylistItems(listId, apiKey){
  const items = [];
  let pageToken = '';

  do{
    const params = new URLSearchParams({
      part: 'snippet',
      maxResults: String(PLAYLIST_PAGE_SIZE),
      playlistId: listId,
      key: apiKey,
    });
    if(pageToken) params.set('pageToken', pageToken);

    const res = await fetch(`${YT_API_BASE}/playlistItems?${params}`);
    const data = await res.json();

    if(data.error){
      throw new Error(data.error.message || 'Error desconocido de la API');
    }

    for(const it of data.items || []){
      const sn = it.snippet;
      const videoId = sn?.resourceId?.videoId;
      if(!videoId) continue;
      if(sn.title === 'Private video' || sn.title === 'Deleted video') continue;

      const thumb = sn.thumbnails?.medium || sn.thumbnails?.default;
      items.push({
        videoId,
        title: sn.title,
        channel: sn.videoOwnerChannelTitle || sn.channelTitle || '',
        thumbnail: thumb ? thumb.url : `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
      });
    }

    pageToken = data.nextPageToken || '';
  } while(pageToken);

  return items;
}
