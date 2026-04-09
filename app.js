/* TaskFlow — app.js */

let state = { proyectos:[], tareas:[], equipo:[] };
let currentView = 'dashboard';

const COLORS = ['#7c6af7','#4f8ef7','#34d399','#fbbf24','#f87171','#fb923c','#a78bfa','#f472b6'];
const AVA_GRADIENTS = [
  ['#7c6af7','#a78bfa'],['#4f8ef7','#7dd3fc'],['#34d399','#6ee7b7'],
  ['#fbbf24','#fde68a'],['#f87171','#fca5a5'],['#fb923c','#fdba74'],
  ['#a78bfa','#c4b5fd'],['#f472b6','#f9a8d4']
];

const VIEW_CONFIG = {
  dashboard: {title:'Dashboard',      btn:'+ Nuevo Proyecto', type:'proyecto'},
  proyectos: {title:'Proyectos',      btn:'+ Nuevo Proyecto', type:'proyecto'},
  tareas:    {title:'Tablero Kanban', btn:'+ Nueva Tarea',    type:'tarea'},
  equipo:    {title:'Equipo',         btn:'+ Nuevo Miembro',  type:'miembro'}
};

// ── INIT ──────────────────────────────────────────
function init() {
  loadState();
  if (!state.proyectos.length && !state.equipo.length) seedDemo();
  wireBtn('dashboard');
  renderAll();
}

function seedDemo() {
  const p1=uid(),p2=uid();
  const m1=uid(),m2=uid(),m3=uid();
  state.equipo=[
    {id:m1,nombre:'Ana García',  rol:'Frontend Developer',createdAt:Date.now()},
    {id:m2,nombre:'Luis Torres', rol:'Backend Developer', createdAt:Date.now()},
    {id:m3,nombre:'María López', rol:'UI/UX Designer',    createdAt:Date.now()}
  ];
  state.proyectos=[
    {id:p1,nombre:'App de Ventas',      descripcion:'Sistema de ventas para tienda en línea con carrito y pagos.',  color:'#7c6af7',fechaInicio:'2025-01-10',createdAt:Date.now()},
    {id:p2,nombre:'Portal de Empleados',descripcion:'Portal RRHH para gestión de nóminas, permisos y reportes.',    color:'#34d399',fechaInicio:'2025-02-01',createdAt:Date.now()}
  ];
  state.tareas=[
    {id:uid(),titulo:'Diseño de pantalla de login',    descripcion:'Wireframes y mockup final.',              proyectoId:p1,asignadoA:m3,estado:'finalizada',createdAt:Date.now()},
    {id:uid(),titulo:'Configurar base de datos',       descripcion:'Modelado ER y migración inicial.',        proyectoId:p1,asignadoA:m2,estado:'finalizada',createdAt:Date.now()},
    {id:uid(),titulo:'Módulo de carrito de compras',   descripcion:'CRUD de productos y cálculo de totales.',  proyectoId:p1,asignadoA:m1,estado:'proceso',   createdAt:Date.now()},
    {id:uid(),titulo:'Integrar pasarela de pago',      descripcion:'Conexión con Stripe y webhooks.',         proyectoId:p1,asignadoA:m2,estado:'pendiente', createdAt:Date.now()},
    {id:uid(),titulo:'Pruebas de usuario (UAT)',       descripcion:'',                                        proyectoId:p1,asignadoA:m3,estado:'pendiente', createdAt:Date.now()},
    {id:uid(),titulo:'Dashboard de RRHH',             descripcion:'Métricas clave y componentes.',            proyectoId:p2,asignadoA:m3,estado:'proceso',   createdAt:Date.now()},
    {id:uid(),titulo:'API REST de empleados',          descripcion:'Endpoints CRUD de empleados.',            proyectoId:p2,asignadoA:m2,estado:'pendiente', createdAt:Date.now()},
    {id:uid(),titulo:'Módulo de reportes',             descripcion:'',                                        proyectoId:p2,asignadoA:m1,estado:'pendiente', createdAt:Date.now()}
  ];
  saveState();
}

function loadState(){
  try{ const s=localStorage.getItem('taskflow_v2'); if(s) state=JSON.parse(s); }
  catch(e){ console.warn(e); }
}
function saveState(){
  try{ localStorage.setItem('taskflow_v2',JSON.stringify(state)); }
  catch(e){ console.warn(e); }
}

function renderAll(){
  updateKPIs();
  renderDashboard();
  renderProyectos();
  renderKanban();
  renderEquipo();
  updateFilters();
  updateBadges();
}

// ── KPIs ──────────────────────────────────────────
function updateKPIs(){
  document.getElementById('kpi-proyectos').textContent   = state.proyectos.length;
  document.getElementById('kpi-tareas').textContent      = state.tareas.length;
  document.getElementById('kpi-proceso').textContent     = state.tareas.filter(t=>t.estado==='proceso').length;
  document.getElementById('kpi-finalizadas').textContent = state.tareas.filter(t=>t.estado==='finalizada').length;
}

function updateBadges(){
  const cfg = {
    dashboard:'',
    proyectos: state.proyectos.length || '',
    tareas:    state.tareas.length || '',
    equipo:    state.equipo.length || ''
  };
  Object.entries(cfg).forEach(([k,v])=>{
    const b = document.getElementById('nb-'+k);
    if(!b) return;
    b.textContent = v;
    b.classList.toggle('show', !!v);
  });
}

// ── DASHBOARD ─────────────────────────────────────
function renderDashboard(){
  const dp = document.getElementById('dash-proyectos');
  const dt = document.getElementById('dash-tareas');
  const de = document.getElementById('dash-equipo');

  if(!state.proyectos.length){
    dp.innerHTML='<div class="panel-empty">Sin proyectos todavía</div>';
  } else {
    dp.innerHTML = state.proyectos.slice(0,5).map(p=>{
      const pt   = state.tareas.filter(t=>t.proyectoId===p.id);
      const done = pt.filter(t=>t.estado==='finalizada').length;
      const pct  = pt.length ? Math.round(done/pt.length*100) : 0;
      return `<div class="dash-row">
        <div class="dash-dot" style="background:${p.color}"></div>
        <span class="dash-row-name">${esc(p.nombre)}</span>
        <span class="dash-row-meta">${pct}%</span>
      </div>`;
    }).join('');
  }

  if(!state.tareas.length){
    dt.innerHTML='<div class="panel-empty">Sin tareas todavía</div>';
  } else {
    dt.innerHTML = state.tareas.slice(-6).reverse().map(t=>{
      const pillClass = t.estado==='finalizada'?'pill-done':t.estado==='proceso'?'pill-progress':'pill-pending';
      const label     = t.estado==='finalizada'?'Finalizada':t.estado==='proceso'?'En proceso':'Pendiente';
      return `<div class="dash-row">
        <span class="dash-row-name">${esc(t.titulo)}</span>
        <span class="dash-pill ${pillClass}">${label}</span>
      </div>`;
    }).join('');
  }

  if(!state.equipo.length){
    de.innerHTML='<div class="panel-empty">Sin miembros todavía</div>';
  } else {
    de.innerHTML = state.equipo.slice(0,5).map((m,i)=>{
      const g      = AVA_GRADIENTS[i%AVA_GRADIENTS.length];
      const tasks  = state.tareas.filter(t=>t.asignadoA===m.id).length;
      const inits  = m.nombre.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
      return `<div class="dash-member-row">
        <div class="dm-ava" style="background:linear-gradient(135deg,${g[0]},${g[1]})">${inits}</div>
        <span class="dm-name">${esc(m.nombre)}</span>
        <span class="dm-tasks">${tasks} tarea${tasks!==1?'s':''}</span>
      </div>`;
    }).join('');
  }
}

// ── PROYECTOS ──────────────────────────────────────
function renderProyectos(){
  const grid  = document.getElementById('proyectos-grid');
  const empty = document.getElementById('empty-proyectos');
  const label = document.getElementById('proy-count-label');

  if(!state.proyectos.length){
    grid.innerHTML='';
    empty.classList.add('show');
    label.textContent='Gestiona tus proyectos de desarrollo.';
    return;
  }
  empty.classList.remove('show');
  label.textContent=`${state.proyectos.length} proyecto${state.proyectos.length!==1?'s':''} activo${state.proyectos.length!==1?'s':''}`;

  grid.innerHTML = state.proyectos.map(p=>{
    const pt   = state.tareas.filter(t=>t.proyectoId===p.id);
    const done = pt.filter(t=>t.estado==='finalizada').length;
    const pct  = pt.length ? Math.round(done/pt.length*100) : 0;
    const initLetter = p.nombre[0].toUpperCase();
    return `<div class="proy-card" style="--card-accent:${p.color}">
      <div class="proy-top">
        <div class="proy-badge" style="background:${p.color}22;color:${p.color};border:1px solid ${p.color}33">
          ${initLetter}
        </div>
        <div class="proy-actions">
          <button class="proy-act-btn" onclick="editProyecto('${p.id}')" title="Editar">
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M8.5 2.5l2 2L4 11H2v-2L8.5 2.5z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>
          </button>
          <button class="proy-act-btn del" onclick="deleteProyecto('${p.id}')" title="Eliminar">
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M2 2l9 9M11 2L2 11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
          </button>
        </div>
      </div>
      <div class="proy-name">${esc(p.nombre)}</div>
      <div class="proy-desc">${esc(p.descripcion||'Sin descripción')}</div>
      <div class="proy-footer">
        <span class="proy-meta-tag">${pt.length} tarea${pt.length!==1?'s':''}</span>
        ${p.fechaInicio?`<span class="proy-meta-tag">${p.fechaInicio}</span>`:''}
      </div>
      <div class="proy-prog-wrap">
        <div class="proy-prog-labels">
          <span>Progreso</span><span>${pct}%</span>
        </div>
        <div class="proy-prog-bar">
          <div class="proy-prog-fill" style="width:${pct}%"></div>
        </div>
      </div>
    </div>`;
  }).join('');
}

function editProyecto(id){
  const p=state.proyectos.find(x=>x.id===id);
  if(p) openModal('proyecto',p);
}
function deleteProyecto(id){
  if(!confirm('¿Eliminar este proyecto y sus tareas?')) return;
  state.proyectos=state.proyectos.filter(p=>p.id!==id);
  state.tareas=state.tareas.filter(t=>t.proyectoId!==id);
  saveState(); renderAll(); toast('Proyecto eliminado');
}

// ── KANBAN ────────────────────────────────────────
function renderKanban(){
  const fp = document.getElementById('filterProyecto').value;
  const fm = document.getElementById('filterMiembro').value;
  const filtered = state.tareas.filter(t=>{
    if(fp && t.proyectoId!==fp) return false;
    if(fm && t.asignadoA!==fm)  return false;
    return true;
  });

  ['pendiente','proceso','finalizada'].forEach(estado=>{
    const body  = document.getElementById('body-'+estado);
    const count = document.getElementById('count-'+estado);
    const lista = filtered.filter(t=>t.estado===estado);
    count.textContent = lista.length;

    if(!lista.length){
      body.innerHTML='<div class="lane-empty-msg">Sin tareas aquí.<br>Arrastra una tarjeta o créa una.</div>';
      return;
    }
    body.innerHTML = lista.map(t=>{
      const proy    = state.proyectos.find(p=>p.id===t.proyectoId);
      const miembro = state.equipo.find(m=>m.id===t.asignadoA);
      return `<div class="task-card" draggable="true"
          ondragstart="dragStart(event,'${t.id}')"
          ondragend="dragEnd(event)">
        <div class="task-title-row">
          <span class="task-title">${esc(t.titulo)}</span>
          <div class="task-card-actions">
            <button class="task-micro-btn" onclick="editTarea('${t.id}')" title="Editar">
              <svg width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M7 1.5l2.5 2.5L3 10.5H.5V8L7 1.5z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>
            </button>
            <button class="task-micro-btn del" onclick="deleteTarea('${t.id}')" title="Eliminar">
              <svg width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M1 1l9 9M10 1L1 10" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
            </button>
          </div>
        </div>
        ${t.descripcion?`<div class="task-desc-txt">${esc(t.descripcion)}</div>`:''}
        <div class="task-tags">
          ${proy?`<span class="task-proy-tag" style="background:${proy.color}18;color:${proy.color}">◈ ${esc(proy.nombre)}</span>`:'<span></span>'}
          ${miembro?`<span class="task-who">${esc(miembro.nombre)}</span>`:''}
        </div>
      </div>`;
    }).join('');
  });
}

function editTarea(id){
  const t=state.tareas.find(x=>x.id===id);
  if(t) openModal('tarea',t);
}
function deleteTarea(id){
  state.tareas=state.tareas.filter(t=>t.id!==id);
  saveState(); renderAll(); toast('Tarea eliminada');
}

// ── DRAG & DROP ───────────────────────────────────
let dragId=null;
function dragStart(e,id){ dragId=id; e.target.classList.add('dragging'); e.dataTransfer.effectAllowed='move'; }
function dragEnd(e){ e.target.classList.remove('dragging'); dragId=null; }
function allowDrop(e){ e.preventDefault(); }
function drop(e,estado){
  e.preventDefault();
  if(!dragId) return;
  const t=state.tareas.find(t=>t.id===dragId);
  if(t&&t.estado!==estado){ t.estado=estado; saveState(); renderAll(); toast('Estado actualizado ✓'); }
}

// ── EQUIPO ────────────────────────────────────────
function renderEquipo(){
  const grid  = document.getElementById('equipo-grid');
  const empty = document.getElementById('empty-equipo');

  if(!state.equipo.length){
    grid.innerHTML='';
    empty.classList.add('show');
    return;
  }
  empty.classList.remove('show');

  grid.innerHTML = state.equipo.map((m,i)=>{
    const g      = AVA_GRADIENTS[i%AVA_GRADIENTS.length];
    const tasks  = state.tareas.filter(t=>t.asignadoA===m.id).length;
    const done   = state.tareas.filter(t=>t.asignadoA===m.id&&t.estado==='finalizada').length;
    const inits  = m.nombre.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
    return `<div class="miembro-card">
      <button class="miembro-del" onclick="deleteMiembro('${m.id}')" title="Eliminar">
        <svg width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M1 1l9 9M10 1L1 10" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
      </button>
      <div class="miembro-ava-wrap">
        <div class="miembro-ava" style="background:linear-gradient(135deg,${g[0]},${g[1]})">${inits}</div>
        <div class="miembro-online"></div>
      </div>
      <div class="miembro-name">${esc(m.nombre)}</div>
      <div class="miembro-role">${esc(m.rol||'Developer')}</div>
      <div class="miembro-stats">
        <div class="m-stat"><div class="m-stat-n">${tasks}</div><div class="m-stat-l">Tareas</div></div>
        <div class="m-stat"><div class="m-stat-n">${done}</div><div class="m-stat-l">Hechas</div></div>
      </div>
    </div>`;
  }).join('');
}

function deleteMiembro(id){
  if(!confirm('¿Eliminar este miembro?')) return;
  state.equipo=state.equipo.filter(m=>m.id!==id);
  state.tareas.forEach(t=>{ if(t.asignadoA===id) t.asignadoA=''; });
  saveState(); renderAll(); toast('Miembro eliminado');
}

// ── FILTERS ───────────────────────────────────────
function updateFilters(){
  const fp=document.getElementById('filterProyecto');
  const fm=document.getElementById('filterMiembro');
  const cp=fp.value, cm=fm.value;
  fp.innerHTML='<option value="">Todos los proyectos</option>'+
    state.proyectos.map(p=>`<option value="${p.id}" ${cp===p.id?'selected':''}>${esc(p.nombre)}</option>`).join('');
  fm.innerHTML='<option value="">Todos los miembros</option>'+
    state.equipo.map(m=>`<option value="${m.id}" ${cm===m.id?'selected':''}>${esc(m.nombre)}</option>`).join('');
}

// ── SEARCH ────────────────────────────────────────
function handleSearch(){
  const q=document.getElementById('searchInput').value.toLowerCase().trim();
  if(!q){ renderAll(); return; }
  const grid=document.getElementById('proyectos-grid');
  const hits=state.proyectos.filter(p=>p.nombre.toLowerCase().includes(q)||p.descripcion?.toLowerCase().includes(q));
  if(currentView!=='proyectos') return;
  if(!hits.length){ grid.innerHTML='<div style="color:var(--text-3);font-size:.84rem;padding:20px">Sin resultados</div>'; return; }
  // trigger render with filter hint — simplest: re-render all then re-filter
  renderProyectos();
}

// ── VIEWS ─────────────────────────────────────────
function switchView(view,btn){
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(b=>b.classList.remove('active'));
  document.getElementById('view-'+view).classList.add('active');
  btn.classList.add('active');
  currentView=view;
  document.getElementById('pageTitle').textContent=VIEW_CONFIG[view].title;
  wireBtn(view);
  if(window.innerWidth<=900) document.getElementById('sidebar').classList.remove('open');
}

function switchViewById(view){
  const btn=document.querySelector(`[data-view="${view}"]`);
  if(btn) switchView(view,btn);
}

function wireBtn(view){
  const btn=document.getElementById('mainActionBtn');
  const cfg=VIEW_CONFIG[view];
  btn.childNodes[btn.childNodes.length-1].textContent=' '+cfg.btn;
  btn.onclick=()=>openModal(cfg.type);
}

function toggleSidebar(){
  document.getElementById('sidebar').classList.toggle('open');
}

// ── MODAL ─────────────────────────────────────────
function openModal(type,data=null){
  const overlay = document.getElementById('modalBackdrop');
  const title   = document.getElementById('modalTitle');
  const body    = document.getElementById('modalBody');

  if(type==='proyecto'){
    title.textContent = data?'Editar proyecto':'Nuevo proyecto';
    const ca = data?.color||COLORS[0];
    body.innerHTML=`
      <div class="form-group">
        <label class="form-label">Nombre *</label>
        <input class="form-input" id="f-nom" type="text" placeholder="Ej. Sistema de ventas" value="${esc(data?.nombre||'')}" maxlength="60" autocomplete="off"/>
      </div>
      <div class="form-group">
        <label class="form-label">Descripción</label>
        <textarea class="form-textarea" id="f-desc" placeholder="Describe el objetivo del proyecto...">${esc(data?.descripcion||'')}</textarea>
      </div>
      <div class="form-group">
        <label class="form-label">Fecha de inicio</label>
        <input class="form-input" id="f-fecha" type="date" value="${data?.fechaInicio||''}"/>
      </div>
      <div class="form-group">
        <label class="form-label">Color del proyecto</label>
        <div class="color-row">${COLORS.map(c=>`<div class="color-swatch${ca===c?' sel':''}" style="background:${c}" data-c="${c}" onclick="pickColor('${c}')"></div>`).join('')}</div>
      </div>
      <div class="form-footer">
        <button class="btn-ghost" onclick="closeModal()">Cancelar</button>
        <button class="btn-save" onclick="saveProyecto('${data?.id||''}')">Guardar proyecto</button>
      </div>`;
  }

  else if(type==='tarea'){
    title.textContent = data?'Editar tarea':'Nueva tarea';
    body.innerHTML=`
      <div class="form-group">
        <label class="form-label">Título *</label>
        <input class="form-input" id="f-tit" type="text" placeholder="Ej. Diseñar base de datos" value="${esc(data?.titulo||'')}" maxlength="80" autocomplete="off"/>
      </div>
      <div class="form-group">
        <label class="form-label">Descripción</label>
        <textarea class="form-textarea" id="f-tdesc" placeholder="Detalla lo que debe hacerse...">${esc(data?.descripcion||'')}</textarea>
      </div>
      <div class="form-group">
        <label class="form-label">Proyecto</label>
        <select class="form-select" id="f-proy">
          <option value="">— Sin proyecto —</option>
          ${state.proyectos.map(p=>`<option value="${p.id}" ${data?.proyectoId===p.id?'selected':''}>${esc(p.nombre)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Asignar a</label>
        <select class="form-select" id="f-asig">
          <option value="">— Sin asignar —</option>
          ${state.equipo.map(m=>`<option value="${m.id}" ${data?.asignadoA===m.id?'selected':''}>${esc(m.nombre)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Estado</label>
        <select class="form-select" id="f-est">
          <option value="pendiente"  ${(!data||data.estado==='pendiente') ?'selected':''}>Pendiente</option>
          <option value="proceso"    ${data?.estado==='proceso'           ?'selected':''}>En proceso</option>
          <option value="finalizada" ${data?.estado==='finalizada'        ?'selected':''}>Finalizada</option>
        </select>
      </div>
      <div class="form-footer">
        <button class="btn-ghost" onclick="closeModal()">Cancelar</button>
        <button class="btn-save" onclick="saveTarea('${data?.id||''}')">Guardar tarea</button>
      </div>`;
  }

  else if(type==='miembro'){
    title.textContent='Nuevo miembro';
    body.innerHTML=`
      <div class="form-group">
        <label class="form-label">Nombre completo *</label>
        <input class="form-input" id="f-mnom" type="text" placeholder="Ej. Ana García" maxlength="60" autocomplete="off"/>
      </div>
      <div class="form-group">
        <label class="form-label">Rol</label>
        <select class="form-select" id="f-mrol">
          <option>Frontend Developer</option>
          <option>Backend Developer</option>
          <option>Fullstack Developer</option>
          <option>QA Engineer</option>
          <option>UI/UX Designer</option>
          <option>Project Manager</option>
          <option>DevOps Engineer</option>
          <option>Data Analyst</option>
        </select>
      </div>
      <div class="form-footer">
        <button class="btn-ghost" onclick="closeModal()">Cancelar</button>
        <button class="btn-save" onclick="saveMiembro()">Agregar miembro</button>
      </div>`;
  }

  overlay.classList.add('open');
  setTimeout(()=>{ const f=body.querySelector('input,textarea'); if(f) f.focus(); },80);
}

function closeModal(){
  document.getElementById('modalBackdrop').classList.remove('open');
}

function pickColor(c){
  document.querySelectorAll('.color-swatch').forEach(el=>el.classList.toggle('sel',el.dataset.c===c));
}

// ── SAVE ─────────────────────────────────────────
function saveProyecto(editId){
  const nombre=document.getElementById('f-nom')?.value.trim();
  if(!nombre){ shake('f-nom'); return; }
  const sel=document.querySelector('.color-swatch.sel');
  const color=sel?sel.dataset.c:COLORS[0];
  const desc=document.getElementById('f-desc')?.value.trim();
  const fecha=document.getElementById('f-fecha')?.value;
  if(editId){
    const p=state.proyectos.find(x=>x.id===editId);
    if(p) Object.assign(p,{nombre,descripcion:desc,fechaInicio:fecha,color});
    toast('Proyecto actualizado ✓');
  } else {
    state.proyectos.push({id:uid(),nombre,descripcion:desc,fechaInicio:fecha,color,createdAt:Date.now()});
    toast('Proyecto creado ✓');
  }
  saveState(); closeModal(); renderAll();
}

function saveTarea(editId){
  const titulo=document.getElementById('f-tit')?.value.trim();
  if(!titulo){ shake('f-tit'); return; }
  const desc=document.getElementById('f-tdesc')?.value.trim();
  const proyectoId=document.getElementById('f-proy')?.value;
  const asignadoA=document.getElementById('f-asig')?.value;
  const estado=document.getElementById('f-est')?.value||'pendiente';
  if(editId){
    const t=state.tareas.find(x=>x.id===editId);
    if(t) Object.assign(t,{titulo,descripcion:desc,proyectoId,asignadoA,estado});
    toast('Tarea actualizada ✓');
  } else {
    state.tareas.push({id:uid(),titulo,descripcion:desc,proyectoId,asignadoA,estado,createdAt:Date.now()});
    toast('Tarea creada ✓');
  }
  saveState(); closeModal(); renderAll();
}

function saveMiembro(){
  const nombre=document.getElementById('f-mnom')?.value.trim();
  if(!nombre){ shake('f-mnom'); return; }
  const rol=document.getElementById('f-mrol')?.value;
  state.equipo.push({id:uid(),nombre,rol,createdAt:Date.now()});
  saveState(); closeModal(); renderAll(); toast('Miembro agregado ✓');
}

// ── UTILS ─────────────────────────────────────────
function uid(){ return Math.random().toString(36).slice(2,9)+Date.now().toString(36); }

function esc(s){
  if(!s) return '';
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function toast(msg){
  const el=document.getElementById('toast');
  el.textContent=msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t=setTimeout(()=>el.classList.remove('show'),2600);
}

function shake(id){
  const el=document.getElementById(id);
  if(!el) return;
  el.style.borderColor='var(--red)';
  el.focus();
  setTimeout(()=>el.style.borderColor='',1600);
}

document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeModal(); });

// ── START ─────────────────────────────────────────
init();
