const ROOT = 'classicRock';
const V2 = ROOT + '/v2';
let app, auth, db, connected = false, menuItems = DEFAULT_MENU, customPhotos = {}, orders = [], tableLocks = {}, tablesLoaded = false;
let authenticatedUser = null;
function message(text) { const el = $('connectionMessage'); el.textContent = text || ''; el.hidden = !text; }
function errorMessage(err) { console.error(err); return 'No se pudo completar la operación. Revisa la conexión y los permisos de Firebase.'; }
function setCloudOnline(online) { connected = online; const el=$('cloudStatusDot'); el.className='w-2.5 h-2.5 rounded-full '+(online?'bg-emerald-400':'bg-red-500'); el.title=online?'Conectado a Firebase':'Sin conexión'; }
function initFirebase(role) {
  if (typeof firebase === 'undefined' || firebaseConfig.apiKey.startsWith('REEMPLAZAR') || firebaseConfig.appId.startsWith('REEMPLAZAR')) { message('Configuración pendiente: completa js/firebase-config.js y activa Firebase Authentication. Los pedidos y las mesas requieren conexión.'); setCloudOnline(false); return false; }
  app=firebase.initializeApp(firebaseConfig, role); auth=app.auth(); db=app.database(); return true;
}
function watchConnection(callback) { db.ref('.info/connected').on('value',s=>{setCloudOnline(s.val()===true);callback();}); }
function watch(ref, callback) { ref.on('value',callback,e=>{message(errorMessage(e));}); return ()=>ref.off('value',callback); }
function watchMenu(callback) {
  const a=watch(db.ref(ROOT+'/menuItems'),s=>{menuItems=s.exists()?normalizeMenu(s.val()):DEFAULT_MENU;callback();});
  const b=watch(db.ref(ROOT+'/customPhotos'),s=>{customPhotos=s.val()||{};callback();});
  return ()=>{a();b();};
}
function watchTables(callback) { return watch(db.ref(V2+'/tables'),s=>{tableLocks=s.val()||{};tablesLoaded=true;callback();}); }
function requireOnline() { if(!connected || !auth?.currentUser) throw Error('Sin conexión o sesión'); }
async function cloudPut(path,data) { requireOnline(); if(!authenticatedUser) throw Error('No autorizado'); await db.ref(path).set(data); return true; }
function bindEscape(ids) { document.addEventListener('keydown',e=>{if(e.key==='Escape'){const id=ids.find(id=>$(id)&&!$(id).classList.contains('hidden'));if(id) $(id).classList.add('hidden');}}); }
