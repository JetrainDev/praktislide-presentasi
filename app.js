/* Praktislide.Presentasi — vanilla HTML/CSS/JS + Supabase */
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
const uid=()=>crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const config=window.PRAKTISLIDE_CONFIG||{};
const hasSupabase=!!(config.supabaseUrl&&config.supabaseAnonKey&&window.supabase);
const sb=hasSupabase?window.supabase.createClient(config.supabaseUrl,config.supabaseAnonKey):null;
const STORE="praktislide.v1";
let state={page:"home",tab:"projects",projects:[],assets:[],project:null,slideIndex:0,panel:"background",undo:[],redo:[],modal:null,uploadTarget:null,dragIndex:null};
const defaultSlide=()=>({id:uid(),background:{type:"color",value:"#e4fbe8"},layout:"title",title:"Judul Presentasi",body:"Tuliskan isi presentasi di sini.",image:null,ornament:"none",slots:[]});
function toast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400)}
function persistLocal(){localStorage.setItem(STORE,JSON.stringify({projects:state.projects,assets:state.assets}))}
async function init(){
 if(sb){try{let {data:{session}}=await sb.auth.getSession();if(!session){const r=await sb.auth.signInAnonymously();if(r.error)throw r.error}$("#sync-state").textContent="Terhubung ke Supabase";}catch(e){$("#sync-state").textContent="Mode lokal";console.warn(e)}}
 await loadData();
 const sharedId=new URLSearchParams(location.search).get("project");
 if(sharedId){
  let shared=state.projects.find(x=>x.id===sharedId);
  if(!shared&&sb){try{const {data,error}=await sb.from("projects").select("*").eq("id",sharedId).eq("is_public",true).single();if(!error&&data)shared={id:data.id,title:data.title,slides:data.data?.slides||[defaultSlide()],updatedAt:data.updated_at,public:true}}catch(e){console.warn(e)}}
  if(shared){state.project=shared;state.page="editor";state.slideIndex=0;}
 }
 render();
}
async function loadData(){
 if(sb){try{
  const [{data:projects,error:pErr},{data:assets,error:aErr}]=await Promise.all([sb.from("projects").select("*").order("updated_at",{ascending:false}),sb.from("assets").select("*").order("created_at",{ascending:false})]);
  if(pErr)throw pErr;if(aErr)throw aErr;
  state.projects=(projects||[]).map(p=>({id:p.id,title:p.title,slides:p.data?.slides||[defaultSlide()],updatedAt:p.updated_at,public:p.is_public}));
  state.assets=(assets||[]).map(a=>({id:a.id,name:a.name,url:a.public_url||a.url,storagePath:a.storage_path}));
  return;
 }catch(e){console.warn("Supabase load:",e);toast("Supabase belum siap — memakai penyimpanan lokal")}}
 try{const d=JSON.parse(localStorage.getItem(STORE)||"{}");state.projects=d.projects||[];state.assets=d.assets||[]}catch{state.projects=[];state.assets=[]}
}
async function saveProject(project){
 project.updatedAt=new Date().toISOString();
 if(sb){try{
  const {data:{session}}=await sb.auth.getSession();if(!session)throw Error("Belum login");
  const payload={id:project.id,owner_id:session.user.id,title:project.title,data:{slides:project.slides},updated_at:project.updatedAt};
  const {error}=await sb.from("projects").upsert(payload);if(error)throw error;
 }catch(e){console.warn(e);persistLocal();toast("Gagal sinkron. Salinan lokal disimpan.");return}}
 persistLocal();
}
async function uploadAsset(file){
 if(!file.type.startsWith("image/"))return toast("Pilih file gambar.");
 if(sb){try{
  const {data:{session}}=await sb.auth.getSession();const path=`${session.user.id}/${uid()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;
  const {error}=await sb.storage.from("praktislide-assets").upload(path,file,{upsert:false});if(error)throw error;
  const {data:pub}=sb.storage.from("praktislide-assets").getPublicUrl(path);
  const {data,error:e2}=await sb.from("assets").insert({owner_id:session.user.id,name:file.name,storage_path:path,public_url:pub.publicUrl}).select().single();if(e2)throw e2;
  const asset={id:data.id,name:data.name,url:data.public_url,storagePath:path};state.assets.unshift(asset);return asset;
 }catch(e){console.warn(e);toast("Upload Supabase gagal: "+e.message)}}
 const dataUrl=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)});
 const asset={id:uid(),name:file.name,url:dataUrl};state.assets.unshift(asset);persistLocal();return asset;
}
async function deleteAsset(id){
 const a=state.assets.find(x=>x.id===id);if(!a)return;
 if(sb&&a.storagePath){try{await sb.storage.from("praktislide-assets").remove([a.storagePath]);await sb.from("assets").delete().eq("id",id)}catch(e){toast("Gagal menghapus dari Supabase");return}}
 state.assets=state.assets.filter(x=>x.id!==id);persistLocal();render();
}
function newProject(){const p={id:uid(),title:"Presentasi tanpa judul",slides:[defaultSlide()],updatedAt:new Date().toISOString()};state.projects.unshift(p);state.project=p;state.slideIndex=0;state.undo=[];state.redo=[];state.page="editor";saveProject(p);render()}
function openProject(id){state.project=state.projects.find(p=>p.id===id);if(!state.project)return;state.slideIndex=0;state.undo=[];state.redo=[];state.page="editor";render()}
function currentSlide(){return state.project?.slides[state.slideIndex]}
function snapshot(){if(!state.project)return;state.undo.push(JSON.stringify(state.project));if(state.undo.length>40)state.undo.shift();state.redo=[]}
function mutate(fn){if(!state.project)return;snapshot();fn(currentSlide());saveProject(state.project);renderEditor()}
function undo(){if(!state.undo.length)return;state.redo.push(JSON.stringify(state.project));state.project=JSON.parse(state.undo.pop());replaceProject();renderEditor()}
function redo(){if(!state.redo.length)return;state.undo.push(JSON.stringify(state.project));state.project=JSON.parse(state.redo.pop());replaceProject();renderEditor()}
function replaceProject(){const i=state.projects.findIndex(p=>p.id===state.project.id);if(i>=0)state.projects[i]=state.project;saveProject(state.project)}
function render(){
 const view=$("#view");
 if(state.page==="editor"){renderEditor();return}
 if(state.tab==="uploads"){view.innerHTML=renderUploads();return}
 if(state.tab==="account"||state.tab==="settings"){view.innerHTML=`<section class="page"><div class="account-placeholder"><div style="font-size:42px">⚙</div><h2>${state.tab==="account"?"Akun":"Pengaturan"}</h2><p>Bagian ini akan disiapkan pada pengembangan berikutnya.</p></div>${nav()}</section>`;return}
 view.innerHTML=`<section class="page">
  <section class="hero"><div><h1>Praktislide.Presentasi</h1><p>Buat presentasi dengan cara yang lebih praktis.</p></div><div class="hero-art"><span>🏔️</span><span>🐧</span><span>🦌</span><span>❄️</span></div></section>
  <div class="section-head"><div><h2>Proyek</h2><span class="subtle">Lanjutkan presentasi yang pernah kamu buat</span></div></div>
  <div class="project-grid"><button class="create-card" data-action="new"><b>＋</b><span>Buat</span></button>
  ${state.projects.map(p=>`<article class="project-card" data-open="${p.id}"><div class="project-preview">${p.slides?.[0]?.background?.type==="image"&&p.slides[0].background.value?`<img src="${p.slides[0].background.value}">`:`<div class="preview-empty">▤</div>`}</div><div class="project-meta"><strong>${esc(p.title||"Tanpa judul")}</strong><button class="more" data-menu="${p.id}" aria-label="Menu">⋮</button></div></article>`).join("")}
  </div>${state.projects.length===0?`<p class="subtle" style="margin-top:14px">Belum ada proyek. Tekan tombol Buat untuk memulai.</p>`:""}
 </section>${nav()}`;
}
function nav(){return `<nav class="bottom-nav">
 <button class="nav-item ${state.tab==="projects"?"active":""}" data-tab="projects"><span class="nav-icon">▣</span>Proyek</button>
 <button class="nav-item ${state.tab==="uploads"?"active":""}" data-tab="uploads"><span class="nav-icon">▧</span>Unggahan</button>
 <button class="nav-item ${state.tab==="account"?"active":""}" data-tab="account"><span class="nav-icon">♙</span>Akun</button>
 <button class="nav-item ${state.tab==="settings"?"active":""}" data-tab="settings"><span class="nav-icon">⚙</span>Pengaturan</button>
 </nav>`}
function renderUploads(){return `<section class="page"><div class="section-head"><div><h2>Unggahan</h2><span class="subtle">Gambar yang dapat digunakan kembali di setiap proyek</span></div><button class="primary" data-action="upload">＋ Unggah</button></div><div class="asset-grid"><button class="upload-tile" data-action="upload"><span style="font-size:38px">＋</span><span>Tambah gambar</span></button>${state.assets.map(a=>`<article class="asset-card"><img src="${a.url}" alt=""><footer><span title="${esc(a.name)}">${esc(a.name.length>18?a.name.slice(0,18)+"…":a.name)}</span><button class="secondary danger" data-delete-asset="${a.id}">Hapus</button></footer></article>`).join("")}</div>${state.assets.length===0?`<p class="subtle" style="margin-top:16px">Belum ada gambar yang diunggah.</p>`:""}</section>${nav()}`}
function renderEditor(){
 const p=state.project,s=currentSlide();if(!p||!s){state.page="home";return render()}
 $("#view").innerHTML=`<section class="editor">
  <header class="editor-top"><button class="back-btn" data-action="home" title="Kembali">←</button><input class="title-input" id="project-title" value="${esc(p.title)}" aria-label="Judul proyek"><div class="editor-tools"><button class="tool-btn" data-action="undo" title="Urungkan">↶</button><button class="tool-btn" data-action="redo" title="Ulangi">↷</button><button class="tool-btn" data-action="fullscreen" title="Perbesar">⛶</button><button class="primary" data-action="preview">Simpan</button></div></header>
  <div class="stage-wrap"><div class="slide-canvas" id="slide-canvas">${slideMarkup(s)}</div></div>
  <div class="slide-strip">${p.slides.map((sl,i)=>`<div class="slide-thumb ${i===state.slideIndex?"active":""}" draggable="true" data-slide="${i}"><div class="thumb-inner" style="${thumbStyle(sl)}"><strong>${esc(sl.title||"Slide")}</strong></div><b>${i+1}</b><div class="slide-thumb-actions"><button data-remove-slide="${i}" title="Hapus">×</button></div></div>`).join("")}<button class="add-slide" data-action="add-slide">＋</button></div>
  <section class="editor-panel"><div class="panel-tabs"><button class="panel-tab ${state.panel==="background"?"active":""}" data-panel="background">▧ Background</button><button class="panel-tab ${state.panel==="ornament"?"active":""}" data-panel="ornament">✣ Ornamen</button><button class="panel-tab ${state.panel==="text"?"active":""}" data-panel="text">☰ Teks</button></div><div class="panel-body">${panelMarkup(s)}</div></section>
 </section>`;
 bindEditor();
}
function thumbStyle(s){if(s.background?.type==="image")return `background-image:url('${s.background.value}');background-size:cover`;return `background:${s.background?.value||"#fff"}`}
function slideMarkup(s){let bg=s.background?.type==="image"?`background-image:url('${s.background.value}')`:`background:${s.background?.value||"#fff"}`;
 const content=`<div class="slide-content ${s.layout==="split"?"layout-split":""}"><h2>${esc(s.title||"")}</h2><p>${esc(s.body||"")}</p>${s.image?`<img class="slide-image" src="${s.image}">`:""}</div>`;
 let slots=(s.slots||[]).map((x,i)=>`<button class="ornament-slot" data-slot="${i}" style="left:${x.x}%;top:${x.y}%;width:${x.w}%;height:${x.h}%">${x.src?`<img src="${x.src}">`:`<span>＋</span>`}</button>`).join("");
 return `<div class="slide-bg" style="${bg}"></div>${content}${slots}`;
}
function panelMarkup(s){
 if(state.panel==="background")return `<button class="panel-action" data-action="upload-background">＋<br>Upload background</button>${["#e4fbe8","#eaf2ff","#fff1e7","#f4eaff","#ffffff","#171717"].map(c=>`<button class="choice ${s.background?.value===c?"active":""}" data-bg="${c}"><div class="choice-preview" style="background:${c}"></div><small>${c==="#171717"?"Gelap":c==="#fff"?"Putih":"Warna"}</small></button>`).join("")}<button class="panel-action" data-action="clear-background">Hapus background</button>`;
 if(state.panel==="ornament")return `<button class="choice ${s.ornament==="none"?"active":""}" data-ornament="none"><div class="choice-preview">Kosong</div><small>Tanpa ornamen</small></button>${[{id:"corners",name:"Sudut",slots:[{x:2,y:3,w:18,h:28},{x:80,y:67,w:18,h:28}]},{id:"three",name:"Tiga foto",slots:[{x:5,y:8,w:25,h:30},{x:37,y:8,w:25,h:30},{x:69,y:8,w:25,h:30}]},{id:"side",name:"Samping",slots:[{x:4,y:15,w:25,h:65},{x:71,y:15,w:25,h:65}]},{id:"collage",name:"Kolase",slots:[{x:5,y:5,w:25,h:28},{x:35,y:5,w:25,h:28},{x:65,y:5,w:30,h:28},{x:5,y:65,w:25,h:28},{x:65,y:65,w:30,h:28}]}].map(o=>`<button class="choice ${s.ornament===o.id?"active":""}" data-ornament="${o.id}"><div class="choice-preview">▧ ▧</div><small>${o.name}</small></button>`).join("")}<span class="subtle">Pilih ornamen, lalu tekan + pada slot di kanvas untuk memasukkan gambar.</span>`;
 return `<div class="field"><label>MODEL TEKS</label><select id="text-layout"><option value="title" ${s.layout==="title"?"selected":""}>Judul dan isi</option><option value="split" ${s.layout==="split"?"selected":""}>Teks + gambar</option></select></div><div class="field" style="flex:1"><label>JUDUL</label><input id="slide-title" value="${esc(s.title)}" placeholder="Judul slide"></div><div class="field" style="flex:1"><label>ISI</label><textarea id="slide-body" placeholder="Isi presentasi">${esc(s.body)}</textarea></div><button class="panel-action" data-action="upload-slide-image">＋ Tambah gambar</button>${s.image?`<button class="panel-action" data-action="remove-slide-image">Hapus gambar</button>`:""}`;
}
function bindEditor(){
 $("#project-title").addEventListener("change",e=>{state.project.title=e.target.value.trim()||"Tanpa judul";saveProject(state.project)});
 $("#slide-title")?.addEventListener("input",e=>{currentSlide().title=e.target.value;updateCanvasOnly()});
 $("#slide-body")?.addEventListener("input",e=>{currentSlide().body=e.target.value;updateCanvasOnly()});
 $("#text-layout")?.addEventListener("change",e=>mutate(s=>s.layout=e.target.value));
 $$("[data-action]").forEach(b=>b.addEventListener("click",()=>action(b.dataset.action)));
 $$("[data-panel]").forEach(b=>b.addEventListener("click",()=>{state.panel=b.dataset.panel;renderEditor()}));
 $$("[data-bg]").forEach(b=>b.addEventListener("click",()=>mutate(s=>s.background={type:"color",value:b.dataset.bg})));
 $$("[data-ornament]").forEach(b=>b.addEventListener("click",()=>{const id=b.dataset.ornament;const defs={corners:[{x:2,y:3,w:18,h:28},{x:80,y:67,w:18,h:28}],three:[{x:5,y:8,w:25,h:30},{x:37,y:8,w:25,h:30},{x:69,y:8,w:25,h:30}],side:[{x:4,y:15,w:25,h:65},{x:71,y:15,w:25,h:65}],collage:[{x:5,y:5,w:25,h:28},{x:35,y:5,w:25,h:28},{x:65,y:5,w:30,h:28},{x:5,y:65,w:25,h:28},{x:65,y:65,w:30,h:28}]};mutate(s=>{s.ornament=id;s.slots=(defs[id]||[]).map(x=>({...x,src:null}))})}));
 $$("[data-slot]").forEach(b=>b.addEventListener("click",()=>{state.uploadTarget={kind:"slot",index:+b.dataset.slot};showImagePicker()}));
 $$("[data-slide]").forEach(b=>{b.addEventListener("click",()=>{state.slideIndex=+b.dataset.slide;renderEditor()});b.addEventListener("dragstart",()=>state.dragIndex=+b.dataset.slide);b.addEventListener("dragover",e=>e.preventDefault());b.addEventListener("drop",e=>{e.preventDefault();const from=state.dragIndex,to=+b.dataset.slide;if(from===null||from===to)return;snapshot();const [item]=state.project.slides.splice(from,1);state.project.slides.splice(to,0,item);state.slideIndex=to;state.dragIndex=null;replaceProject();renderEditor()})});
 $$("[data-remove-slide]").forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();if(state.project.slides.length===1)return toast("Minimal harus ada satu slide.");snapshot();state.project.slides.splice(+b.dataset.removeSlide,1);state.slideIndex=Math.min(state.slideIndex,state.project.slides.length-1);replaceProject();renderEditor()}));
}
function updateCanvasOnly(){$("#slide-canvas").innerHTML=slideMarkup(currentSlide())}
function action(a){
 if(a==="home"){state.page="home";state.tab="projects";render()}
 if(a==="new")newProject();
 if(a==="undo")undo();if(a==="redo")redo();
 if(a==="add-slide"){snapshot();state.project.slides.push(defaultSlide());state.slideIndex=state.project.slides.length-1;replaceProject();renderEditor()}
 if(a==="preview")showPreview();
 if(a==="fullscreen"){const el=$("#slide-canvas");if(el.requestFullscreen)el.requestFullscreen()}
 if(a==="upload"||a==="upload-background"||a==="upload-slide-image"){state.uploadTarget={kind:a==="upload-background"?"background":a==="upload-slide-image"?"slide-image":"library"};$("#file-picker").click()}
 if(a==="clear-background")mutate(s=>s.background={type:"color",value:"#ffffff"});
 if(a==="remove-slide-image")mutate(s=>s.image=null);
}
function showImagePicker(){
 state.modal="images";renderModal();
}
function renderModal(){
 let host=$("#modal-host");if(!host){host=document.createElement("div");host.id="modal-host";document.body.append(host)}
 if(state.modal==="images")host.innerHTML=`<div class="modal-backdrop"><div class="modal"><div class="modal-head"><h2>Pilih gambar</h2><button class="close" data-close>×</button></div><button class="secondary" data-action="pick-device">＋ Dari perangkat</button><div class="asset-grid" style="margin-top:14px">${state.assets.map(a=>`<button class="asset-card" data-choose-asset="${a.id}"><img src="${a.url}"><small>${esc(a.name)}</small></button>`).join("")}</div>${state.assets.length?"":"<p class='subtle'>Belum ada gambar. Unggah dari perangkat.</p>"}</div></div>`;
 if(state.modal==="preview")host.innerHTML=previewMarkup();
 $$("[data-close]").forEach(b=>b.onclick=closeModal);
 $$("[data-choose-asset]").forEach(b=>b.onclick=()=>chooseAsset(state.assets.find(a=>a.id===b.dataset.chooseAsset)));
 $$("[data-action='pick-device']").forEach(b=>b.onclick=()=>{$("#file-picker").click()});
}
function chooseAsset(a){if(!a)return;const t=state.uploadTarget;if(t?.kind==="background")mutate(s=>s.background={type:"image",value:a.url});else if(t?.kind==="slide-image")mutate(s=>s.image=a.url);else if(t?.kind==="slot")mutate(s=>{s.slots[t.index].src=a.url});else toast("Gambar tersimpan di Unggahan.");closeModal();state.uploadTarget=null}
function closeModal(){state.modal=null;$("#modal-host")?.remove()}
function showPreview(){state.modal="preview";renderModal()}
function previewMarkup(){return `<div class="modal-backdrop"><div class="modal preview-modal"><div class="modal-head"><h2>Pratinjau presentasi</h2><button class="close" data-close>×</button></div><div class="preview-large" id="preview-large">${slideMarkup(currentSlide())}</div><div class="preview-controls"><button class="secondary" data-action="prev-preview">←</button><span>Slide ${state.slideIndex+1} / ${state.project.slides.length}</span><button class="secondary" data-action="next-preview">→</button><span style="flex:1"></span><button class="secondary" data-action="copy-link">Salin link</button><button class="secondary" data-action="download">Download PDF</button><button class="primary" data-action="save">Simpan</button></div></div></div>`}
async function downloadPdf(){
 const {jsPDF}=window.jspdf||{};if(!jsPDF)return toast("Library PDF belum termuat.");
 const pdf=new jsPDF({orientation:"landscape",unit:"pt",format:[960,540]});
 for(let i=0;i<state.project.slides.length;i++){state.slideIndex=i;renderEditor();await new Promise(r=>setTimeout(r,120));const c=await html2canvas($("#slide-canvas"),{scale:2,useCORS:true,backgroundColor:null});if(i)pdf.addPage([960,540],"landscape");pdf.addImage(c.toDataURL("image/jpeg",.94),"JPEG",0,0,960,540)}
 pdf.save((state.project.title||"presentasi").replace(/[^\w-]+/g,"-")+".pdf");toast("PDF berhasil diunduh.");state.slideIndex=0;renderEditor();
}
async function saveNow(){await saveProject(state.project);toast("Proyek tersimpan di Riwayat.");closeModal();state.page="home";state.tab="projects";render()}
async function copyLink(){if(sb){try{await sb.from("projects").update({is_public:true}).eq("id",state.project.id);const url=location.origin+location.pathname+"?project="+state.project.id;await navigator.clipboard.writeText(url);toast("Link proyek disalin dan dibuka untuk publik.");return}catch(e){console.warn(e)}}await navigator.clipboard.writeText(location.href+"?project="+state.project.id);toast("Link disalin (mode lokal hanya berlaku di perangkat ini).")}
document.addEventListener("click",async e=>{
 const tab=e.target.closest("[data-tab]");if(tab){state.tab=tab.dataset.tab;state.page="home";render();return}
 const open=e.target.closest("[data-open]");if(open&&!e.target.closest("[data-menu]")){openProject(open.dataset.open);return}
 const menu=e.target.closest("[data-menu]");if(menu){e.stopPropagation();const p=state.projects.find(x=>x.id===menu.dataset.menu);const choice=prompt(`Proyek: ${p.title}\nKetik: hapus / download / salin link`);if(choice==="hapus"){if(confirm("Hapus proyek ini?")){state.projects=state.projects.filter(x=>x.id!==p.id);persistLocal();render()}}else if(choice==="download"){openProject(p.id);setTimeout(downloadPdf,100)}else if(choice==="salin link"){state.project=p;copyLink()}return}
 const del=e.target.closest("[data-delete-asset]");if(del){if(confirm("Hapus gambar ini dari Unggahan?"))deleteAsset(del.dataset.deleteAsset);return}
 const act=e.target.closest("[data-action]");
 if(act){
  const name=act.dataset.action;
  // Tombol pada beranda dan halaman Unggahan tidak berada di editor,
  // sehingga harus ditangani oleh event listener global.
  if(!act.closest(".editor") && (name==="new" || name==="upload" || name==="home")){
   e.preventDefault(); action(name); return;
  }
  if(name==="prev-preview"){state.slideIndex=Math.max(0,state.slideIndex-1);renderModal();return}
  if(name==="next-preview"){state.slideIndex=Math.min(state.project.slides.length-1,state.slideIndex+1);renderModal();return}
  if(name==="save"){saveNow();return}
  if(name==="download"){downloadPdf();return}
  if(name==="copy-link"){copyLink();return}
 }
});
$("#file-picker").addEventListener("change",async e=>{
 const files=[...e.target.files];for(const f of files){const asset=await uploadAsset(f);if(asset&&state.uploadTarget?.kind!=="library")chooseAsset(asset)}
 e.target.value="";if(state.uploadTarget?.kind==="library"){state.uploadTarget=null;render();toast("Gambar ditambahkan ke Unggahan.")}
});
window.addEventListener("beforeunload",()=>{if(state.project)persistLocal()});
init();
