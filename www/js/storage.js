// Un tema de YouTube se re-carga solo con su videoId. Un archivo local NO:
// el navegador no puede guardar un File dentro de un .json ni volver a
// abrirlo solo en la próxima sesión por más que sepamos su nombre. Por eso
// al exportar guardamos su metadata (para que la lista se vea completa al
// reabrirla) pero al importar esos temas quedan marcados como "reference
// only" y hay que volver a seleccionarlos a mano — se avisa en el status.
import { state } from './state.js';
import { renderQueue } from './queueUI.js';
import { setStatus } from './dom.js';

const nameInput = document.getElementById('listName');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const fileInput = document.getElementById('importFile');
const shuffleBtn = document.getElementById('shuffleBtn');

function exportList(){
  const name = nameInput.value.trim() || 'mi_lista';
  const tracks = state.queue.map(({ _file, _objectUrl, ...serializable }) => serializable);
  const payload = { name, tracks, savedAt: new Date().toISOString() };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${name}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function importList(file){
  const reader = new FileReader();
  reader.onload = (event) => {
    try{
      const data = JSON.parse(event.target.result);
      const tracks = data.tracks || [];
      const localCount = tracks.filter(t => t.type === 'local').length;

      state.queue = tracks;
      state.currentIndex = -1;
      state.shuffleActive = false;
      state.shuffleOrder = [];
      shuffleBtn.classList.remove('active');

      nameInput.value = data.name || '';
      renderQueue();

      const warning = localCount
        ? ` (${localCount} tema${localCount > 1 ? 's' : ''} local${localCount > 1 ? 'es' : ''} necesita${localCount > 1 ? 'n' : ''} volver a seleccionarse con "+ Archivos" antes de poder reproducirse)`
        : '';
      setStatus(`Lista "${data.name || ''}" importada: ${tracks.length} temas.${warning}`);
    }catch{
      setStatus('Archivo inválido: no es un JSON exportado por esta app.');
    }
  };
  reader.readAsText(file);
}

export function initStorageUI(){
  exportBtn.addEventListener('click', exportList);
  importBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if(file) importList(file);
    fileInput.value = '';
  });
}
