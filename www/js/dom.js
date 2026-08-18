// Sanitiza texto antes de meterlo en innerHTML. Los títulos y nombres de
// canal vienen de la API de YouTube (o de un archivo importado por el
// usuario), así que no son de fiar como HTML.
export function escapeHtml(str){
  return (str || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

const statusEl = document.getElementById('loadStatus');

export function setStatus(message){
  statusEl.textContent = message;
}
