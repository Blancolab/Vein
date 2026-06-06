// ═══════════════════════════════════════════════════════
// 1. ESTADO GLOBAL
// ═══════════════════════════════════════════════════════
const API_URL = 'http://localhost:5001/api';
let productosEscaneados = [];
let listaKey          = 'precioSanAngel';
let _pendiente        = null;
let _editIdx          = null;
let _repoData         = null;
let _catalogoCompleto = [];
let _catEditId        = null;

// ═══════════════════════════════════════════════════════
// 2. INIT
// ═══════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
    const f = document.getElementById('fecha-remision');
    if (f) f.value = new Date().toISOString().split('T')[0];
    cargarCatalogo();
});

// ═══════════════════════════════════════════════════════
// 3. TABS
// ═══════════════════════════════════════════════════════
function mostrarSeccion(cual, btnEl) {
    ['nueva','reposicion','catalogo'].forEach(s => {
        const el = document.getElementById('seccion-' + s);
        if (el) el.style.display = s === cual ? 'block' : 'none';
    });
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('activo'));
    if (btnEl) btnEl.classList.add('activo');
    if (cual === 'reposicion') cargarReposiciones();
    if (cual === 'catalogo')   renderCatalogo('');
}

// ═══════════════════════════════════════════════════════
// 4. CÁPSULAS DE PRECIO
// ═══════════════════════════════════════════════════════
function seleccionarLista(key, el) {
    listaKey = key;
    document.querySelectorAll('.precio-cap').forEach(c => c.classList.remove('activo'));
    el.classList.add('activo');
    // Actualizar precios de rentas ya seleccionadas
    productosEscaneados.forEach((p, i) => {
        if (p.uniqueId.startsWith('RENTA-CHECK-')) {
            const prod = _catalogoCompleto.find(x => x._id === p.id_db);
            if (prod) productosEscaneados[i].precio = prod[listaKey] || prod.precioBase || 0;
        }
    });
    renderRentas();
    actualizarVista();
}

// ═══════════════════════════════════════════════════════
// 5. CATÁLOGO
// ═══════════════════════════════════════════════════════
async function cargarCatalogo() {
    try {
        const r = await fetch(`${API_URL}/productos/buscar?q=`);
        _catalogoCompleto = await r.json();
        llenarDatalist();
        renderRentas();
    } catch (e) { console.error('Error catálogo:', e); }
}

function llenarDatalist() {
    const dl = document.getElementById('lista-sugerencias');
    if (!dl) return;
    dl.innerHTML = '';
    _catalogoCompleto.filter(p => p.tipo === 'consumible').forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.descripcion + (p.referencia ? ` [${p.referencia}]` : '');
        opt.dataset.id = p._id;
        dl.appendChild(opt);
    });
}

function renderRentas() {
    const c = document.getElementById('contenedor-rentas-checklist');
    if (!c) return;
    c.innerHTML = '';
    _catalogoCompleto.filter(p => p.tipo === 'renta').forEach(p => {
        const precio = p[listaKey] || p.precioBase || 0;
        const yaEsta = productosEscaneados.find(x => x.uniqueId === 'RENTA-CHECK-' + p._id);
        const label  = document.createElement('label');
        label.className = 'renta-item';
        label.innerHTML = `
            <input type="checkbox" data-id="${p._id}"
                data-desc="${p.descripcion}"
                data-ref="${p.referencia || p.codigo || ''}"
                data-precio="${precio}"
                ${yaEsta ? 'checked' : ''}
                onchange="alternarRenta(this)">
            <span>${p.descripcion}${p.referencia ? `<br><small style="color:#888">${p.referencia}</small>` : ''}<br><small>$${precio.toLocaleString('es-MX')}</small></span>`;
        c.appendChild(label);
    });
}

// ═══════════════════════════════════════════════════════
// 6. AGREGAR PRODUCTOS
// ═══════════════════════════════════════════════════════
function verificarAutocompletado(valor) {
    const dl = document.getElementById('lista-sugerencias');
    if (!dl) return;
    for (const opt of dl.getElementsByTagName('option')) {
        if (opt.value === valor) {
            const prod = _catalogoCompleto.find(p => p._id === opt.dataset.id);
            if (prod) agregarProducto(prod);
            document.getElementById('manual-buscar').value = '';
            break;
        }
    }
}

function agregarProducto(p) {
    const precio = p[listaKey] || p.precioBase || 0;
    const item   = {
        id_db: p._id,
        ref:   p.referencia || p.codigo || '',
        desc:  p.descripcion,
        precio, lote: p.lote || '', caducidad: p.caducidad || '',
        cantidad: 1, uniqueId: 'ITEM-' + Date.now()
    };
    const falta = precio === 0 || !item.lote || !item.caducidad;
    if (falta) { abrirPopupFaltantes(item); return; }
    pushOSumar(item);
    actualizarVista();
}

function pushOSumar(item) {
    const idx = productosEscaneados.findIndex(p =>
        p.desc === item.desc && p.ref === item.ref && p.lote === item.lote
        && !p.uniqueId.startsWith('RENTA-CHECK-')
    );
    if (idx >= 0) productosEscaneados[idx].cantidad = (productosEscaneados[idx].cantidad||1) + 1;
    else { item.cantidad = item.cantidad || 1; productosEscaneados.push(item); }
}

function alternarRenta(checkbox) {
    const id = checkbox.dataset.id;
    if (checkbox.checked) {
        const prod   = _catalogoCompleto.find(p => p._id === id);
        const precio = prod ? (prod[listaKey] || prod.precioBase || 0)
                            : parseFloat(checkbox.dataset.precio) || 0;
        productosEscaneados.push({
            id_db: id,
            ref:   checkbox.dataset.ref,
            desc:  checkbox.dataset.desc,
            lote:  '-', caducidad: '', precio, cantidad: 1,
            uniqueId: 'RENTA-CHECK-' + id
        });
    } else {
        productosEscaneados = productosEscaneados.filter(p => p.uniqueId !== 'RENTA-CHECK-' + id);
    }
    actualizarVista();
}

// ═══════════════════════════════════════════════════════
// 7. POPUP DATOS FALTANTES
// ═══════════════════════════════════════════════════════
function abrirPopupFaltantes(item) {
    _pendiente = item;
    document.getElementById('pf-nombre').textContent = item.desc;
    document.getElementById('pf-lote-blk').style.display    = !item.lote      ? 'block' : 'none';
    document.getElementById('pf-cad-blk').style.display     = !item.caducidad ? 'block' : 'none';
    document.getElementById('pf-precio-blk').style.display  = item.precio===0  ? 'block' : 'none';
    document.getElementById('pf-lote').value   = '';
    document.getElementById('pf-cad').value    = '';
    document.getElementById('pf-precio').value = '';
    document.getElementById('popup-faltantes').classList.add('visible');
}
function cerrarPopupFaltantes() {
    _pendiente = null;
    document.getElementById('popup-faltantes').classList.remove('visible');
}
function confirmarFaltantes() {
    if (!_pendiente) return;
    const lote   = document.getElementById('pf-lote').value.trim();
    const cad    = document.getElementById('pf-cad').value.trim();
    const precio = parseFloat(document.getElementById('pf-precio').value);
    if (!_pendiente.lote      && lote)   _pendiente.lote      = lote;
    if (!_pendiente.caducidad && cad)    _pendiente.caducidad = cad;
    if (_pendiente.precio===0 && precio) _pendiente.precio    = precio;
    pushOSumar(_pendiente);
    cerrarPopupFaltantes();
    actualizarVista();
}

// ═══════════════════════════════════════════════════════
// 8. POPUP EDITAR TABLA
// ═══════════════════════════════════════════════════════
function abrirPopupEditar(idx) {
    _editIdx = idx;
    const p  = productosEscaneados[idx];
    document.getElementById('ed-desc').value   = p.desc      || '';
    document.getElementById('ed-ref').value    = p.ref       || '';
    document.getElementById('ed-lote').value   = p.lote      || '';
    document.getElementById('ed-cad').value    = p.caducidad || '';
    document.getElementById('ed-precio').value = p.precio    || 0;
    document.getElementById('popup-editar').classList.add('visible');
}
function cerrarPopupEditar() {
    _editIdx = null;
    document.getElementById('popup-editar').classList.remove('visible');
}
function guardarEdicion() {
    if (_editIdx === null) return;
    const p     = productosEscaneados[_editIdx];
    p.desc      = document.getElementById('ed-desc').value.trim()   || p.desc;
    p.ref       = document.getElementById('ed-ref').value.trim()    || p.ref;
    p.lote      = document.getElementById('ed-lote').value.trim();
    p.caducidad = document.getElementById('ed-cad').value.trim();
    p.precio    = parseFloat(document.getElementById('ed-precio').value) || p.precio;
    cerrarPopupEditar();
    actualizarVista();
}

// ═══════════════════════════════════════════════════════
// 9. RENDERIZADO TABLA
// ═══════════════════════════════════════════════════════
function actualizarVista() {
    const tIns = document.getElementById('cuerpo-consumibles');
    const tRen = document.getElementById('cuerpo-rentas');
    let hIns = '', hRen = '', sIns = 0, sRen = 0;

    productosEscaneados.forEach((p, i) => {
        const esRenta = p.uniqueId.startsWith('RENTA-CHECK-') ||
                        (p.ref && p.ref.toUpperCase().startsWith('REN'));
        const precio  = parseFloat(p.precio) || 0;
        const cant    = p.cantidad || 1;
        const total   = precio * cant;
        const info    = [p.ref, p.lote, p.caducidad].filter(Boolean).join(' · ');

        const fila = `<tr>
            <td style="text-align:center;">${cant}</td>
            <td><strong>${p.desc}</strong><br><small style="color:#888;">${info}</small></td>
            <td style="text-align:right;font-weight:600;">$${total.toLocaleString('es-MX',{minimumFractionDigits:2})}</td>
            <td style="text-align:center;white-space:nowrap;">
                <button class="btn-accion btn-editar"   onclick="abrirPopupEditar(${i})">✏️</button>
                <button class="btn-accion btn-eliminar" onclick="eliminar(${i})">✕</button>
            </td></tr>`;

        if (esRenta) { hRen += fila; sRen += total; }
        else         { hIns += fila; sIns += total; }
    });

    if (tIns) tIns.innerHTML = hIns;
    if (tRen) tRen.innerHTML = hRen;

    const hay = productosEscaneados.length > 0;
    document.getElementById('lista-vacia').style.display                 = hay ? 'none'  : 'block';
    document.getElementById('contenedor-listas-separadas').style.display = hay ? 'flex'  : 'none';
    document.getElementById('btn-finalizar').style.display               = hay ? 'block' : 'none';
    document.getElementById('bloque-consumibles').style.display          = hIns ? 'block' : 'none';
    document.getElementById('bloque-rentas').style.display               = hRen ? 'block' : 'none';

    totales(sIns, sRen);
}

function eliminar(i) {
    const item = productosEscaneados[i];
    if (item.uniqueId?.startsWith('RENTA-CHECK-')) {
        const id  = item.uniqueId.replace('RENTA-CHECK-','');
        const chk = document.querySelector(`input[data-id="${id}"]`);
        if (chk) chk.checked = false;
    }
    productosEscaneados.splice(i, 1);
    actualizarVista();
}

function totales(sIns, sRen) {
    const fmt = n => `$${n.toLocaleString('es-MX',{minimumFractionDigits:2})}`;
    const s   = (id,v) => { const el=document.getElementById(id); if(el) el.innerText=v; };
    s('sub-ins-val', fmt(sIns));    s('iva-ins-val', fmt(sIns*.16));  s('tot-ins-val', fmt(sIns*1.16));
    s('sub-ren-val', fmt(sRen));    s('iva-ren-val', fmt(sRen*.16));  s('tot-ren-val', fmt(sRen*1.16));
}

// ═══════════════════════════════════════════════════════
// 10. FINALIZAR — abre PDF de consumibles y/o rentas
// ═══════════════════════════════════════════════════════
async function generarRemision() {
    const btn = document.getElementById('btn-finalizar');
    btn.disabled = true; btn.innerText = 'Guardando...';

    const consumibles = productosEscaneados.filter(p =>
        !p.uniqueId.startsWith('RENTA-CHECK-') && !(p.ref||'').toUpperCase().startsWith('REN'));
    const rentas = productosEscaneados.filter(p =>
        p.uniqueId.startsWith('RENTA-CHECK-') || (p.ref||'').toUpperCase().startsWith('REN'));

    const hayIns = consumibles.length > 0;
    const hayRen = rentas.length > 0;
    const tipo   = hayIns && hayRen ? 'mixta' : hayRen ? 'rentas' : 'consumibles';

    const datosBase = {
        hospital:   document.getElementById('hospital')?.value   || '',
        paciente:   document.getElementById('paciente')?.value   || '',
        medico:     document.getElementById('doctor')?.value     || '',
        proveedor:  document.getElementById('proveedor')?.value  || '',
        convenio:   document.getElementById('convenio')?.value   || '',
        episodio:   document.getElementById('episodio')?.value   || '',
        habitacion: document.getElementById('habitacion')?.value || '',
        fecha:      document.getElementById('fecha-remision')?.value || '',
    };

    const datosConFecha = { ...datosBase, listaKey };

    // Guardar en localStorage PRIMERO
    if (hayIns) {
        localStorage.setItem('pdf_consumibles', JSON.stringify({
            ...datosConFecha, tipo: 'consumibles', productos: consumibles
        }));
    }
    if (hayRen) {
        localStorage.setItem('pdf_rentas', JSON.stringify({
            ...datosConFecha, tipo: 'rentas', productos: rentas
        }));
    }

    // Abrir ventanas ANTES del await — Safari bloquea popups despues de async
    const _base = window.location.origin + window.location.pathname.replace(/\/[^\/]*$/, '/');
    // Usar hash (#) porque Safari borra el query string en window.open
    if (hayIns) window.open(_base + 'remision.html#consumibles', '_blank');
    if (hayRen) window.open(_base + 'remision.html#rentas',      '_blank');

    // Guardar en backend (no bloqueante para el usuario)
    try {
        const todosProductos = productosEscaneados.map(p => ({
            producto_id:     p.id_db,
            descripcion:     p.desc,
            referencia:      p.ref       || '',
            lote:            p.lote      || 'S/L',
            caducidad:       p.caducidad || '',
            precio_aplicado: p.precio    || 0,
            cantidad:        p.cantidad  || 1,
            tipo_item: p.uniqueId.startsWith('RENTA-CHECK-') ? 'renta' : 'consumible'
        }));

        await fetch(`${API_URL}/remisiones`, {
            method:'POST', headers:{'Content-Type':'application/json'},
            body: JSON.stringify({
                ...datosBase, tipo,
                folio: datosBase.episodio || '',
                total: productosEscaneados.reduce((a,p)=>a+(p.precio||0)*(p.cantidad||1),0)*1.16,
                productos: todosProductos
            })
        });
    } catch(e) {
        console.error('Error backend:', e.message);
    }

    productosEscaneados = [];
    actualizarVista();
    renderRentas();
    btn.disabled = false; btn.innerText = '🖨️ Finalizar y Crear Remisión';
}


// ═══════════════════════════════════════════════════════
// 11. REPOSICIÓN
// ═══════════════════════════════════════════════════════
let _reposiciones = [];

async function cargarReposiciones() {
    try {
        const r = await fetch(`${API_URL}/reposiciones`);
        _reposiciones = await r.json();
        renderReposiciones();
    } catch(e) { console.error(e); }
}

function renderReposiciones() {
    const lista = document.getElementById('repo-lista');
    const vacio = document.getElementById('repo-vacio');
    if (!lista) return;
    lista.innerHTML = '';

    const pendientes = _reposiciones.filter(r => r.estado === 'pendiente');
    vacio.style.display = pendientes.length === 0 ? 'block' : 'none';

    pendientes.forEach(repo => {
        const bloque = document.createElement('div');
        bloque.style.cssText = 'margin-bottom:24px;';
        bloque.innerHTML = `<div style="font-weight:700;color:#555;margin-bottom:10px;font-size:13px;border-bottom:1px solid #eee;padding-bottom:6px;">
            📋 Cirugía: <strong>${repo.folio_remision}</strong> · ${new Date(repo.fecha).toLocaleDateString('es-MX')}
        </div>`;

        repo.items.forEach(item => {
            const div = document.createElement('div');
            div.className = 'repo-card' + (item.repuesto ? ' repuesto' : '');
            div.id = 'rc-' + item._id;
            div.innerHTML = `
                <div class="repo-card-info">
                    <div class="repo-card-nombre">${item.descripcion}</div>
                    <div class="repo-card-detalle">
                        ${item.referencia ? `<span>Ref: ${item.referencia}</span>` : ''}
                        ${item.lote       ? `<span>Lote: ${item.lote}</span>`      : ''}
                        ${item.caducidad  ? `<span>Cad: ${item.caducidad}</span>`  : ''}
                        <span>Cant: ${item.cantidad}</span>
                    </div>
                </div>
                <div class="repo-card-btns">
                    <button class="btn-repo-edit" onclick="abrirRepoEditar('${repo._id}','${item._id}')" title="Editar">✏️</button>
                    <button class="btn-repo-ok ${item.repuesto?'repuesto':''}" onclick="toggleRepuesto('${repo._id}','${item._id}',this)" title="Marcar repuesto">✔</button>
                </div>`;
            bloque.appendChild(div);
        });

        lista.appendChild(bloque);
    });
}

async function toggleRepuesto(repoId, itemId, btn) {
    const repo = _reposiciones.find(r => r._id === repoId);
    const item = repo?.items.find(i => i._id === itemId);
    if (!item) return;
    const nuevoEstado = !item.repuesto;
    try {
        await fetch(`${API_URL}/reposiciones/${repoId}/item/${itemId}`, {
            method:'PUT', headers:{'Content-Type':'application/json'},
            body: JSON.stringify({ repuesto: nuevoEstado })
        });
        await cargarReposiciones();
    } catch(e) { console.error(e); }
}

function abrirRepoEditar(repoId, itemId) {
    const repo = _reposiciones.find(r => r._id === repoId);
    const item = repo?.items.find(i => i._id === itemId);
    if (!item) return;
    _repoData = { repoId, itemId };
    document.getElementById('re-desc').value = item.descripcion || '';
    document.getElementById('re-ref').value  = item.referencia  || '';
    document.getElementById('re-lote').value = item.lote        || '';
    document.getElementById('re-cad').value  = item.caducidad   || '';
    document.getElementById('re-cant').value = item.cantidad    || 1;
    document.getElementById('popup-repo-editar').classList.add('visible');
}
function cerrarPopupRepoEditar() {
    _repoData = null;
    document.getElementById('popup-repo-editar').classList.remove('visible');
}
async function guardarRepoEdicion() {
    if (!_repoData) return;
    const { repoId, itemId } = _repoData;
    const repo = _reposiciones.find(r => r._id === repoId);
    const item = repo?.items.find(i => i._id === itemId);
    if (!item) return;
    item.descripcion = document.getElementById('re-desc').value.trim();
    item.referencia  = document.getElementById('re-ref').value.trim();
    item.lote        = document.getElementById('re-lote').value.trim();
    item.caducidad   = document.getElementById('re-cad').value.trim();
    item.cantidad    = parseInt(document.getElementById('re-cant').value) || 1;
    try {
        await fetch(`${API_URL}/reposiciones/${repoId}`, {
            method:'PUT', headers:{'Content-Type':'application/json'},
            body: JSON.stringify({ items: repo.items })
        });
        cerrarPopupRepoEditar();
        await cargarReposiciones();
    } catch(e) { console.error(e); }
}

// ═══════════════════════════════════════════════════════
// 12. CATÁLOGO — VER, EDITAR, AGREGAR, ELIMINAR
// ═══════════════════════════════════════════════════════
function filtrarCatalogo(q) { renderCatalogo(q); }

function renderCatalogo(q) {
    const lista = document.getElementById('cat-lista');
    if (!lista) return;
    const filtrado = q
        ? _catalogoCompleto.filter(p =>
            p.descripcion.toLowerCase().includes(q.toLowerCase()) ||
            (p.referencia||'').toLowerCase().includes(q.toLowerCase()))
        : _catalogoCompleto;

    lista.innerHTML = filtrado.map(p => `
        <div class="cat-row">
            <div class="cat-row-info">
                <strong>${p.descripcion}</strong>
                <small>${[p.referencia, p.lote, p.caducidad].filter(Boolean).join(' · ')}</small>
                <small style="color:#007bff;">SA: $${(p.precioSanAngel||0).toLocaleString('es-MX')} · SM: $${(p.precioStarMedica||0).toLocaleString('es-MX')}</small>
            </div>
            <div style="display:flex;gap:6px;flex-shrink:0;">
                <button class="btn-accion btn-editar"   onclick="abrirCatEditar('${p._id}')">✏️</button>
                <button class="btn-accion btn-eliminar" onclick="eliminarProductoCatalogo('${p._id}','${p.descripcion.replace(/'/g,'')}')">🗑</button>
            </div>
        </div>`).join('');
}

// Agregar producto al catálogo
function abrirAgregarProducto() {
    _catEditId = null;
    document.getElementById('cat-ed-id').value    = '';
    document.getElementById('cat-ed-tipo').value  = 'consumible';
    document.getElementById('cat-ed-codigo').value= '';
    document.getElementById('cat-ed-desc').value  = '';
    document.getElementById('cat-ed-ref').value   = '';
    document.getElementById('cat-ed-lote').value  = '';
    document.getElementById('cat-ed-cad').value   = '';
    document.getElementById('cat-ed-sa').value    = '';
    document.getElementById('cat-ed-sm').value    = '';
    document.getElementById('popup-cat-titulo').textContent = '➕ Nuevo Producto';
    document.getElementById('popup-cat-editar').classList.add('visible');
}

function abrirCatEditar(id) {
    const p = _catalogoCompleto.find(x => x._id === id);
    if (!p) return;
    _catEditId = id;
    document.getElementById('cat-ed-id').value    = p._id;
    document.getElementById('cat-ed-tipo').value  = p.tipo           || 'consumible';
    document.getElementById('cat-ed-codigo').value= p.codigo         || '';
    document.getElementById('cat-ed-desc').value  = p.descripcion    || '';
    document.getElementById('cat-ed-ref').value   = p.referencia     || '';
    document.getElementById('cat-ed-lote').value  = p.lote           || '';
    document.getElementById('cat-ed-cad').value   = p.caducidad      || '';
    document.getElementById('cat-ed-sa').value    = p.precioSanAngel || '';
    document.getElementById('cat-ed-sm').value    = p.precioStarMedica|| '';
    document.getElementById('popup-cat-titulo').textContent = '✏️ Editar Producto';
    document.getElementById('popup-cat-editar').classList.add('visible');
}

function cerrarPopupCatEditar() {
    document.getElementById('popup-cat-editar').classList.remove('visible');
}

async function guardarCatEdicion() {
    const id     = document.getElementById('cat-ed-id').value;
    const codigo = document.getElementById('cat-ed-codigo').value.trim();
    const desc   = document.getElementById('cat-ed-desc').value.trim();
    if (!desc) { alert('La descripción es obligatoria'); return; }
    if (!id && !codigo) { alert('El código es obligatorio para productos nuevos'); return; }

    const body = {
        tipo:             document.getElementById('cat-ed-tipo').value,
        codigo:           codigo,
        descripcion:      desc,
        referencia:       document.getElementById('cat-ed-ref').value.trim(),
        lote:             document.getElementById('cat-ed-lote').value.trim(),
        caducidad:        document.getElementById('cat-ed-cad').value.trim(),
        precioSanAngel:   parseFloat(document.getElementById('cat-ed-sa').value)  || 0,
        precioStarMedica: parseFloat(document.getElementById('cat-ed-sm').value)  || 0,
    };

    try {
        if (id) {
            // Editar existente
            await fetch(`${API_URL}/productos/${id}`, {
                method:'PUT', headers:{'Content-Type':'application/json'},
                body: JSON.stringify(body)
            });
        } else {
            // Crear nuevo
            const r = await fetch(`${API_URL}/productos`, {
                method:'POST', headers:{'Content-Type':'application/json'},
                body: JSON.stringify(body)
            });
            const data = await r.json();
            if (!data.nuevo) { alert('Ya existe un producto con ese código'); return; }
        }
        cerrarPopupCatEditar();
        await cargarCatalogo();
        renderCatalogo(document.getElementById('cat-filtro')?.value || '');
    } catch(e) { console.error(e); alert('Error al guardar'); }
}

async function eliminarProductoCatalogo(id, nombre) {
    if (!confirm(`⚠️ ¿Eliminar "${nombre}" del catálogo?\n\nEsta acción no se puede deshacer.`)) return;
    try {
        const r = await fetch(`${API_URL}/productos/${id}`, { method:'DELETE' });
        if (!r.ok) throw new Error();
        await cargarCatalogo();
        renderCatalogo(document.getElementById('cat-filtro')?.value || '');
    } catch(e) { alert('Error al eliminar'); }
}

// ═══════════════════════════════════════════════════════
// 13. CÁMARA
// ═══════════════════════════════════════════════════════
let _qr = null;
function abrirCamara() {
    const rd = document.getElementById('reader');
    if (!rd) return;
    if (_qr) {
        _qr.stop().then(() => { rd.style.display='none'; _qr=null; });
        return;
    }
    rd.style.display = 'block';
    _qr = new Html5Qrcode('reader');
    _qr.start({ facingMode:'environment' }, { fps:10, qrbox:250 },
        decoded => {
            const prod = _catalogoCompleto.find(p => p.codigo===decoded || p.referencia===decoded);
            if (prod) agregarProducto(prod);
            else abrirPopupFaltantes({ id_db:null, ref:decoded, desc:decoded, precio:0, lote:'', caducidad:'', cantidad:1, uniqueId:'ITEM-'+Date.now() });
            _qr.stop().then(() => { rd.style.display='none'; _qr=null; });
        }, ()=>{}
    ).catch(e => console.error('Cámara:', e));
}
