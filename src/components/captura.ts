/** Guarda o convite de instalação do navegador, que pode chegar antes de o app carregar. */
export const CAPTURA = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__instalar=e;dispatchEvent(new Event("instalar"))});addEventListener("appinstalled",function(){window.__instalar=null;window.__instalado=true;dispatchEvent(new Event("instalar"))});`;
