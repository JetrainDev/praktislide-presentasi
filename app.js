(() => {
"use strict";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "id-" + Date.now() + Math.random().toString(16).slice(2));
const STORE = "praktislide.presentasi.v2";
const palette = ["#c9e5fb","#e0fff5","#fff2c7","#ffd6e2","#e4d8ff","#d8f1e5","#ffffff","#202b45","#f6d8b5","#cbd5e1"];
const ornamentLayouts = [
  {id:"corners",name:"Empat Sudut",slots:[{x:3,y:4,w:22,h:28},{x:75,y:4,w:22,h:28},{x:3,y:68,w:22,h:28},{x:75,y:68,w:22,h:28}]},
  {id:"frame",name:"Bingkai Foto",slots:[{x:8,y:8,w:84,h:84}]},
  {id:"bottom",name:"Galeri Bawah",slots:[{x:5,y:58,w:27,h:34},{x:36,y:58,w:27,h:34},{x:67,y:58,w:27,h:34}]},
  {id:"diagonal",name:"Diagonal",slots:[{x:4,y:5,w:28,h:35},{x:68,y:60,w:28,h:35}]},
  {id:"side",name:"Sisi Kiri & Kanan",slots:[{x:3,y:12,w:27,h:76},{x:70,y:12,w:27,h:76}]},
  {id:"collage",name:"Kolase",slots:[{x:5,y:5,w:42,h:42},{x:53,y:5,w:42,h:42},{x:5,y:53,w:42,h:42},{x:53,y:53,w:42,h:42}]}
];
const textLayouts = [
 {id:"title-body",name:"Judul & Isi",boxes:[{x:8,y:12,w:84,h:18,role:"title",placeholder:"Tulis judul..."},{x:8,y:36,w:84,h:48,role:"body",placeholder:"Tulis isi teks..."}]},
 {id:"image-left",name:"Foto & Teks",slots:[{x:5,y:15,w:36,h:70}],boxes:[{x:48,y:18,w:45,h:18,role:"title",placeholder:"Tulis judul..."},{x:48,y:40,w:45,h:42,role:"body",placeholder:"Tulis isi teks..."}]},
 {id:"image-right",name:"Teks & Foto",slots:[{x:60,y:15,w:35,h:70}],boxes:[{x:5,y:18,w:50,h:18,role:"title",placeholder:"Tulis judul..."},{x:5,y:40,w:50,h:42,role:"body",placeholder:"Tulis isi teks..."}]},
 {id:"two-columns",name:"Dua Kolom",boxes:[{x:6,y:12,w:88,h:17,role:"title",placeholder:"Tulis judul..."},{x:6,y:36,w:41,h:48,role:"body",placeholder:"Kolom kiri..."},{x:53,y:36,w:41,h:48,role:"body2",placeholder:"Kolom kanan..."}]},
 {id:"quote",name:"Kutipan",boxes:[{x:10,y:20,w:80,h:48,role:"body",placeholder:"Tulis kutipan..."},{x:10,y:73,w:80,h:12,role:"title",placeholder:"Nama / sumber..."}]},
 {id:"top-image",name:"Foto di Atas",slots:[{x:30,y:8,w:40,h:38}],boxes:[{x:8,y:52,w:84,h:15,role:"title",placeholder:"Tulis judul..."},{x:8,y:70,w:84,h:22,role:"body",placeholder:"Tulis isi teks..."}]}
];
let store = readStore(), page = "projects", project = null, slideIndex = 0, activeTab = "background";
let undoStack = [], redoStack = [], pendingPick = null, activeMenu = null, selectedItem = null, sharedReadOnly = false;
function readStore(){try{return JSON.parse(localStorage.getItem(STORE)) || {projects:[],assets:[]}}catch{return {projects:[],assets:[]}}}
function persist(){
  try{localStorage.setItem(STORE,JSON.stringify(store));}
  catch(e){toast("Penyimpanan penuh. Hapus beberapa gambar/proyek atau gunakan gambar lebih kecil.");}
}
function current(){return project.slides[slideIndex]}
function snapshot(){if(!project)return;undoStack.push(JSON.stringify(project));if(undoStack.length>40)undoStack.shift();redoStack=[]}
function update(mutator, rerender=true){snapshot();mutator(current());persist();if(rerender)renderEditor()}
function toast(msg){const n=document.createElement("div");n.className="toast";n.textContent=msg;document.body.append(n);setTimeout(()=>n.remove(),2300)}
function safe(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function setPage(p){page=p;activeMenu=null;render()}
function syncChrome(){
  $("#bottomNav").hidden = page==="editor";
  $("#tools").hidden = page!=="editor";
  $("#backBtn").hidden = page!=="editor";
  $("#projectName").readOnly = page!=="editor" || sharedReadOnly;
  $("#projectName").value = project?.title || "Praktislide.Presentasi";
}
function render(){
  syncChrome();
  if(page==="editor"){renderEditor();return}
  document.body.classList.remove("presentation");
  if(page==="projects")renderProjects();
  else if(page==="uploads")renderUploads();
  else if(page==="account")$("#app").innerHTML=`<section class="page"><h2>Akun</h2><p>Mode lokal — proyek tersimpan di browser/perangkat ini.</p><p>Untuk akun online dan sinkronisasi lintas perangkat, diperlukan backend dan autentikasi.</p></section>`;
  else $("#app").innerHTML=`<section class="page"><h2>Pengaturan</h2><p>Data proyek saat ini disimpan pada browser ini.</p><button id="backup">Ekspor cadangan data</button><button id="clearAll" class="danger-button">Hapus semua data lokal</button></section>`;
  $$(".bottom-nav [data-tab]").forEach(b=>b.classList.toggle("active",b.dataset.tab===page));
  $("#backup")?.addEventListener("click",backupData);
  $("#clearAll")?.addEventListener("click",()=>confirmModal("Hapus semua data lokal?","Semua proyek dan unggahan pada perangkat ini akan dihapus.",()=>{store={projects:[],assets:[]};persist();render()}));
}
function renderProjects(){
  $("#app").innerHTML=`<section class="page"><div class="hero" role="img" aria-label="Praktislide Presentasi"></div><div class="project-head"><h2>Proyek</h2><button class="create" id="create"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5v38M5 24h38"/></svg><span>Buat</span></button></div><div class="project-grid">${store.projects.length?store.projects.map(p=>`
  <article class="project-card" data-card="${p.id}">
    <button class="project-open" data-open="${p.id}" aria-label="Buka ${safe(p.title||"proyek")}"><div class="project-preview">${previewMarkup(p)}</div><div class="project-caption"><strong>${safe(p.title||"Tanpa judul")}</strong></div></button>
    <button class="more" data-menu="${p.id}" aria-label="Menu proyek" title="Menu proyek"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg></button>
    ${activeMenu===p.id?`<div class="menu"><button data-action="delete" data-id="${p.id}">Hapus</button><button data-action="download" data-id="${p.id}">Download</button><button data-action="share" data-id="${p.id}">Salin link</button></div>`:""}
  </article>`).join(""):`<div class="empty">Belum ada proyek. Tekan tombol Buat untuk memulai presentasi.</div>`}</div></section>`;
  $("#create").onclick=createProject;
  $$("[data-open]").forEach(b=>b.onclick=()=>openProject(b.dataset.open));
  $$("[data-menu]").forEach(b=>b.onclick=e=>{e.stopPropagation();activeMenu=activeMenu===b.dataset.menu?null:b.dataset.menu;renderProjects()});
  $$("[data-action]").forEach(b=>b.onclick=()=>projectAction(b.dataset.action,b.dataset.id));
}
function previewMarkup(p){
  const sl=p.slides?.[0];
  if(!sl)return `<div class="mini-slide"><span>Slide kosong</span></div>`;
  const title=safe(sl.title||p.title||"");
  const body=safe(sl.body||"");
  const firstItem=sl.items?.find(x=>x.type==="image");
  return `<div class="mini-slide" style="${bgStyle(sl.bg)}">${firstItem?`<img class="mini-item" src="${firstItem.src}" alt="">`:""}<strong>${title}</strong><span>${body}</span></div>`;
}
function createProject(){project={id:uid(),title:"Presentasi Baru",slides:[newSlide()]};store.projects.unshift(project);slideIndex=0;undoStack=[];redoStack=[];persist();page="editor";render()}
function newSlide(){return{id:uid(),bg:"#c9e5fb",title:"",body:"",titleStyle:{font:"Hanna",size:42,color:"#202020",align:"left",bold:true},bodyStyle:{font:"Hanna",size:25,color:"#202020",align:"left",bold:false},items:[],ornamentLayout:null,ornamentSlots:[],textLayout:"title-body",textBoxes:[],textLayoutSlots:[]}}
function openProject(id){project=store.projects.find(p=>p.id===id);if(!project)return;slideIndex=0;undoStack=[];redoStack=[];page="editor";render()}
function saveProject(){if(!project)return;const i=store.projects.findIndex(p=>p.id===project.id);if(i<0)store.projects.unshift(project);else store.projects[i]=project;persist()}
function goHome(){if(project)saveProject();project=null;page="projects";activeMenu=null;document.body.classList.remove("presentation");render()}
function renderEditor(){
  if(!project)return goHome();syncChrome();
  const s=current();
  $("#app").innerHTML=`<section class="editor">
    <div class="stage"><div class="canvas" id="canvas" style="${bgStyle(s.bg)}">
      ${renderTextLayout(s)}
      ${s.items.map(itemMarkup).join("")}
      ${ornamentSlotsMarkup(s)}
      <button class="add-marker" id="canvasAdd" title="Tambah elemen">＋</button>
    </div></div>
    <div class="slide-controls"><span>Slide ${slideIndex+1} dari ${project.slides.length}</span><span class="slide-hint">Pilih thumbnail untuk berpindah · Geser untuk mengurutkan</span></div>
    <div class="thumbs" id="thumbs">${project.slides.map((x,i)=>`<div class="thumb-wrap ${i===slideIndex?"active":""}" draggable="true" data-slide-wrap="${i}"><button class="thumb" data-slide="${i}" aria-label="Pilih slide ${i+1}"><span class="thumb-mini" style="${bgStyle(x.bg)}"><b>${safe(x.title||"")}</b>${(x.items||[]).slice(0,5).map(it=>it.type==="image"?`<img src="${it.src}" style="left:${it.x}%;top:${it.y}%;width:${it.w}%;height:${it.h}%">`:`<i style="position:absolute;left:${it.x}%;top:${it.y}%;font-size:10px;color:${it.color||"#555"}">${safe(it.value||"✦")}</i>`).join("")}${ornamentThumbMarkup(x)}<small>${safe(x.body||"")}</small></span><em>${i+1}</em></button>${i===slideIndex&&project.slides.length>1?`<button class="thumb-delete" id="deleteSlide" title="Hapus slide" aria-label="Hapus slide">×</button>`:""}</div>`).join("")}<button class="thumb-add" id="addSlideThumb" title="Tambah slide" aria-label="Tambah slide"><svg viewBox="0 0 24 24"><path d="M12 4v16M4 12h16"/></svg></button></div>
    <div class="gallery ${activeTab}" id="gallery">${galleryMarkup(s)}</div>
    <div class="editor-tabs">${["background","ornament","text"].map((t,i)=>`<button data-editor-tab="${t}" class="${activeTab===t?"active":""}"><b>${['<svg viewBox="0 0 32 32"><rect x="3" y="4" width="26" height="24" rx="2"/><circle cx="22" cy="11" r="3"/><path d="m4 24 8-9 6 6 4-4 6 7"/></svg>','<svg viewBox="0 0 32 32"><path d="M16 3 19 12 29 16 19 20 16 29 12 20 3 16 12 12z"/></svg>','<svg viewBox="0 0 32 32"><path d="M5 8h22M5 16h22M5 24h15"/></svg>'][i]}</b>${["Background","Ornamen","Teks"][i]}</button>`).join("")}</div>
  </section>`;
  fitAllText();
   if(sharedReadOnly){$("#tools").hidden=true;$("#projectName").readOnly=true;$("#app").insertAdjacentHTML("afterbegin",`<div class="slide-controls">Mode hanya melihat · link terkunci</div>`);}
  else bindEditor();
}
function bgStyle(bg){
  const value=String(bg||"#c9e5fb");
  if(value.startsWith("url("))return `background-color:#fff;background-image:${value};background-size:cover;background-position:center;background-repeat:no-repeat`;
  if(value.startsWith("linear-gradient("))return `background:${value}`;
  return `background:${safe(value)}`;
}
function itemMarkup(it){if(it.type==="image")return `<img class="canvas-item" data-item="${it.id}" src="${it.src}" alt="" style="left:${it.x}%;top:${it.y}%;width:${it.w}%;height:${it.h}%">`;return `<div class="canvas-item" data-item="${it.id}" style="left:${it.x}%;top:${it.y}%;width:${it.w}%;height:${it.h}%;--item-size:${it.size||54}px;color:${safe(it.color||"#777")};display:grid;place-items:center">${safe(it.value||"✦")}</div>`}
function getLayout(id){return ornamentLayouts.find(x=>x.id===id)}
function getTextLayout(id){return textLayouts.find(x=>x.id===id)||textLayouts[0]}
function renderTextLayout(sl){
  const layout=getTextLayout(sl.textLayout||"title-body");
  const values=sl.textBoxes||[];
  return layout.boxes.map((box,i)=>{
    const value=values[i]?.value ?? (box.role==="title"?sl.title:box.role==="body"?sl.body:"");
    const size=box.role==="title"? "title" : "body";
    return `<div class="text-layout-box ${size}" data-textbox="${i}" contenteditable="${sharedReadOnly?"false":"true"}" spellcheck="false" data-role="${box.role}" data-placeholder="${box.placeholder}" style="left:${box.x}%;top:${box.y}%;width:${box.w}%;height:${box.h}%;--base-font:${box.role==="title"?42:box.role==="body"?25:22}">${safe(value||"")}</div>`;
  }).join("")+(layout.slots||[]).map((slot,i)=>{const asset=sl.textLayoutSlots?.[i];return `<button class="ornament-slot text-layout-slot ${asset?"filled":""}" data-text-slot="${i}" aria-label="Tambahkan gambar" style="left:${slot.x}%;top:${slot.y}%;width:${slot.w}%;height:${slot.h}%">${asset?`<img src="${asset.src}" alt="">`:"<span>＋</span>"}</button>`}).join("");
}

function ornamentSlotsMarkup(sl){
  if(!sl.ornamentLayout)return "";
  const layout=getLayout(sl.ornamentLayout);if(!layout)return "";
  return layout.slots.map((slot,i)=>{const asset=sl.ornamentSlots?.[i];return `<button class="ornament-slot ${asset?"filled":""}" data-slot="${i}" aria-label="Isi slot ornamen ${i+1}" style="left:${slot.x}%;top:${slot.y}%;width:${slot.w}%;height:${slot.h}%">${asset?`<img src="${asset.src}" alt="">`:`<span>＋</span>`}</button>`}).join("");
}
function ornamentThumbMarkup(sl){
  const layout=getLayout(sl.ornamentLayout);if(!layout)return "";
  return layout.slots.map((slot,i)=>{const a=sl.ornamentSlots?.[i];return `<span class="thumb-slot" style="left:${slot.x}%;top:${slot.y}%;width:${slot.w}%;height:${slot.h}%">${a?`<img src="${a.src}">`:"＋"}</span>`}).join("");
}
function chooseOrnamentSlot(index){
  const existing=current().ornamentSlots?.[index];
  modal(`<h2>Isi slot ornamen ${index+1}</h2><p>Pilih gambar dari gudang gambar atau unggah gambar baru.</p><button id="chooseVault">Pilih dari Unggahan Sebelumnya</button><button id="uploadNew">Upload Baru</button><button class="secondary" id="removeSlot" ${existing?"":"disabled"}>Kosongkan slot</button><button class="secondary" id="cancelSlot">Batal</button>`);
  $("#chooseVault").onclick=()=>showVaultPicker(index);
  $("#uploadNew").onclick=()=>{closeModal();chooseFiles("ornament-slot",index)};
  $("#removeSlot").onclick=()=>{if(!existing)return;update(sl=>{sl.ornamentSlots[index]=null});closeModal()};
  $("#cancelSlot").onclick=closeModal;
}
function showVaultPicker(index){
  const assets=store.assets||[];
  modal(`<h2>Unggahan Sebelumnya</h2><div class="vault-grid">${assets.length?assets.map(a=>`<button class="vault-item" data-vault="${a.id}"><img src="${a.src}" alt=""><small>${safe(a.name)}</small></button>`).join(""):`<p>Belum ada gambar tersimpan. Pilih Upload Baru untuk menambahkan gambar.</p>`}</div><button class="secondary" id="vaultBack">Kembali</button>`);
  $$("[data-vault]").forEach(b=>b.onclick=()=>{const a=assets.find(x=>x.id===b.dataset.vault);if(!a)return;update(sl=>{sl.ornamentSlots=sl.ornamentSlots||[];sl.ornamentSlots[index]={assetId:a.id,src:a.src}});closeModal()});
  $("#vaultBack").onclick=()=>chooseOrnamentSlot(index);
}
function chooseTextSlot(index){
  const existing=current().textLayoutSlots?.[index];
  modal(`<h2>Isi slot gambar</h2><p>Pilih gambar dari unggahan sebelumnya atau unggah gambar baru.</p><button id="chooseTextVault">Pilih dari Unggahan Sebelumnya</button><button id="uploadTextNew">Upload Baru</button><button class="secondary" id="removeTextSlot" ${existing?"":"disabled"}>Kosongkan slot</button><button class="secondary" id="cancelTextSlot">Batal</button>`);
  $("#chooseTextVault").onclick=()=>{
    const assets=store.assets||[];
    modal(`<h2>Unggahan Sebelumnya</h2><div class="vault-grid">${assets.length?assets.map(a=>`<button class="vault-item" data-text-vault="${a.id}"><img src="${a.src}" alt=""><small>${safe(a.name)}</small></button>`).join(""):`<p>Belum ada gambar tersimpan.</p>`}</div><button class="secondary" id="textVaultBack">Kembali</button>`);
    $$("[data-text-vault]").forEach(b=>b.onclick=()=>{const a=assets.find(x=>x.id===b.dataset.textVault);if(a)update(sl=>{sl.textLayoutSlots[index]={assetId:a.id,src:a.src}});closeModal()});
    $("#textVaultBack").onclick=()=>chooseTextSlot(index);
  };
  $("#uploadTextNew").onclick=()=>{closeModal();chooseFiles("text-slot",index)};
  $("#removeTextSlot").onclick=()=>{if(existing)update(sl=>sl.textLayoutSlots[index]=null);closeModal()};
  $("#cancelTextSlot").onclick=closeModal;
}
function galleryMarkup(s){
  if(activeTab==="background")return `<button class="choice upload-choice" id="bgUpload"><div class="mini">＋<br>Unggah</div></button>${(store.assets||[]).map(a=>`<button class="choice asset-choice" data-bg-asset="${a.id}" title="${safe(a.name)}"><img src="${a.src}" alt="${safe(a.name)}"><small>${safe(a.name)}</small></button>`).join("")}${palette.map(c=>`<button class="choice color" data-color="${c}" style="--c:${c}" aria-label="Warna ${c}"></button>`).join("")}<button class="choice" id="bgGradient"><div class="mini">Gradasi</div></button>`;
  if(activeTab==="ornament")return `${ornamentLayouts.map(layout=>`<button class="choice layout-choice" data-layout="${layout.id}"><span class="layout-preview">${layout.slots.map(slot=>`<i style="left:${slot.x}%;top:${slot.y}%;width:${slot.w}%;height:${slot.h}%"></i>`).join("")}</span><small>${layout.name}</small></button>`).join("")}`;
  return `${textLayouts.map(layout=>`<button class="choice layout-choice text-layout-choice ${s.textLayout===layout.id?"selected":""}" data-text-layout="${layout.id}"><span class="layout-preview text-layout-preview">${layout.boxes.map(box=>`<i class="text-preview-box" style="left:${box.x}%;top:${box.y}%;width:${box.w}%;height:${Math.max(12,box.h)}%"></i>`).join("")}${(layout.slots||[]).map(slot=>`<i class="text-preview-slot" style="left:${slot.x}%;top:${slot.y}%;width:${slot.w}%;height:${slot.h}%">＋</i>`).join("")}</span><small>${layout.name}</small></button>`).join("")}`;
}
function syncPresentationControls(){const n=$("#presentationCount");if(n)n.textContent=`${slideIndex+1} / ${project.slides.length}`;const c=$("#canvas");if(c){const s=current();c.style.cssText=bgStyle(s.bg);c.innerHTML=`${renderTextLayout(s)}${(s.items||[]).map(itemMarkup).join("")}${ornamentSlotsMarkup(s)}`;}}
function movePresentation(delta){slideIndex=Math.max(0,Math.min(project.slides.length-1,slideIndex+delta));syncPresentationControls()}
function bindEditor(){
  $("#projectName").onchange=e=>{project.title=e.target.value.trim()||"Tanpa judul";saveProject()};
  $$("[data-slide]").forEach(b=>b.onclick=()=>{slideIndex=+b.dataset.slide;selectedItem=null;renderEditor()});
  $("#addSlideThumb").onclick=addSlide;
  $("#deleteSlide")?.addEventListener("click",deleteSlide);
  $$("[data-editor-tab]").forEach(b=>b.onclick=()=>{activeTab=b.dataset.editorTab;selectedItem=null;renderEditor()});
  $$("[data-slot]").forEach(b=>b.onclick=e=>{e.stopPropagation();chooseOrnamentSlot(+b.dataset.slot)});
  $("#bgUpload")?.addEventListener("click",()=>chooseFiles("background"));
  $$("[data-layout]").forEach(b=>b.onclick=()=>update(sl=>{sl.ornamentLayout=b.dataset.layout;sl.ornamentSlots=getLayout(b.dataset.layout).slots.map(()=>null)}));
  $$("[data-color]").forEach(b=>b.onclick=()=>{update(s=>s.bg=b.dataset.color)});
  $("#bgGradient")?.addEventListener("click",()=>update(s=>s.bg="linear-gradient(135deg,#d9efff,#f6d9ee)"));

  $$("[data-text-layout]").forEach(b=>b.onclick=()=>update(sl=>{
    const layout=getTextLayout(b.dataset.textLayout);
    sl.textLayout=layout.id;
    sl.textBoxes=layout.boxes.map((box,i)=>({value:box.role==="title"?(sl.title||""):box.role==="body"?(sl.body||""):""}));
    sl.textLayoutSlots=(layout.slots||[]).map(()=>null);
  }));
  $$("[data-textbox]").forEach(el=>{
    el.addEventListener("input",()=>{
      const i=+el.dataset.textbox, layout=getTextLayout(current().textLayout);
      current().textBoxes=current().textBoxes||layout.boxes.map(()=>({value:""}));
      current().textBoxes[i]={value:el.innerText};
       fitText(el);
      const role=layout.boxes[i].role;
      if(role==="title")current().title=el.innerText;
      if(role==="body")current().body=el.innerText;
      saveProject();
    });
  });
  $$("[data-text-slot]").forEach(b=>b.onclick=e=>{e.stopPropagation();chooseTextSlot(+b.dataset.textSlot)});
  $$("[data-bg-asset]").forEach(b=>b.onclick=()=>{
     const a=store.assets.find(x=>x.id===b.dataset.bgAsset);
     if(a)update(sl=>{sl.bg=`url("${a.src}")`;});
   });
  $("#ornColor")?.addEventListener("change",e=>{if(selectedItem)update(s=>{let it=s.items.find(x=>x.id===selectedItem);if(it)it.color=e.target.value})});
  $("#ornSize")?.addEventListener("input",e=>{if(selectedItem){const it=current().items.find(x=>x.id===selectedItem);if(it){it.size=+e.target.value;const node=$(`[data-item="${selectedItem}"]`);if(node)node.style.fontSize=it.size+"px";saveProject()}}});
  $("#deleteSelected")?.addEventListener("click",()=>{if(selectedItem)update(s=>s.items=s.items.filter(x=>x.id!==selectedItem));selectedItem=null});
  bindCanvasItems();bindSlideDrag();
}
function fitText(el){
  if(!el)return;
  const canvas=$("#canvas"); if(!canvas)return;
  const role=el.dataset.role||"body";
  const logicalBase=Number(el.dataset.baseFont||el.style.getPropertyValue("--base-font")|| (role==="title"?42:25));
  const scale=canvas.clientWidth/1280;
  const maxPx=Math.max(8,logicalBase*scale);
  const minPx=Math.max(2,Math.min(maxPx,3*scale));
  const cs=getComputedStyle(el);
  const lineHeight=parseFloat(cs.lineHeight)||1.2;
  let lo=minPx,hi=maxPx,best=minPx;
  // Binary search against the actual fixed bounding box. No overflow is permitted.
  for(let n=0;n<16;n++){
    const mid=(lo+hi)/2;
    el.style.fontSize=mid+"px";
    if(el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1){best=mid;lo=mid;}
    else hi=mid;
  }
  el.style.fontSize=best+"px";
  el.style.overflow="hidden";
  el.style.lineHeight="1.15";
}
function applyTextStyles(){
  if(!project)return;
  const s=current();
  $$("[data-textbox]").forEach(el=>{
    const i=+el.dataset.textbox, layout=getTextLayout(s.textLayout||"title-body"), box=layout.boxes[i]||{};
    const role=box.role||"body", style=role==="title"?(s.titleStyle||{}):(s.bodyStyle||{});
    el.style.fontFamily=style.font||"Hanna";
    el.style.color=style.color||"#202020";
    el.style.textAlign=style.align||"left";
    el.style.fontWeight=style.bold?"bold":role==="title"?"700":"normal";
    el.style.fontStyle=style.italic?"italic":"normal";
    el.dataset.baseFont=String(style.size|| (role==="title"?42:role==="body"?25:22));
    fitText(el);
  });
}
function fitAllText(){
  if(!project)return;
  applyTextStyles();
}
function addSlide(){snapshot();project.slides.splice(slideIndex+1,0,newSlide());slideIndex++;saveProject();renderEditor()}
function deleteSlide(){if(project.slides.length===1){toast("Proyek harus memiliki minimal satu slide.");return}confirmModal("Hapus slide ini?","Slide yang dihapus tidak dapat dipulihkan setelah proyek disimpan.",()=>{snapshot();project.slides.splice(slideIndex,1);slideIndex=Math.max(0,slideIndex-1);saveProject();renderEditor()})}
function addOrnament(value){update(s=>s.items.push({id:uid(),type:"ornament",value,x:38,y:28,w:18,h:26,size:54,color:$("#ornColor")?.value||"#777"}));selectedItem=current().items.at(-1).id;bindCanvasItems()}
function bindCanvasItems(){
  $$(".canvas-item").forEach(node=>{
    node.onclick=e=>{e.stopPropagation();selectedItem=node.dataset.item;$$(".canvas-item").forEach(n=>n.classList.toggle("selected",n===node))};
    let start=null;
    node.onpointerdown=e=>{e.preventDefault();selectedItem=node.dataset.item;node.classList.add("selected");start={x:e.clientX,y:e.clientY,left:parseFloat(node.style.left),top:parseFloat(node.style.top)};node.setPointerCapture(e.pointerId)};
    node.onpointermove=e=>{if(!start)return;let canvas=$("#canvas").getBoundingClientRect();let dx=(e.clientX-start.x)/canvas.width*100,dy=(e.clientY-start.y)/canvas.height*100;node.style.left=Math.max(0,Math.min(94,start.left+dx))+"%";node.style.top=Math.max(0,Math.min(90,start.top+dy))+"%"};
    node.onpointerup=()=>{if(!start)return;let it=current().items.find(x=>x.id===node.dataset.item);if(it){it.x=parseFloat(node.style.left);it.y=parseFloat(node.style.top);saveProject()}start=null};
  });
}
function bindSlideDrag(){let dragging=null;$$(".thumb-wrap").forEach(b=>{b.ondragstart=e=>{dragging=+b.dataset.slideWrap;e.dataTransfer.effectAllowed="move"};b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();let to=+b.dataset.slideWrap;if(dragging===null||dragging===to)return;snapshot();let moved=project.slides.splice(dragging,1)[0];project.slides.splice(to,0,moved);slideIndex=to;dragging=null;saveProject();renderEditor()}})}
function chooseFiles(kind,slotIndex=null){pendingPick={kind,slotIndex};$("#picker").multiple=false;$("#picker").click()}
$("#picker").onchange=async e=>{const files=[...e.target.files];for(const file of files){if(!file.type.startsWith("image/"))continue;let src=await new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});let asset={id:uid(),name:file.name,src};store.assets.unshift(asset);if(project){snapshot();const kind=typeof pendingPick==="string"?pendingPick:pendingPick?.kind;if(kind==="background")current().bg=`url("${src}")`;else if(kind==="ornament-slot"){const idx=pendingPick.slotIndex;current().ornamentSlots=current().ornamentSlots||[];current().ornamentSlots[idx]={assetId:asset.id,src}}else if(kind==="text-slot"){const idx=pendingPick.slotIndex;current().textLayoutSlots=current().textLayoutSlots||[];current().textLayoutSlots[idx]={assetId:asset.id,src}}else if(kind==="ornament"||kind==="photo")current().items.push({id:uid(),type:"image",src,x:35,y:25,w:30,h:42});saveProject()}}persist();e.target.value="";renderEditor()};
function renderUploads(){
  $("#app").innerHTML=`<section class="page"><div class="project-head"><h2>Unggahan</h2></div><div class="asset-grid">${store.assets.length?store.assets.map(a=>`<article class="asset-card"><img src="${a.src}" alt="${safe(a.name)}"><small>${safe(a.name)}</small><button class="more" data-asset-menu="${a.id}">⋮</button>${activeMenu===a.id?`<div class="menu"><button data-delete-asset="${a.id}">Hapus</button></div>`:""}</article>`).join(""):`<div class="empty">Belum ada gambar. Unggah gambar saat mengedit proyek, dan gambar akan muncul di sini.</div>`}</div></section>`;
  $$("[data-asset-menu]").forEach(b=>b.onclick=()=>{activeMenu=activeMenu===b.dataset.assetMenu?null:b.dataset.assetMenu;renderUploads()});
  $$("[data-delete-asset]").forEach(b=>b.onclick=()=>confirmModal("Hapus unggahan?","Gambar ini akan dihapus dari galeri unggahan. Gambar yang sudah ditempel di slide tidak otomatis terhapus.",()=>{store.assets=store.assets.filter(a=>a.id!==b.dataset.deleteAsset);persist();activeMenu=null;renderUploads()}));
}
function projectAction(action,id){let p=store.projects.find(x=>x.id===id);if(!p)return;activeMenu=null;if(action==="delete")confirmModal("Yakin untuk menghapus?","Proyek ini dan seluruh slide di dalamnya akan dihapus.",()=>{store.projects=store.projects.filter(x=>x.id!==id);persist();renderProjects()});if(action==="download"){project=p;downloadProjectMenu()}if(action==="share"){project=p;shareModal()}}
function downloadProjectMenu(){modal(`<h2>Download presentasi</h2><p>Pilih format file untuk proyek “${safe(project.title)}”.</p><button id="cardPdf">Download PDF</button><button id="cardPptx">Download PPTX</button><button class="secondary" id="cancelModal">Batal</button>`);$("#cardPdf").onclick=downloadPDF;$("#cardPptx").onclick=downloadPPTX;$("#cancelModal").onclick=closeModal}
function modal(html){const m=$("#modal");m.hidden=false;m.innerHTML=`<div class="modal">${html}</div>`}
function closeModal(){$("#modal").hidden=true}
function confirmModal(title,desc,yes){modal(`<h2>${safe(title)}</h2><p>${safe(desc)}</p><button class="danger" id="confirmYes">Ya, lanjutkan</button><button class="secondary" id="confirmNo">Batal</button>`);$("#confirmYes").onclick=()=>{closeModal();yes()};$("#confirmNo").onclick=closeModal}
function exportModal(){saveProject();modal(`<div class="preview" style="${bgStyle(current().bg)}"><strong>${safe(current().title||project.title)}</strong></div><h2>Ekspor presentasi</h2><button id="saveOnly">Simpan saja</button><button id="exportPdf">Download PDF</button><button id="exportPptx">Download PPTX</button><button id="copyLink">Salin link</button><button class="secondary" id="closeExport">Kembali</button>`);$("#saveOnly").onclick=()=>{saveProject();closeModal();toast("Proyek tersimpan dan kembali ke beranda.");goHome()};$("#exportPdf").onclick=downloadPDF;$("#exportPptx").onclick=downloadPPTX;$("#copyLink").onclick=shareModal;$("#closeExport").onclick=closeModal}
function shareModal(){modal(`<h2>Salin link presentasi</h2><p>Pilih apakah orang lain hanya dapat melihat atau boleh mengedit salinannya.</p><select id="shareMode"><option value="view">Terkunci — hanya melihat</option><option value="edit">Bisa diedit oleh siapa pun yang memiliki link</option></select><button id="copyShare">Salin link</button><button class="secondary" id="cancelShare">Kembali</button>`);$("#copyShare").onclick=async()=>{let mode=$("#shareMode").value;let payload=btoa(unescape(encodeURIComponent(JSON.stringify(project))));let url=location.href.split("?")[0]+"?shared="+encodeURIComponent(payload)+"&mode="+mode;try{await navigator.clipboard.writeText(url);toast("Link disalin. Catatan: link memuat data proyek di URL.");closeModal()}catch{modal(`<h2>Salin link</h2><input id="shareText" value="${safe(url)}"><button id="selectLink">Pilih link</button><button class="secondary" id="cancelShare">Kembali</button>`);$("#selectLink").onclick=()=>{$("#shareText").select();document.execCommand("copy")};$("#cancelShare").onclick=closeModal}};$("#cancelShare").onclick=closeModal}
function exportSlideMarkup(s){
  const layout=getTextLayout(s.textLayout||"title-body");
  const boxes=s.textBoxes||[];
  const text=layout.boxes.map((box,i)=>{
    const value=boxes[i]?.value ?? (box.role==="title"?s.title:box.role==="body"?s.body:"");
    const role=box.role||"body";
    const style=role==="title"?(s.titleStyle||{}):(s.bodyStyle||{});
    const base=style.size||(role==="title"?42:role==="body"?25:22);
    return `<div class="export-text" style="left:${box.x}%;top:${box.y}%;width:${box.w}%;height:${box.h}%;--base:${base};font-family:${safe(style.font||"Arial")};color:${safe(style.color||"#202020")};text-align:${safe(style.align||"left")};font-weight:${style.bold||role==="title"?"700":"400"};font-style:${style.italic?"italic":"normal"}">${safe(value||"")}</div>`;
  }).join("");
  const slots=(layout.slots||[]).map((slot,i)=>{const a=s.textLayoutSlots?.[i];return a?`<img class="export-image" src="${a.src}" style="left:${slot.x}%;top:${slot.y}%;width:${slot.w}%;height:${slot.h}%">`:""}).join("");
  const ornament=(s.ornamentSlots||[]).map((a,i)=>{const q=getLayout(s.ornamentLayout)?.slots[i];return a&&q?`<img class="export-image" src="${a.src}" style="left:${q.x}%;top:${q.y}%;width:${q.w}%;height:${q.h}%">`:""}).join("");
  const items=(s.items||[]).map(it=>it.type==="image"?`<img class="export-image" src="${it.src}" style="left:${it.x}%;top:${it.y}%;width:${it.w}%;height:${it.h}%">`:`<div class="export-item" style="left:${it.x}%;top:${it.y}%;width:${it.w}%;height:${it.h}%;font-size:${it.size||54}px;color:${safe(it.color||"#777")}">${safe(it.value||"✦")}</div>`).join("");
  return `<section class="slide" style="${bgStyle(s.bg)}">${text}${slots}${ornament}${items}</section>`;
}
function downloadPDF(){
  closeModal();saveProject();
  const w=window.open("","_blank");
  if(!w){toast("Izinkan pop-up untuk membuat PDF.");return;}
  const pages=project.slides.map(exportSlideMarkup).join("");
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${safe(project.title)}</title><style>
    @page{size:13.333333in 7.5in;margin:0}
    *{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff}
    .slide{position:relative;width:1280px;height:720px;aspect-ratio:16/9;overflow:hidden;page-break-after:always;break-after:page;background-size:cover;background-position:center;background-repeat:no-repeat;transform-origin:top left}
    .export-text{position:absolute;white-space:pre-wrap;overflow-wrap:anywhere;overflow:hidden;line-height:1.2;padding:4px 7px;font-size:calc(var(--base)*1px)}
    .export-image{position:absolute;object-fit:cover}
    .export-item{position:absolute;display:grid;place-items:center;overflow:hidden}
    @media print{.slide{width:13.333333in;height:7.5in}.export-text{font-size:calc(var(--base)*.0104167in)}}
  </style></head><body>${pages}<script>window.onload=()=>setTimeout(()=>window.print(),700)<\/script></body></html>`);
  w.document.close();
}
async function downloadPPTX(){
  closeModal();toast("Menyiapkan file PPTX…");
  try{
    if(!window.PptxGenJS){
      await new Promise((resolve,reject)=>{
        const script=document.createElement("script");
        script.src="https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js";
        script.onload=resolve;script.onerror=reject;document.head.append(script);
      });
    }
    const pptx=new PptxGenJS();pptx.layout="LAYOUT_WIDE";pptx.author="Praktislide";pptx.subject=project.title;pptx.title=project.title;
    const W=13.333333,H=7.5;
    const addBg=async(slide,bg)=>{
      const value=String(bg||"");
      if(value.startsWith("url(")){
        const src=value.slice(4,-1).replace(/^["']|["']$/g,"");
        slide.addImage({data:src,x:0,y:0,w:W,h:H});
      }else if(value.startsWith("linear-gradient(")){
        slide.background={color:"C9E5FB"};
      }else if(/^#[0-9a-f]{6}$/i.test(value))slide.background={color:value.slice(1)};
      else slide.background={color:"C9E5FB"};
    };
    for(const s of project.slides){
      const sl=pptx.addSlide();await addBg(sl,s.bg);
      const layout=getTextLayout(s.textLayout||"title-body"), boxes=s.textBoxes||[];
      layout.boxes.forEach((box,i)=>{
        const value=boxes[i]?.value ?? (box.role==="title"?s.title:box.role==="body"?s.body:"");
        if(!value)return;
        const role=box.role||"body", style=role==="title"?(s.titleStyle||{}):(s.bodyStyle||{});
        sl.addText(value,{
          x:box.x/100*W,y:box.y/100*H,w:box.w/100*W,h:box.h/100*H,
          fontFace:style.font||"Arial",fontSize:(style.size||(role==="title"?42:role==="body"?25:22))*.75,
          bold:style.bold||role==="title",italic:!!style.italic,
          color:(style.color||"#202020").replace("#",""),align:style.align||"left",
          margin:0.04,breakLine:false,fit:"shrink",valign:"mid"
        });
      });
      (layout.slots||[]).forEach((slot,i)=>{
        const asset=s.textLayoutSlots?.[i];if(asset)sl.addImage({data:asset.src,x:slot.x/100*W,y:slot.y/100*H,w:slot.w/100*W,h:slot.h/100*H,sizingCrop:true});
      });
      (s.ornamentSlots||[]).forEach((asset,i)=>{
        const slot=getLayout(s.ornamentLayout)?.slots[i];if(asset&&slot)sl.addImage({data:asset.src,x:slot.x/100*W,y:slot.y/100*H,w:slot.w/100*W,h:slot.h/100*H,sizingCrop:true});
      });
      (s.items||[]).forEach(it=>{
        if(it.type==="image")sl.addImage({data:it.src,x:it.x/100*W,y:it.y/100*H,w:it.w/100*W,h:it.h/100*H});
        else sl.addText(it.value||"✦",{x:it.x/100*W,y:it.y/100*H,w:it.w/100*W,h:it.h/100*H,fontSize:(it.size||54)*.75,color:(it.color||"#777").replace("#",""),margin:0,fit:"shrink",align:"center",valign:"mid"});
      });
    }
    await pptx.writeFile({fileName:(project.title||"Praktislide")+".pptx"});
    toast("PPTX berhasil dibuat.");
  }catch(e){console.error(e);toast("Ekspor PPTX gagal. Periksa koneksi internet dan ukuran gambar.");}
}
function backupData(){let blob=new Blob([JSON.stringify(store,null,2)],{type:"application/json"});downloadBlob(blob,"praktislide-cadangan.json")}
function downloadBlob(blob,name){let a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1200)}
function undo(){if(!undoStack.length)return;redoStack.push(JSON.stringify(project));project=JSON.parse(undoStack.pop());saveProject();renderEditor()}
function redo(){if(!redoStack.length)return;undoStack.push(JSON.stringify(project));project=JSON.parse(redoStack.pop());saveProject();renderEditor()}
$("#backBtn").onclick=goHome;
$("#topbar").addEventListener("click",e=>{let c=e.target.closest("[data-cmd]")?.dataset.cmd;if(c==="undo")undo();if(c==="redo")redo();if(c==="export")exportModal();if(c==="fullscreen"){document.body.classList.toggle("presentation");if(document.body.classList.contains("presentation")){document.querySelector(".presentation-controls")?.remove();document.body.insertAdjacentHTML("beforeend",`<div class="presentation-controls"><button id="prevPresentation" aria-label="Slide sebelumnya">‹</button><span id="presentationCount"></span><button id="nextPresentation" aria-label="Slide berikutnya">›</button><button id="exitPresentation" aria-label="Keluar layar presentasi">×</button></div>`);syncPresentationControls();$("#prevPresentation").onclick=()=>movePresentation(-1);$("#nextPresentation").onclick=()=>movePresentation(1);$("#exitPresentation").onclick=()=>{document.body.classList.remove("presentation");document.querySelector(".presentation-controls")?.remove()}}else document.querySelector(".presentation-controls")?.remove()}});
$("#bottomNav").addEventListener("click",e=>{let b=e.target.closest("[data-tab]");if(b){activeMenu=null;setPage(b.dataset.tab)}});
$("#modal").addEventListener("click",e=>{if(e.target===$("#modal"))closeModal()});
document.addEventListener("click",e=>{if(activeMenu&&!e.target.closest(".project-card,.asset-card")){activeMenu=null;if(page==="projects")renderProjects();if(page==="uploads")renderUploads()}});
const shared=new URLSearchParams(location.search).get("shared");
if(shared){try{project=JSON.parse(decodeURIComponent(escape(atob(shared))));page="editor";let mode=new URLSearchParams(location.search).get("mode");sharedReadOnly=(mode!=="edit");if(sharedReadOnly)toast("Mode hanya melihat — pengeditan dinonaktifkan.");else toast("Mode edit — perubahan tersimpan sebagai salinan lokal.");}catch{toast("Link proyek tidak valid atau rusak.")}}
render();
})();
