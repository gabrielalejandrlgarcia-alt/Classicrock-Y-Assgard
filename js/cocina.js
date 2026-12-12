    function unlockAudioContext() {
      try {
        if (!sharedAudioCtx) {
          sharedAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (sharedAudioCtx.state === 'suspended') {
          sharedAudioCtx.resume();
        }
      } catch (e) {}
    }

    document.addEventListener('click', unlockAudioContext, { once: false });

    function playAuthorizedKitchenBell() {
      if (!isAuthorizedStaffSession()) return;
      try {
        unlockAudioContext();
        const ctx = sharedAudioCtx || new (window.AudioContext || window.webkitAudioContext)();
        const now = ctx.currentTime;
        const notes = [659.25, 880.00, 1046.50, 880.00, 1046.50];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + idx * 0.16);
          gain.gain.setValueAtTime(0.38, now + idx * 0.16);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.16);
          osc.stop(now + idx * 0.16 + 0.36);
        });
        if (navigator.vibrate) {
          navigator.vibrate([250, 100, 250, 100, 400]);
        }
      } catch (e) {}
    }

    function triggerAuthorizedOrderAlert(newOrdersList) {
      if (!isAuthorizedStaffSession() || newOrdersList.length === 0) return;

      playAuthorizedKitchenBell();

      const latest = newOrdersList[0];
      const banner = document.getElementById('staffNewOrderAlertBanner');
      const titleEl = document.getElementById('staffAlertTitle');
      const detailsEl = document.getElementById('staffAlertDetails');

      if (banner && titleEl && detailsEl) {
        const itemsSummary = latest.items.map(i => `${i.qty}x ${i.name}`).join(', ');
        titleEl.textContent = `🚨 ¡NUEVO PEDIDO EN ${latest.table.toUpperCase()}! (${latest.id})`;
        detailsEl.textContent = `${itemsSummary} • Total: ${formatCOP(latest.total)} (${latest.paymentMethod})`;
        banner.classList.remove('hidden');
      }

      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          const itemsSummary = latest.items.map(i => `${i.qty}x ${i.name}`).join(', ');
          new Notification(`🔥 Nuevo Pedido • ${latest.table}`, {
            body: `${itemsSummary} — ${formatCOP(latest.total)}`,
            tag: latest.id
          });
        } catch (err) {}
      }
    }

    function dismissStaffAlertBanner() {
      const banner = document.getElementById('staffNewOrderAlertBanner');
      if (banner) banner.classList.add('hidden');
    }

    async function enableStaffNotificationsAndTestSound() {
      if (!isAuthorizedStaffSession()) return;
      unlockAudioContext();
      if ('Notification' in window && Notification.permission !== 'granted') {
        await Notification.requestPermission();
      }
      playAuthorizedKitchenBell();
    }

    function renderOrderCards(list, status) {
      if (list.length === 0) {
        return `<p class="text-xs text-zinc-600 text-center py-8">Sin comandas en esta columna</p>`;
      }
      return list.map(o => `
        <div class="bg-zinc-900 border border-zinc-700/80 rounded-xl p-3.5 space-y-2.5">
          <div class="flex items-center justify-between">
            <span class="px-2.5 py-0.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 font-display text-sm font-bold uppercase">
              📍 ${escapeHtml(o.table)}
            </span>
            <span class="text-[11px] text-zinc-400">${safeId(o.id)} • ${escapeHtml(o.createdAt)}</span>
          </div>

          <ul class="space-y-1 border-y border-zinc-800 py-2">
            ${o.items.map(i => `
              <li class="text-xs text-zinc-200">
                <span class="font-bold text-red-400">${i.qty}x</span> ${escapeHtml(i.name)}
                ${i.note ? `<span class="block text-[11px] text-amber-300 pl-4">↳ 📝 ${escapeHtml(i.note)}</span>` : ''}
              </li>
            `).join('')}
          </ul>

          ${o.generalNotes ? `
            <div class="bg-red-950/60 border border-red-500/40 rounded-lg px-2.5 py-1.5 text-xs text-red-200">
              <strong>⚠️ Nota general:</strong> ${escapeHtml(o.generalNotes)}
            </div>
          ` : ''}

          <div class="flex items-center justify-between text-xs pt-1">
            <span class="text-zinc-400">${escapeHtml(o.paymentMethod)}</span>
            <span class="font-display text-base font-bold text-white">${formatCOP(o.total)}</span>
          </div>

          <div class="pt-1">
            ${status === 'pending' ? `
              <button onclick="advanceOrderStatus('${safeId(o.id)}', 'preparing')" class="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs uppercase">
                🔥 Empezar a Preparar
              </button>
            ` : ''}
            ${status === 'preparing' ? `
              <button onclick="advanceOrderStatus('${safeId(o.id)}', 'ready')" class="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase">
                ✅ Marcar Listo y Sumar Caja
              </button>
            ` : ''}
            ${status === 'ready' ? `
              <button onclick="archiveOrder('${safeId(o.id)}')" class="w-full py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 text-[11px]">
                Archivar comanda (no libera la mesa)
              </button>
            ` : ''}
          </div>
        </div>
      `).join('');
    }

    function openQrModal() {
      document.getElementById('qrModal').classList.remove('hidden');
      generateTableQr();
    }

    function closeQrModal() {
      document.getElementById('qrModal').classList.add('hidden');
    }

    function generateTableQr() {
      const table = document.getElementById('qrTableSelect').value || 'Mesa 1';
      const branding = getVenueBrandingForTable(table);

      const brandHeaderEl = document.getElementById('qrCardBrandHeader');
      const logoImgEl = document.getElementById('qrCardLogoImg');

      if (branding.logoUrl) {
        logoImgEl.src = branding.logoUrl;
        logoImgEl.classList.remove('hidden');
        brandHeaderEl.classList.add('hidden');
      } else {
        logoImgEl.classList.add('hidden');
        brandHeaderEl.classList.remove('hidden');
        brandHeaderEl.textContent = branding.brandTitle;
        brandHeaderEl.style.color = '#b91c1c';
      }

      document.getElementById('qrCardTableName').textContent = table.toUpperCase();

      const target = new URL('index.html', window.location.href);
      target.searchParams.set('mesa', table);
      const targetUrl = target.href;

      const container = document.getElementById('qrcodeContainer');
      container.innerHTML = '';
      new QRCode(container, {
        text: targetUrl,
        width: 190,
        height: 190,
        colorDark: '#000000',
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.H
      });
    }

    function drawRoundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    function downloadQrPng() {
      const qrCanvas = document.querySelector('#qrcodeContainer canvas');
      if (!qrCanvas) return;
      const table = document.getElementById('qrTableSelect').value || 'Mesa';
      const branding = getVenueBrandingForTable(table);

      const finalizeDownload = (logoImageObj) => {
        const cardCanvas = document.createElement('canvas');
        cardCanvas.width = 480;
        cardCanvas.height = 640;
        const ctx = cardCanvas.getContext('2d');

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cardCanvas.width, cardCanvas.height);

        const borderColor = branding.brandTitle.includes('LEMON')
          ? '#84cc16'
          : branding.brandTitle.includes('ORANGE')
            ? '#f97316'
            : '#dc2626';
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 8;
        ctx.strokeRect(12, 12, cardCanvas.width - 24, cardCanvas.height - 24);

        ctx.textAlign = 'center';

        if (logoImageObj) {
          const boxW = 370;
          const boxH = 132;
          const boxX = (cardCanvas.width - boxW) / 2;
          const boxY = 22;
          ctx.fillStyle = '#000000';
          drawRoundRect(ctx, boxX, boxY, boxW, boxH, 16);
          ctx.fill();

          const scale = Math.min((boxW - 22) / logoImageObj.width, (boxH - 14) / logoImageObj.height);
          const drawW = logoImageObj.width * scale;
          const drawH = logoImageObj.height * scale;
          ctx.drawImage(
            logoImageObj,
            (cardCanvas.width - drawW) / 2,
            boxY + (boxH - drawH) / 2,
            drawW,
            drawH
          );
        } else {
          ctx.fillStyle = '#b91c1c';
          ctx.font = 'bold 24px serif';
          ctx.fillText(branding.brandTitle, cardCanvas.width / 2, 78);
        }

        ctx.fillStyle = '#18181b';
        ctx.font = 'bold 25px sans-serif';
        ctx.fillText(table.toUpperCase(), cardCanvas.width / 2, 184);

        const qrSize = 244;
        const qrX = (cardCanvas.width - qrSize) / 2;
        const qrY = 198;
        ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

        ctx.fillStyle = '#3f3f46';
        ctx.font = 'bold 17px sans-serif';
        ctx.fillText('Escanea para ver el menú y pedir', cardCanvas.width / 2, 472);

        ctx.strokeStyle = '#d4d4d8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(50, 496);
        ctx.lineTo(cardCanvas.width - 50, 496);
        ctx.stroke();

        ctx.fillStyle = '#111827';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText('HORARIO DE ATENCIÓN', cardCanvas.width / 2, 528);

        ctx.fillStyle = '#374151';
        ctx.font = '15px sans-serif';
        ctx.fillText('Jueves: 8:00 PM - 11:00 PM', cardCanvas.width / 2, 558);
        ctx.fillText('Viernes y Sábado: 8:00 PM - 12:00 AM', cardCanvas.width / 2, 584);

        const link = document.createElement('a');
        const fileBrandSlug = branding.brandTitle.replace(/\s+/g, '');
        link.download = `QR-${fileBrandSlug}-${table.replace(/\s+/g, '-')}.png`;
        link.href = cardCanvas.toDataURL('image/png');
        link.click();
      };

      if (branding.logoUrl) {
        const img = new Image();
        img.onload = () => finalizeDownload(img);
        img.onerror = () => finalizeDownload(null);
        img.src = branding.logoUrl;
      } else {
        finalizeDownload(null);
      }
    }

    function openPhotoManagerModal() {
      const list = document.getElementById('photoManagerList');
      list.innerHTML = menuItems.map(item => `
        <div class="flex items-center justify-between gap-3 bg-zinc-900 border border-zinc-800 p-3 rounded-xl">
          <div class="flex items-center gap-3">
            <img src="${safeImage(getProductImageSrc(item))}" class="w-14 h-14 rounded-lg object-cover bg-zinc-800">
            <div>
              <p class="font-bold text-sm text-white">${escapeHtml(item.name)}</p>
              <p class="text-[11px] text-zinc-400">${customPhotos[item.id] ? '☁️ Foto sincronizada en nube' : 'Archivo base: ' + escapeHtml(item.image || 'Sin foto')}</p>
            </div>
          </div>
          <label class="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-bold text-white cursor-pointer">
            Cambiar foto
            <input type="file" accept="image/*" class="hidden" onchange="uploadCustomPhoto(event, '${safeId(item.id)}')">
          </label>
        </div>
      `).join('');
      document.getElementById('photoManagerModal').classList.remove('hidden');
    }

    function compressImageToDataUrl(file, maxWidth = 800, quality = 0.72) {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = function(ev) {
          const img = new Image();
          img.onload = function() {
            const scale = Math.min(1, maxWidth / img.width);
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', quality));
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      });
    }

    async function uploadCustomPhoto(e, itemId) {
      const file = e.target.files[0];
      if (!file) return;
      const compressedDataUrl = await compressImageToDataUrl(file);
      customPhotos[itemId] = compressedDataUrl;

      await cloudPut(`classicRock/customPhotos/${itemId}`, compressedDataUrl);
      openPhotoManagerModal();
      renderMenuEditorList();
    }

    async function previewNewProductPhoto(e) {
      const file = e.target.files[0];
      if (!file) return;
      document.getElementById('newProdPhotoStatus').textContent = 'Procesando foto...';
      pendingNewProductPhotoDataUrl = await compressImageToDataUrl(file);
      document.getElementById('newProdPhotoStatus').textContent = '✅ Foto lista para subir';
      document.getElementById('newProdPhotoStatus').className = 'text-[11px] text-emerald-400 font-semibold';
    }

    async function addNewMenuProduct() {
      const name = document.getElementById('newProdName').value.trim();
      const price = Number(document.getElementById('newProdPrice').value);
      const category = document.getElementById('newProdCategory').value;
      const ingRaw = document.getElementById('newProdIngredients').value.trim();

      if (!name || !Number.isFinite(price) || price <= 0 || !ingRaw) {
        alert('Completa el nombre, el precio y los ingredientes del nuevo producto.');
        return;
      }

      const id = 'prod-' + Date.now();
      const ingredients = ingRaw.split(',').map(s => s.trim()).filter(Boolean);

      const newProduct = {
        id,
        name,
        price,
        category,
        image: '',
        ingredients
      };

      menuItems.push(newProduct);

      await cloudPut('classicRock/menuItems', menuItems);

      if (pendingNewProductPhotoDataUrl) {
        customPhotos[id] = pendingNewProductPhotoDataUrl;

        await cloudPut(`classicRock/customPhotos/${id}`, pendingNewProductPhotoDataUrl);
      }

      document.getElementById('newProdName').value = '';
      document.getElementById('newProdPrice').value = '';
      document.getElementById('newProdIngredients').value = '';
      document.getElementById('newProdPhotoInput').value = '';
      pendingNewProductPhotoDataUrl = null;
      document.getElementById('newProdPhotoStatus').textContent = 'Sin foto (usará imagen por defecto)';
      document.getElementById('newProdPhotoStatus').className = 'text-[11px] text-zinc-400';

      renderMenuEditorList();
    }

    function openMenuEditorModal() {
      renderMenuEditorList();
      document.getElementById('menuEditorModal').classList.remove('hidden');
    }

    function renderMenuEditorList() {
      const list = document.getElementById('menuEditorList');
      if (!list) return;
      list.innerHTML = menuItems.map((item, idx) => `
        <div class="bg-zinc-900 border border-zinc-800 p-4 rounded-xl space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <img src="${safeImage(getProductImageSrc(item))}" class="w-10 h-10 rounded-lg object-cover bg-zinc-800">
              <span class="font-display text-sm font-bold uppercase text-white">${escapeHtml(item.name)}</span>
            </div>
            <div class="flex items-center gap-2">
              <label class="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-[11px] text-zinc-200 cursor-pointer">
                📷 Foto
                <input type="file" accept="image/*" class="hidden" onchange="uploadCustomPhoto(event, '${safeId(item.id)}')">
              </label>
              <button type="button" onclick="deleteMenuProduct('${safeId(item.id)}')" class="px-2.5 py-1 rounded-lg bg-red-950/70 hover:bg-red-900 text-[11px] text-red-300 border border-red-800/50">
                🗑️ Eliminar
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label class="text-[11px] text-zinc-400">Nombre del plato</label>
              <input type="text" id="editName_${idx}" value="${escapeHtml(item.name)}" class="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
            </div>
            <div>
              <label class="text-[11px] text-zinc-400">Precio (COP)</label>
              <input type="number" id="editPrice_${idx}" value="${item.price}" class="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
            </div>
            <div>
              <label class="text-[11px] text-zinc-400">Categoría</label>
              <select id="editCat_${idx}" class="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
                <option value="picadas" ${item.category === 'picadas' ? 'selected' : ''}>Picadas</option>
                <option value="burgers" ${item.category === 'burgers' ? 'selected' : ''}>Burgers & Sándwich</option>
                <option value="entradas" ${item.category === 'entradas' ? 'selected' : ''}>Entradas</option>
                <option value="bebidas" ${item.category === 'bebidas' ? 'selected' : ''}>Bebidas & Otros</option>
              </select>
            </div>
          </div>
          <div>
            <label class="text-[11px] text-zinc-400">Ingredientes (separados por coma)</label>
            <input type="text" id="editIng_${idx}" value="${escapeHtml(item.ingredients.join(', '))}" class="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
          </div>
        </div>
      `).join('');
    }

    async function deleteMenuProduct(itemId) {
      const target = menuItems.find(m => m.id === itemId);
      if (!target) return;
      if (!confirm(`¿Eliminar "${target.name}" del menú para todos los clientes?`)) return;

      menuItems = menuItems.filter(m => m.id !== itemId);
      delete customPhotos[itemId];


      await cloudPut('classicRock/menuItems', menuItems);
      await cloudPut('classicRock/customPhotos', customPhotos);
      renderMenuEditorList();
    }

    async function saveMenuEdits() {
      menuItems = menuItems.map((item, idx) => ({
        ...item,
        name: document.getElementById(`editName_${idx}`).value.trim() || item.name,
        price: Math.max(1, Number(document.getElementById(`editPrice_${idx}`).value) || item.price),
        category: document.getElementById(`editCat_${idx}`).value || item.category,
        ingredients: document.getElementById(`editIng_${idx}`).value.split(',').map(s => s.trim()).filter(Boolean)
      }));

      await cloudPut('classicRock/menuItems', menuItems);
      document.getElementById('menuEditorModal').classList.add('hidden');
    }


let sharedAudioCtx=null,pendingNewProductPhotoDataUrl=null,stopStaffWatches=[],knownPendingOrderIds=new Set(),firstOrders=true,shiftStartedAt=0,staffBusy=false;
function isAuthorizedStaffSession(){return !!authenticatedUser&&!!auth?.currentUser;}
function updateKitchenAuthUI(){const ok=isAuthorizedStaffSession();$('kitchenLoginGate').classList.toggle('hidden',ok);$('kitchenDashboard').classList.toggle('hidden',!ok);if(ok)$('authenticatedStaffBadge').textContent=authenticatedUser;}
function renderStaffTables(){if(!isAuthorizedStaffSession())return;const grid=$('staffTablesGrid');grid.replaceChildren();$('tableSummary').textContent=!tablesLoaded?'Consultando mesas…':`${physicalTables.filter(t=>tableLocks[tableKey(t)]).length} ocupadas · ${physicalTables.filter(t=>!tableLocks[tableKey(t)]).length} libres`;for(const t of physicalTables){const key=tableKey(t),lock=tableLocks[key];const card=document.createElement('div');card.className='table-status-card';card.dataset.state=lock?'busy':'free';const title=document.createElement('p');title.className='font-bold text-white';title.textContent=t;const status=document.createElement('p');status.className='text-xs mt-1 '+(lock?'text-red-300':'text-emerald-300');status.textContent=!tablesLoaded?'Sin verificar':lock?'● Ocupada':'● Libre';card.append(title,status);if(lock){const button=document.createElement('button');button.className='mt-2 w-full py-2 rounded-lg bg-red-900 text-xs font-bold text-white';button.textContent='Liberar mesa';button.disabled=!connected||staffBusy||orders.some(o=>o.tableKey===key&&['pending','preparing'].includes(o.status));button.onclick=()=>releaseTable(t);card.append(button);}grid.append(card);}}
async function releaseTable(table){if(staffBusy||!isAuthorizedStaffSession())return;const key=tableKey(table),lock=tableLocks[key];if(!lock||!confirm(`¿Confirmas que los clientes ya se retiraron de ${table}?`))return;staffBusy=true;renderStaffTables();try{requireOnline();const latest=orderArray((await db.ref(V2+'/orders').once('value')).val());if(latest.some(o=>o.tableKey===key&&['pending','preparing'].includes(o.status))){alert('Hay pedidos pendientes o en preparación. No se puede liberar.');return;}const ref=db.ref(V2+'/tables/'+key);await ref.once('value');const r=await ref.transaction(current=>current&&current.ownerUid===lock.ownerUid&&current.occupiedAt===lock.occupiedAt?null:undefined);if(!r.committed)alert('La ocupación cambió. Revisa el estado de la mesa.');}catch(e){alert(errorMessage(e));}finally{staffBusy=false;renderStaffTables();}}
function renderKitchenDashboard(){if(!isAuthorizedStaffSession())return;for(const [status,id] of [['pending','Pending'],['preparing','Preparing'],['ready','Ready']]){const list=orders.filter(o=>o.status===status);$('count'+id).textContent=list.length;$('orders'+id+'List').innerHTML=renderOrderCards(list,status);}const totals={cash:0,nequi:0,card:0,count:0};for(const o of orders.filter(o=>['ready','archived'].includes(o.status)&&(o.readyAt||0)>=shiftStartedAt)){totals[o.paymentMethod==='Efectivo'?'cash':o.paymentMethod==='Nequi / Transferencia'?'nequi':'card']+=Number(o.total)||0;totals.count++;}$('cashTotalDisplay').textContent=formatCOP(totals.cash);$('nequiTotalDisplay').textContent=formatCOP(totals.nequi);$('cardTotalDisplay').textContent=formatCOP(totals.card);$('grandTotalDisplay').textContent=formatCOP(totals.cash+totals.nequi+totals.card);$('completedCountBadge').textContent=totals.count+' listos';renderStaffTables();}
async function advanceOrderStatus(id,next){try{requireOnline();if(!isAuthorizedStaffSession())return;const prev=next==='preparing'?'pending':next==='ready'?'preparing':'';if(!prev)return;const ref=db.ref(V2+'/orders/'+id);const r=await ref.transaction(o=>o&&o.status===prev?{...o,status:next,...(next==='ready'?{readyAt:Date.now()}: {})}:undefined);if(!r.committed)alert('El pedido ya cambió de estado.');}catch(e){alert(errorMessage(e));}}
async function archiveOrder(id){try{requireOnline();if(!isAuthorizedStaffSession())return;await db.ref(V2+'/orders/'+id).transaction(o=>o&&o.status==='ready'?{...o,status:'archived'}:undefined);}catch(e){alert(errorMessage(e));}}
async function resetShiftTotals(){if(!isAuthorizedStaffSession()||!confirm('¿Iniciar un nuevo turno? Los pedidos históricos se conservan.'))return;try{await cloudPut(V2+'/shiftStartedAt',firebase.database.ServerValue.TIMESTAMP);}catch(e){alert(errorMessage(e));}}
function stopStaff(){stopStaffWatches.forEach(f=>f());stopStaffWatches=[];authenticatedUser=null;orders=[];tableLocks={};tablesLoaded=false;firstOrders=true;knownPendingOrderIds.clear();dismissStaffAlertBanner();for(const id of ['qrModal','photoManagerModal','menuEditorModal'])$(id).classList.add('hidden');updateKitchenAuthUI();}
async function authorizeStaff(user){stopStaff();if(!user)return false;const role=(await db.ref(V2+'/roles/'+user.uid).once('value')).val();if(role!=='cocina'||user.isAnonymous)return false;authenticatedUser=user.email||'Personal de cocina';updateKitchenAuthUI();message('');stopStaffWatches.push(watchMenu(()=>{}),watchTables(renderStaffTables),watch(db.ref(V2+'/shiftStartedAt'),s=>{shiftStartedAt=s.val()||0;renderKitchenDashboard();}),watch(db.ref(V2+'/orders'),s=>{orders=orderArray(s.val());const pending=orders.filter(o=>o.status==='pending');const news=pending.filter(o=>!knownPendingOrderIds.has(o.id));pending.forEach(o=>knownPendingOrderIds.add(o.id));if(!firstOrders&&news.length)triggerAuthorizedOrderAlert(news);firstOrders=false;renderKitchenDashboard();}),watch(db.ref(V2+'/roles/'+user.uid),s=>{if(s.val()!=='cocina'){stopStaff();auth.signOut();message('Tu cuenta ya no tiene permiso de cocina.');}}));return true;}
async function handleKitchenLogin(e){e.preventDefault();if(!auth){message('Configura Firebase antes de iniciar sesión.');return;}const error=$('kitchenLoginError');error.classList.add('hidden');try{unlockAudioContext();const cred=await auth.signInWithEmailAndPassword($('kitchenEmailInput').value.trim(),$('kitchenPassInput').value);if(!await authorizeStaff(cred.user)){await auth.signOut();throw Error('Rol no autorizado');}$('kitchenPassInput').value='';if('Notification'in window&&Notification.permission==='default')Notification.requestPermission().catch(()=>{});}catch(err){stopStaff();try{await auth.signOut();}catch(_){}error.textContent='No fue posible ingresar. Verifica el correo, la contraseña y el rol de cocina.';error.classList.remove('hidden');}}
async function logoutKitchen(){stopStaff();try{await auth.signOut();}catch(e){message(errorMessage(e));}}
async function initStaff(){populateQr();bindEscape(['menuEditorModal','photoManagerModal','qrModal']);if(!initFirebase('cocina'))return;try{await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);watchConnection(renderStaffTables);await new Promise(resolve=>{const off=auth.onAuthStateChanged(()=>{off();resolve();});});if(auth.currentUser&&!await authorizeStaff(auth.currentUser)){await auth.signOut();message('Tu cuenta no tiene rol de cocina.');}}catch(e){stopStaff();message(errorMessage(e));}}
function populateQr(){for(const t of QR_DESTINATIONS)$('qrTableSelect').add(new Option(t,t));}
// Las operaciones del editor muestran errores en lugar de confirmar escrituras fallidas.
for(const name of ['uploadCustomPhoto','previewNewProductPhoto','addNewMenuProduct','deleteMenuProduct','saveMenuEdits']){const original=window[name];window[name]=async(...args)=>{if(!isAuthorizedStaffSession())return;try{requireOnline();await original(...args);}catch(e){alert(errorMessage(e));try{const m=await db.ref(ROOT+'/menuItems').once('value');menuItems=m.exists()?normalizeMenu(m.val()):DEFAULT_MENU;customPhotos=(await db.ref(ROOT+'/customPhotos').once('value')).val()||{};renderMenuEditorList();}catch(_){} }};}
initStaff();
