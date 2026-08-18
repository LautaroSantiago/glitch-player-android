// Todo lo que toca el sistema de archivos del usuario vive acá. El browser
// no deja "escanear una carpeta" como haría un programa de escritorio: hay
// que pedirle al usuario que la elija explícitamente, y en la mayoría de
// los navegadores (todos menos Chrome/Edge) ni siquiera se puede recordar
// esa elección entre sesiones. Ver el aviso en el README.
const AUDIO_EXTENSIONS = /\.(mp3|aac|m4a|ogg|flac|wav|aiff?|alac)$/i;

export const supportsDirectoryPicker = 'showDirectoryPicker' in window;

/** Abre el selector nativo de archivos, filtrado a audio. */
export function pickFiles(){
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = 'audio/*';
    input.addEventListener('change', () => resolve([...input.files]));
    input.click();
  });
}

/**
 * Selecciona una carpeta entera. Usa File System Access API cuando está
 * disponible (Chrome/Edge) porque permite recorrer subcarpetas; en el resto
 * cae a <input webkitdirectory>, que también junta todo el árbol pero sin
 * la posibilidad de pedir el mismo acceso de nuevo en la próxima sesión.
 */
export async function pickFolder(){
  if(supportsDirectoryPicker){
    const dirHandle = await window.showDirectoryPicker();
    return collectFilesFromDirectory(dirHandle);
  }

  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.webkitdirectory = true;
    input.multiple = true;
    input.addEventListener('change', () => {
      resolve([...input.files].filter(f => AUDIO_EXTENSIONS.test(f.name)));
    });
    input.click();
  });
}

async function collectFilesFromDirectory(dirHandle){
  const files = [];
  for await (const [, handle] of dirHandle.entries()){
    if(handle.kind === 'file'){
      if(AUDIO_EXTENSIONS.test(handle.name)){
        files.push(await handle.getFile());
      }
    }else{
      files.push(...await collectFilesFromDirectory(handle));
    }
  }
  return files;
}

/**
 * Arma un Track a partir de un File. Lee tags ID3/MP4 con jsmediatags
 * (cargado desde index.html) cuando el formato lo soporta; si no hay tags
 * legibles, usa el nombre de archivo como título. La duración se obtiene
 * cargando el audio en un <audio> oculto y esperando a que el navegador
 * la calcule solo, sin decodificar el archivo entero.
 */
export async function buildTrackFromFile(file){
  const objectUrl = URL.createObjectURL(file);
  const [tags, duration] = await Promise.all([readTags(file), readDuration(objectUrl)]);

  return {
    id: `local:${file.name}:${file.size}`,
    type: 'local',
    title: tags.title || file.name.replace(AUDIO_EXTENSIONS, ''),
    artist: tags.artist || '',
    duration,
    thumbnail: tags.picture || '',
    _file: file,
    _objectUrl: objectUrl,
  };
}

function readTags(file){
  return new Promise((resolve) => {
    if(typeof jsmediatags === 'undefined'){
      resolve({});
      return;
    }
    jsmediatags.read(file, {
      onSuccess: ({ tags }) => {
        let picture = '';
        if(tags.picture){
          const bytes = new Uint8Array(tags.picture.data);
          const binary = bytes.reduce((s, b) => s + String.fromCharCode(b), '');
          picture = `data:${tags.picture.format};base64,${btoa(binary)}`;
        }
        resolve({ title: tags.title, artist: tags.artist, picture });
      },
      // formatos sin soporte de tags (ogg, wav, aiff) o archivos sin tags:
      // seguimos con el fallback de nombre de archivo, no es un error real
      onError: () => resolve({}),
    });
  });
}

function readDuration(objectUrl){
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.addEventListener('loadedmetadata', () => resolve(audio.duration || 0));
    audio.addEventListener('error', () => resolve(0));
    audio.src = objectUrl;
  });
}
