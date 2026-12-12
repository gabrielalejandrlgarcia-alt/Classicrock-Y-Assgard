    function applyDynamicBranding(tableName) {
      const b = getVenueBrandingForTable(tableName);
      document.documentElement.style.setProperty('--venue-accent', b.accentHex);
      document.getElementById('footerBrand').textContent = b.brandTitle;
      document.title = `${b.brandTitle} | Menú Digital`;
      const titleEl = document.getElementById('headerBrandTitle');
      const subEl = document.getElementById('headerBrandSubtitle');
      const badgeEl = document.getElementById('headerBrandBadge');
      const emojiEl = document.getElementById('brandIconEmoji');
      const iconBox = document.getElementById('brandIconBox');
      const headerLogoImg = document.getElementById('headerBrandLogoImg');
      const heroLogoImg = document.getElementById('heroVenueLogoImg');
      const heroHeading = document.getElementById('menuHeroHeading');

      if (b.logoUrl) {
        if (headerLogoImg) {
          headerLogoImg.src = b.logoUrl;
          headerLogoImg.classList.remove('hidden');
        }
        if (heroLogoImg) {
          heroLogoImg.src = b.logoUrl;
          heroLogoImg.classList.remove('hidden');
        }
        if (iconBox) iconBox.classList.add('hidden');
        if (titleEl) titleEl.classList.add('hidden');
      } else {
        if (headerLogoImg) headerLogoImg.classList.add('hidden');
        if (heroLogoImg) heroLogoImg.classList.add('hidden');
        if (iconBox) {
          iconBox.classList.remove('hidden');
          iconBox.className = `w-11 h-11 rounded-xl bg-gradient-to-br ${b.iconGradient} flex items-center justify-center border border-white/20 shadow-lg shrink-0`;
        }
        if (titleEl) {
          titleEl.classList.remove('hidden');
          titleEl.textContent = b.brandTitle;
        }
      }

      if (subEl) subEl.textContent = b.subtitle;
      if (badgeEl) badgeEl.textContent = b.badge;
      if (emojiEl) emojiEl.textContent = b.emoji;
      if (heroHeading) {
        heroHeading.innerHTML = `Nuestra Carta <span style="color:${b.accentHex}">${b.heroHighlight}</span>`;
      }
    }

    function setCategory(cat) {
      selectedCategory = cat;
      document.querySelectorAll('.cat-btn').forEach(btn => {
        if (btn.dataset.cat === cat) {
          btn.className = 'cat-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white';
        } else {
          btn.className = 'cat-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-800 text-zinc-300 hover:bg-zinc-700';
        }
      });
      renderProducts();
    }

    function normalizeSearch(text) {
      return String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    }

    function clearMenuFilters(resetCategory = true) {
      document.getElementById('searchInput').value = '';
      if (resetCategory) setCategory('all'); else renderProducts();
    }

    function renderProducts() {
      const grid = document.getElementById('productsGrid');
      const query = normalizeSearch(document.getElementById('searchInput').value);

      const filtered = menuItems.filter(item => {
        const matchesCat = selectedCategory === 'all' || item.category === selectedCategory;
        const matchesQuery = !query ||
          normalizeSearch(item.name).includes(query) ||
          item.ingredients.some(ing => normalizeSearch(ing).includes(query));
        return matchesCat && matchesQuery;
      });

      const activeCategory = document.querySelector('.cat-btn[data-cat="' + selectedCategory + '"]');
      document.querySelectorAll('.cat-btn').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.cat === selectedCategory)));
      document.getElementById('menuCategoryTitle').textContent = selectedCategory === 'all' ? 'Todos los platos' : (activeCategory?.textContent || '').trim();
      document.getElementById('menuResultsCount').textContent = `${filtered.length} ${filtered.length === 1 ? 'producto' : 'productos'}`;
      document.getElementById('clearMenuSearch').hidden = !document.getElementById('searchInput').value;
      if (!filtered.length) {
        grid.innerHTML = `<div class="menu-empty"><p class="font-display text-xl text-white">No encontramos productos</p><p class="text-sm text-zinc-400 mt-2">Prueba otra búsqueda o consulta todas las categorías.</p><button type="button" class="mt-4 px-5 py-2.5 bg-red-600 rounded-xl text-sm font-bold" onclick="clearMenuFilters()">Ver toda la carta</button></div>`;
        return;
      }
      grid.innerHTML = filtered.map(item => {
        const imgSrc = getProductImageSrc(item);
        const fallback = getFallbackSvg(item.name);
        return `
          <article class="bg-card sketch-border rounded-2xl overflow-hidden flex flex-col justify-between transition duration-200">
            <div>
              <div class="product-photo relative h-56 bg-zinc-900 overflow-hidden cursor-pointer group" onclick="openProductModal('${safeId(item.id)}')">
                <img src="${safeImage(imgSrc)}" onerror="this.onerror=null;this.src='${fallback}';" alt="${escapeHtml(item.name)}" loading="lazy" decoding="async" class="w-full h-full object-cover group-hover:scale-105 transition duration-300">
                <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                <span class="product-price absolute bottom-3 right-3 px-3 py-1 rounded-xl font-display text-xl font-bold shadow-lg">
                  ${formatCOP(item.price)}
                </span>
              </div>
              <div class="p-4">
                <h3 class="font-display text-2xl font-bold uppercase tracking-wide text-white">${escapeHtml(item.name)}</h3>
                <ul class="mt-2 space-y-1">
                  ${item.ingredients.map(ing => `
                    <li class="text-xs text-zinc-300 flex items-center gap-2">
                      <span class="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                      <span>${escapeHtml(ing)}</span>
                    </li>
                  `).join('')}
                </ul>
              </div>
            </div>
            <div class="px-4 pb-4 pt-2 flex items-center gap-2">
              <button onclick="quickAddToCart('${safeId(item.id)}')" class="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-display uppercase tracking-wider text-sm font-bold transition">
                + Agregar
              </button>
              <button onclick="openProductModal('${safeId(item.id)}')" class="px-3 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold border border-zinc-700" title="Agregar con notas">
                📝 Notas
              </button>
            </div>
          </article>
        `;
      }).join('');
    }

    function openProductModal(id) {
      const item = menuItems.find(p => p.id === id);
      if (!item) return;
      currentModalProduct = item;
      modalQty = 1;
      document.getElementById('modalProductImg').src = getProductImageSrc(item);
      document.getElementById('modalProductImg').onerror = function() { this.onerror = null; this.src = getFallbackSvg(item.name); };
      document.getElementById('modalProductName').textContent = item.name;
      document.getElementById('modalProductDesc').textContent = item.ingredients.join(' • ');
      document.getElementById('modalProductPrice').textContent = formatCOP(item.price * modalQty);
      document.getElementById('modalItemNote').value = '';
      document.getElementById('modalItemQty').textContent = '1';
      document.getElementById('productModal').classList.remove('hidden');
    }

    function closeProductModal() {
      document.getElementById('productModal').classList.add('hidden');
    }

    function changeModalQty(delta) {
      modalQty = Math.max(1, modalQty + delta);
      document.getElementById('modalItemQty').textContent = modalQty;
      if (currentModalProduct) document.getElementById('modalProductPrice').textContent = formatCOP(currentModalProduct.price * modalQty);
    }

    function appendItemNote(text) {
      const input = document.getElementById('modalItemNote');
      input.value = input.value ? `${input.value}, ${text}` : text;
    }

    function appendOrderNote(text) {
      const area = document.getElementById('orderGeneralNotes');
      area.value = area.value ? `${area.value}, ${text}` : text;
    }

    function quickAddToCart(id) {
      const item = menuItems.find(p => p.id === id);
      if (!item) return;
      addItemToCart(item, 1, '');
    }

    function confirmAddProduct() {
      if (!currentModalProduct) return;
      const note = document.getElementById('modalItemNote').value.trim();
      addItemToCart(currentModalProduct, modalQty, note);
      closeProductModal();
    }

    let menuToastTimer;
    function showMenuToast(message) {
      const toast = document.getElementById('menuToast');
      toast.textContent = message;
      toast.hidden = false;
      clearTimeout(menuToastTimer);
      menuToastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
    }

    function addItemToCart(item, qty, note) {
      const existing = cart.find(c => c.id === item.id && c.note === note);
      if (existing) {
        existing.qty += qty;
      } else {
        cart.push({ id: item.id, name: item.name, price: item.price, qty, note });
      }
      updateCartUI();
      showMenuToast(`✓ ${qty} × ${item.name} agregado al pedido`);
    }

    function updateCartItemQty(index, delta) {
      cart[index].qty += delta;
      if (cart[index].qty <= 0) cart.splice(index, 1);
      updateCartUI();
    }

    function updateCartUI() {
      const totalCount = cart.reduce((acc, item) => acc + item.qty, 0);
      const totalPrice = cart.reduce((acc, item) => acc + item.price * item.qty, 0);

      document.getElementById('floatingCartCount').textContent = totalCount;
      document.getElementById('floatingCartTotal').textContent = formatCOP(totalPrice);
      document.getElementById('drawerTotalAmount').textContent = formatCOP(totalPrice);
      refreshTableUI();

      const container = document.getElementById('cartItemsContainer');
      if (cart.length === 0) {
        container.innerHTML = `<div class="text-center py-8 text-zinc-500 text-xs">No tienes platos nuevos sin enviar.<br>Selecciona platos del menú para agregarlos.</div>`;
        return;
      }

      container.innerHTML = cart.map((item, idx) => `
        <div class="bg-zinc-900/90 border border-zinc-800 rounded-xl p-3 flex items-center justify-between gap-3">
          <div class="flex-1">
            <p class="font-display text-base uppercase font-bold text-white">${escapeHtml(item.name)}</p>
            <p class="text-xs text-amber-400 font-semibold">${formatCOP(item.price * item.qty)}</p>
            ${item.note ? `<p class="text-[11px] text-red-300 mt-1 bg-red-950/50 px-2 py-0.5 rounded inline-block">📝 ${escapeHtml(item.note)}</p>` : ''}
          </div>
          <div class="flex items-center gap-2 bg-zinc-800 rounded-lg px-2 py-1">
            <button onclick="updateCartItemQty(${idx}, -1)" class="text-zinc-300 hover:text-white font-bold px-1">−</button>
            <span class="text-xs font-bold text-white">${item.qty}</span>
            <button onclick="updateCartItemQty(${idx}, 1)" class="text-zinc-300 hover:text-white font-bold px-1">+</button>
          </div>
        </div>
      `).join('');
    }

    function toggleCartDrawer(open) {
      document.getElementById('cartDrawer').classList.toggle('hidden', !open);
      if (open) {
        updateCustomerOrderInDrawer();
      }
    }

    function updateCustomerOrderInDrawer() {
      const section = document.getElementById('drawerActiveOrderSection');
      const activeDot = document.getElementById('floatingActiveDot');
      const submitBtn = document.getElementById('submitOrderBtn');

      if (!ordersLoaded) return;
      if (!lastActiveOrderId) {
        if (section) section.classList.add('hidden');
        if (activeDot) activeDot.classList.add('hidden');
        if (submitBtn) submitBtn.textContent = '🚀 Enviar Pedido a Cocina';
        return;
      }

      const myOrder = orders.find(o => o.id === lastActiveOrderId);
      if (!myOrder || ['archived','cancelled'].includes(myOrder.status)) {
        lastActiveOrderId = null;
        sessionStorage.removeItem('cr_last_order_id');
        if (section) section.classList.add('hidden');
        if (activeDot) activeDot.classList.add('hidden');
        if (submitBtn) submitBtn.textContent = '🚀 Enviar Pedido a Cocina';
        return;
      }

      section.classList.remove('hidden');
      activeDot.classList.remove('hidden');

      document.getElementById('drawerActiveOrderCode').textContent = `${myOrder.id} (${myOrder.table})`;
      document.getElementById('drawerActiveOrderTotal').textContent = formatCOP(myOrder.total);
      document.getElementById('drawerActiveOrderMeta').textContent = `${myOrder.paymentMethod} • ${myOrder.createdAt}`;

      const badge = document.getElementById('drawerActiveOrderBadge');
      const statusText = document.getElementById('drawerActiveOrderStatusText');
      const cancelBtn = document.getElementById('drawerCancelOrderBtn');

      if (myOrder.status === 'pending') {
        badge.textContent = 'En espera';
        badge.className = 'px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30';
        statusText.textContent = 'Recibido en cocina — Aún puedes cancelarlo o añadir más platos.';
        cancelBtn.classList.remove('hidden');
      } else if (myOrder.status === 'preparing') {
        badge.textContent = 'Preparando';
        badge.className = 'px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-red-600/20 text-red-300 border border-red-500/30';
        statusText.textContent = '🔥 Tu pedido ya se está preparando en cocina.';
        cancelBtn.classList.add('hidden');
      } else if (myOrder.status === 'ready') {
        badge.textContent = 'Listo';
        badge.className = 'px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-600/20 text-emerald-300 border border-emerald-500/30';
        statusText.textContent = '✅ ¡Tu pedido está LISTO!';
        cancelBtn.classList.add('hidden');
      }

      document.getElementById('drawerActiveOrderItems').innerHTML = myOrder.items.map(i => `
        <li class="flex justify-between items-center">
          <span><strong class="text-red-400">${i.qty}x</strong> ${escapeHtml(i.name)}${i.note ? ` <em class="text-amber-300 text-[11px]">(${escapeHtml(i.note)})</em>` : ''}</span>
          <span class="text-zinc-400">${formatCOP(i.price * i.qty)}</span>
        </li>
      `).join('');

      if (submitBtn) {
        submitBtn.textContent = myOrder.status === 'pending'
          ? '➕ Añadir Platos al Pedido Activo'
          : '🚀 Enviar Nuevo Pedido a Cocina';
      }
    }

    function addMoreToActiveOrder() {
      toggleCartDrawer(false);
    }


// El cliente tiene identidad anónima persistente; nunca descarga pedidos de otros clientes.
let cart=[], selectedCategory='all', selectedTable='', previousMesaBeforeTakeaway='', deliveryMode='mesa', currentModalProduct=null, modalQty=1;
let lastActiveOrderId=null, ordersLoaded=false, busy=false, qrTable='';
const uid=()=>auth?.currentUser?.uid;
function ownedTable(){ if(!uid()) return ''; return physicalTables.find(t=>tableLocks[tableKey(t)]?.ownerUid===uid()) || ''; }
function setSelectedTable(table){
  if(table && !QR_DESTINATIONS.includes(table)) return;
  if(table && table!=='Para Llevar' && tableLocks[tableKey(table)] && tableLocks[tableKey(table)].ownerUid!==uid()) {refreshTableUI();return;}
  const own=ownedTable(); if(own && table && table!=='Para Llevar' && table!==own){showMenuToast('Ya tienes una mesa ocupada. Solicita su liberación al personal.');table=own;}
  selectedTable=table; if(table && table!=='Para Llevar') previousMesaBeforeTakeaway=table;
  deliveryMode=table==='Para Llevar'?'llevar':'mesa';
  $('modeMesaBtn').className='py-1.5 px-2.5 rounded-lg text-xs font-bold '+(deliveryMode==='mesa'?'bg-red-600 text-white':'text-zinc-300');
  $('modeTakeawayBtn').className='py-1.5 px-2.5 rounded-lg text-xs font-bold '+(deliveryMode==='llevar'?'bg-amber-500 text-black':'text-zinc-300');
  $('takeawayNameBox').classList.toggle('hidden',deliveryMode!=='llevar');
  applyDynamicBranding(table || qrTable || ''); refreshTableUI();
}
function setOrderDeliveryMode(mode){ setSelectedTable(mode==='llevar'?'Para Llevar':ownedTable()||previousMesaBeforeTakeaway||qrTable||''); }
function refreshTableUI(){
  const own=ownedTable(), lock=tableLocks[tableKey(selectedTable)], mine=!!lock&&lock.ownerUid===uid(), taken=!!lock&&!mine;
  for(const id of ['headerTableSelect','drawerTableSelect']){
    const select=$(id); select.replaceChildren(new Option('Selecciona tu mesa',''));
    for(const t of QR_DESTINATIONS){const l=tableLocks[tableKey(t)];const other=l&&l.ownerUid!==uid();const option=new Option(t+(other?' · Ocupada':l?' · Tu mesa':''),t);option.disabled=!!other||!!(own&&t!==own&&t!=='Para Llevar');select.add(option);}
    select.value=selectedTable; select.disabled=busy;
  }
  $('currentTableLabel').textContent=selectedTable||'Selecciona tu mesa'; $('drawerTableTitle').textContent=selectedTable||'Selecciona tu mesa';
  const status=!connected||!tablesLoaded||!uid()?'Disponibilidad sin verificar.':selectedTable==='Para Llevar'?'Pedido para llevar.':!selectedTable?'Selecciona una mesa disponible.':mine?'Tu mesa está ocupada por ti.':taken?'Mesa ocupada. Elige otra o consulta al personal.':'Mesa disponible. Confirma para ocuparla.';
  for(const id of ['tableStateText','drawerTableState']){const el=$(id);el.textContent=status;el.dataset.state=mine?'mine':taken?'busy':'free';}
  $('claimTableBtn').hidden=selectedTable==='Para Llevar'||mine; $('claimTableBtn').disabled=busy||!connected||!tablesLoaded||!uid()||!selectedTable||taken||!!(own&&own!==selectedTable);
  $('submitOrderBtn').disabled=busy||!cart.length||!connected||!tablesLoaded||!ordersLoaded||!uid()||!selectedTable||taken;
}
async function reserveTable(table){
  requireOnline(); if(!tablesLoaded) throw Error('Disponibilidad pendiente'); if(table==='Para Llevar') return;
  const key=tableKey(table); if(!key) throw Error('Mesa inválida');
  const own=ownedTable(); if(own&&own!==table) throw Error('Ya tienes otra mesa');
  const ref=db.ref(V2+'/tables/'+key); await ref.once('value');
  const result=await ref.transaction(current=>current ? (current.ownerUid===uid()?current:undefined) : {ownerUid:uid(),occupiedAt:Date.now()});
  if(!result.committed||result.snapshot.val()?.ownerUid!==uid()) throw Error('Mesa ocupada por otro cliente');
  tableLocks[key]=result.snapshot.val();
}
async function claimSelectedTable(){if(busy)return;busy=true;refreshTableUI();try{await reserveTable(selectedTable);showMenuToast('Mesa confirmada. Ya puedes hacer tu pedido.');}catch(e){showMenuToast(e.message==='Mesa ocupada por otro cliente'?'La mesa acaba de ocuparse. Elige otra.':errorMessage(e));}finally{busy=false;refreshTableUI();}}
function customerOrderUpdate(snapshot){
  orders=orderArray(snapshot.val()); ordersLoaded=true;
  const active=orders.filter(o=>!['archived','cancelled'].includes(o.status)).sort((a,b)=>(b.createdAtMs||0)-(a.createdAtMs||0));
  lastActiveOrderId=active[0]?.id||null;updateCustomerOrderInDrawer();refreshTableUI();
}
async function submitOrder(){
  if(busy||!cart.length||!selectedTable)return;
  busy=true;refreshTableUI();
  try{
    const table=selectedTable; await reserveTable(table);
    const isTakeaway=table==='Para Llevar';
    const name=$('takeawayCustomerName').value.trim().slice(0,100), phone=$('takeawayCustomerPhone').value.trim().slice(0,40), address=$('takeawayCustomerAddress').value.trim().slice(0,200);
    const notes=$('orderGeneralNotes').value.trim().slice(0,500);
    const generalNotes=isTakeaway?[name&&'Nombre: '+name,phone&&'Tel: '+phone,address&&'Dir: '+address,notes].filter(Boolean).join(' | '):notes;
    const paymentMethod=$('paymentMethodSelect').value;
    const items=cart.map(i=>({...i,note:String(i.note||'').slice(0,300)}));
    const existing=orders.find(o=>o.id===lastActiveOrderId&&o.status==='pending'&&o.tableKey===tableKey(table)&&o.paymentMethod===paymentMethod);
    let merged=false;
    if(existing){const ref=db.ref(V2+'/orders/'+existing.id);const result=await ref.transaction(o=>{if(!o||o.status!=='pending'||o.ownerUid!==uid())return;const combined=[...(Array.isArray(o.items)?o.items:Object.values(o.items||{})),...items];return {...o,items:combined,total:combined.reduce((s,i)=>s+i.qty*i.price,0),generalNotes:[o.generalNotes,generalNotes].filter(Boolean).join(' | ').slice(0,1500)};});merged=result.committed;}
    if(!merged){const ref=db.ref(V2+'/orders').push(); const now=Date.now();await ref.set({ownerUid:uid(),tableKey:tableKey(table),table,items,generalNotes,paymentMethod,total:items.reduce((s,i)=>s+i.qty*i.price,0),status:'pending',createdAtMs:now,createdAt:new Date(now).toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'})});lastActiveOrderId=ref.key;}
    cart=[];$('orderGeneralNotes').value='';updateCartUI();showMenuToast('✓ Pedido enviado a cocina');
  }catch(e){showMenuToast(e.message==='Mesa ocupada por otro cliente'?'Mesa ocupada por otro cliente.':errorMessage(e));}
  finally{busy=false;refreshTableUI();}
}
async function cancelActiveCustomerOrder(){if(busy||!lastActiveOrderId||!confirm('¿Cancelar el pedido pendiente? La mesa seguirá ocupada hasta que el personal la libere.'))return;busy=true;refreshTableUI();try{requireOnline();const ref=db.ref(V2+'/orders/'+lastActiveOrderId);const r=await ref.transaction(o=>o&&o.ownerUid===uid()&&o.status==='pending'?{...o,status:'cancelled'}:undefined);if(!r.committed)showMenuToast('El pedido ya no se puede cancelar.');}catch(e){showMenuToast(errorMessage(e));}finally{busy=false;refreshTableUI();}}
async function initClient(){
  qrTable=QR_DESTINATIONS.find(t=>t.toLowerCase()===(new URLSearchParams(location.search).get('mesa')||'').toLowerCase())||'';
  selectedTable=qrTable;setSelectedTable(qrTable);renderProducts();updateCartUI();bindEscape(['productModal','cartDrawer']);
  if(!initFirebase('cliente'))return;
  try{await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);await new Promise(resolve=>{const off=auth.onAuthStateChanged(()=>{off();resolve();});});if(!auth.currentUser||!auth.currentUser.isAnonymous){await auth.signOut();await auth.signInAnonymously();}
    watchConnection(refreshTableUI);watchMenu(renderProducts);
    watchTables(()=>{const own=ownedTable();if(own&&selectedTable!=='Para Llevar'&&selectedTable!==own){setSelectedTable(own);}else refreshTableUI();});
    watch(db.ref(V2+'/orders').orderByChild('ownerUid').equalTo(uid()),customerOrderUpdate);
  }catch(e){message(errorMessage(e));refreshTableUI();}
}
initClient();
