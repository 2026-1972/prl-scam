const DB_NAME="prlscan_local_v1", STORE="records";
let db, currentCompany=null, currentSection=null, currentCenter=null;
const $=s=>document.querySelector(s);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:"id"});req.onsuccess=()=>{db=req.result;resolve()};req.onerror=()=>reject(req.error)})}
function all(){return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function put(x){return new Promise((resolve,reject)=>{const r=db.transaction(STORE,"readwrite").objectStore(STORE).put(x);r.onsuccess=()=>resolve(x);r.onerror=()=>reject(r.error)})}
function del(id){return new Promise((resolve,reject)=>{const r=db.transaction(STORE,"readwrite").objectStore(STORE).delete(id);r.onsuccess=resolve;r.onerror=()=>reject(r.error)})}
async function records(type){return (await all()).filter(x=>x.type===type)}
async function show(view){document.querySelectorAll(".view").forEach(v=>v.classList.add("hidden"));$("#"+view+"View").classList.remove("hidden");document.querySelectorAll(".bottom-nav button").forEach(b=>b.classList.remove("nav-active"));if(view==="home")document.querySelector('[data-home].nav-active')?.classList.add("nav-active");window.scrollTo(0,0);await refresh()}
function card(title,sub,button,action,extra=""){return `<article class="item"><div><h3>${esc(title)}</h3><p>${esc(sub||"")}</p>${extra}</div><button data-action="${action}">${button}</button></article>`}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function refresh(){
 const [companies,sections,equipments]=await Promise.all([records("company"),records("section"),records("equipment")]);
 $("#companyCount").textContent=companies.length;$("#sectionCount").textContent=sections.length;$("#equipmentCount").textContent=equipments.length;
 $("#recentCompanies").innerHTML=companies.slice(-3).reverse().map(c=>card(c.name,c.taxId||"Empresa", "Abrir","company:"+c.id)).join("")||"Todavía no has creado ninguna empresa.";
 $("#companyList").innerHTML=companies.map(c=>card(c.name,c.taxId||"Sin CIF/NIF","Abrir","company:"+c.id)).join("")||'<div class="empty">Todavía no hay empresas registradas.</div>';
 if(currentCompany){const c=companies.find(x=>x.id===currentCompany);if(c){$("#detailTitle").textContent=c.name;
 const centers=(await records("center")).filter(x=>x.companyId===c.id);
 $("#centerList").innerHTML=centers.map(x=>card(x.name,x.address||"Centro de trabajo","Ver","center:"+x.id)).join("")||'<div class="empty">Aún no has añadido centros.</div>';
 const secs=sections.filter(x=>x.companyId===c.id);
 $("#sectionList").innerHTML=secs.map(x=>card(x.name,(centers.find(c=>c.id===x.centerId)?.name||"Sin centro asociado"),"Equipos","section:"+x.id)).join("")||'<div class="empty">Aún no hay departamentos. Puedes crearlos directamente.</div>';
 }}
 if(currentSection){const sec=sections.find(x=>x.id===currentSection);if(sec){$("#equipmentTitle").textContent=sec.name;$("#equipmentContext").textContent="DEPARTAMENTO · "+(currentCompany?companies.find(c=>c.id===currentCompany)?.name:"");const eq=equipments.filter(x=>x.sectionId===sec.id);$("#equipmentList").innerHTML=eq.map(x=>card(x.name,[x.configuration,x.type,x.manufacturer,x.model].filter(Boolean).join(" · ")||"Ficha en preparación", "Abrir","equipment:"+x.id,x.photos?.length?`<div class="photo-count">${x.photos.length} fotografía(s) guardada(s)</div>`:"")).join("")||'<div class="empty">Este departamento todavía no tiene equipos.</div>'}}
}
function openDialog(id){$("#"+id).showModal()}
function message(title,text){$("#messageTitle").textContent=title;$("#messageText").textContent=text;openDialog("messageDialog")}
$("#closeMessage").onclick=()=>$("#messageDialog").close();
$("#newCompanyBtn").onclick=$("#newCompanyBtn2").onclick=()=>openDialog("companyDialog");
$("#browseBtn").onclick=()=>show("companies");
document.querySelectorAll("[data-home]").forEach(b=>b.onclick=()=>show("home"));
document.querySelectorAll("[data-companies]").forEach(b=>b.onclick=()=>show("companies"));
document.querySelectorAll("[data-detail]").forEach(b=>b.onclick=()=>show("detail"));
$("#navAdd").onclick=()=>$("#homeView").classList.contains("hidden")?openDialog("companyDialog"):openDialog("companyDialog");
$("#companyForm").addEventListener("submit",async e=>{if(e.submitter?.value!=="save")return;e.preventDefault();const f=new FormData(e.target);await put({id:uid(),type:"company",name:f.get("name").trim(),taxId:f.get("taxId"),notes:f.get("notes"),created:Date.now()});e.target.reset();$("#companyDialog").close();await refresh();show("companies")});
$("#newCenterBtn").onclick=()=>openDialog("centerDialog");
$("#centerForm").addEventListener("submit",async e=>{if(e.submitter?.value!=="save")return;e.preventDefault();const f=new FormData(e.target);await put({id:uid(),type:"center",companyId:currentCompany,name:f.get("name").trim(),address:f.get("address")});e.target.reset();$("#centerDialog").close();await refresh()});
$("#newSectionBtn").onclick=async()=>{const cs=(await records("center")).filter(c=>c.companyId===currentCompany);$("#sectionCenter").innerHTML='<option value="">Sin centro asociado</option>'+cs.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("");openDialog("sectionDialog")};
$("#sectionForm").addEventListener("submit",async e=>{if(e.submitter?.value!=="save")return;e.preventDefault();const f=new FormData(e.target);await put({id:uid(),type:"section",companyId:currentCompany,centerId:f.get("centerId"),name:f.get("name").trim(),status:"abierta"});e.target.reset();$("#sectionDialog").close();await refresh()});
$("#newEquipmentBtn").onclick=()=>openDialog("equipmentDialog");
$("#equipmentForm").addEventListener("submit",async e=>{if(e.submitter?.value!=="save")return;e.preventDefault();const f=new FormData(e.target);const input=$("#equipmentPhotos");const photos=await Promise.all([...input.files].map(file=>new Promise(res=>{const r=new FileReader();r.onload=()=>res({name:file.name,type:file.type,data:r.result});r.readAsDataURL(file)})));await put({id:uid(),type:"equipment",companyId:currentCompany,sectionId:currentSection,name:f.get("name").trim(),configuration:f.get("configuration"),machineType:f.get("type"),manufacturer:f.get("manufacturer"),model:f.get("model"),serial:f.get("serial"),year:f.get("year"),photos,created:Date.now()});e.target.reset();$("#equipmentDialog").close();await refresh()});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-action]");if(!b)return;const [kind,id]=b.dataset.action.split(":");if(kind==="company"){currentCompany=id;currentSection=null;await show("detail")}if(kind==="center"){message("Centro de trabajo","El centro está registrado. Los departamentos pueden asociarse a él al crearlos.")}if(kind==="section"){currentSection=id;await show("equipment")}if(kind==="equipment"){const x=(await records("equipment")).find(v=>v.id===id);message(x.name,`${x.configuration} · ${x.machineType||"Tipo pendiente"}\nFabricante: ${x.manufacturer||"Pendiente"}\nModelo: ${x.model||"Pendiente"}\nNº serie: ${x.serial||"Pendiente"}\nAño: ${x.year||"Pendiente"}\nFotografías: ${x.photos?.length||0}\n\nLa edición completa de fichas se incorporará en la siguiente iteración.`)}});
(async()=>{try{await openDB();await show("home");if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});}catch(e){message("Error de almacenamiento","No se pudo inicializar el almacenamiento local del navegador.")}})();