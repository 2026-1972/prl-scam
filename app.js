const DB_NAME="prlscan_local_v1", STORE="records";
let db, currentEquipment=null, pendingPhoto=null;
const $=s=>document.querySelector(s);
function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB_NAME,1);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains(STORE))d.createObjectStore(STORE,{keyPath:"id"});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function all(){return new Promise((res,rej)=>{const r=db.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>res(r.result||[]);r.onerror=()=>rej(r.error);});}
function put(x){return new Promise((res,rej)=>{const r=db.transaction(STORE,"readwrite").objectStore(STORE).put(x);r.onsuccess=()=>res();r.onerror=()=>rej(r.error);});}
function del(id){return new Promise((res,rej)=>{const r=db.transaction(STORE,"readwrite").objectStore(STORE).delete(id);r.onsuccess=()=>res();r.onerror=()=>rej(r.error);});}
const uid=()=>crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random();
async function render(){const data=await all();$("#status").textContent=`${data.filter(x=>x.type==="company").length} empresas · ${data.filter(x=>x.type==="center").length} centros · ${data.filter(x=>x.type==="department").length} departamentos · ${data.filter(x=>x.type==="equipment").length} equipos`;const host=$("#records");host.innerHTML="";data.forEach(x=>{const d=document.createElement("div");d.className="record";if(x.type==="equipment"){d.innerHTML=`<h3></h3><p></p><button>Editar ficha y fotos</button><button class="secondary">Eliminar</button>`;d.querySelector("h3").textContent=x.name||"Equipo";d.querySelector("p").textContent=[x.company,x.center,x.department,x.machineType,x.configuration,x.status].filter(Boolean).join(" · ");d.querySelectorAll("button")[0].onclick=()=>edit(x);d.querySelectorAll("button")[1].onclick=async()=>{if(confirm("¿Eliminar esta ficha y sus fotografías?")){await del(x.id);if(currentEquipment?.id===x.id)closeEditor();render();}};}else{d.innerHTML="<p></p>";d.firstChild.textContent=`${x.type}: ${x.name}`;}host.append(d);});}
async function quick(type,label){const name=prompt(`Nombre de ${label}:`);if(!name?.trim())return;await put({id:uid(),type,name:name.trim()});render();}
function edit(x){currentEquipment=x;const f=$("#equipmentForm");f.reset();for(const [k,v] of Object.entries(x))if(f.elements[k])f.elements[k].value=v??"";if(!f.elements.status.value)f.elements.status.value="Borrador";$("#editor").hidden=false;$("#photoPanel").hidden=false;$("#editorTitle").textContent="Editar ficha: "+(x.name||"Equipo");renderPhotos();$("#editor").scrollIntoView({behavior:"smooth"});}
function closeEditor(){currentEquipment=null;$("#editor").hidden=true;$("#photoPanel").hidden=true;$("#equipmentForm").reset();}
$("#equipmentForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const old=currentEquipment||{};const x={...old,id:f.get("id")||old.id||uid(),type:"equipment",name:f.get("name"),company:f.get("company"),center:f.get("center"),department:f.get("department"),machineType:f.get("machineType"),configuration:f.get("configuration"),manufacturer:f.get("manufacturer"),model:f.get("model"),serial:f.get("serial"),year:f.get("year"),status:f.get("status"),photos:old.photos||[]};await put(x);currentEquipment=x;$("#equipmentForm").elements.id.value=x.id;$("#editorTitle").textContent="Editar ficha: "+x.name;render();alert("Ficha guardada.");};
$("#cancelEdit").onclick=closeEditor;
$("#newCompany").onclick=()=>quick("company","empresa");
$("#newCenter").onclick=()=>quick("center","centro");
$("#newDept").onclick=()=>quick("department","departamento");
$("#newEquipment").onclick=async()=>{const data=await all();const companies=data.filter(x=>x.type==="company");const company=prompt("Empresa (escribe el nombre):",companies[0]?.name||"");if(!company)return;const x={id:uid(),type:"equipment",company,name:"Nuevo equipo",configuration:"Simple",status:"Borrador",photos:[]};await put(x);edit(x);render();};
$("#photoInput").onchange=e=>{const file=e.target.files[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{pendingPhoto={data:reader.result,kind:$("#photoKind").value,name:file.name,date:new Date().toISOString()};$("#previewImg").src=reader.result;$("#preview").hidden=false;};reader.readAsDataURL(file);};
$("#noSavePhoto").onclick=()=>{if($("#photoKind").value==="general"||$("#photoKind").value==="placa"){pendingPhoto=null;$("#preview").hidden=true;$("#notePanel").hidden=false;$("#photoNote").value="Solicitar información a la empresa.";}else{pendingPhoto=null;$("#preview").hidden=true;$("#photoInput").value="";}};
$("#saveNote").onclick=async()=>{if(!currentEquipment)return;currentEquipment.notes=currentEquipment.notes||[];currentEquipment.notes.push({text:$("#photoNote").value.trim()||"Solicitar información a la empresa.",date:new Date().toISOString(),kind:$("#photoKind").value});await put(currentEquipment);$("#notePanel").hidden=true;$("#photoInput").value="";alert("Observación guardada en la ficha.");};
$("#cancelNote").onclick=()=>{$("#notePanel").hidden=true;$("#photoNote").value="Solicitar información a la empresa.";};
$("#acceptPhoto").onclick=async()=>{if(!pendingPhoto||!currentEquipment)return;currentEquipment.photos=currentEquipment.photos||[];currentEquipment.photos.push(pendingPhoto);await put(currentEquipment);pendingPhoto=null;$("#preview").hidden=true;$("#photoInput").value="";renderPhotos();};
$("#retakePhoto").onclick=()=>{$("#photoInput").click();};
$("#discardPhoto").onclick=()=>{pendingPhoto=null;$("#preview").hidden=true;$("#photoInput").value="";};
async function renderPhotos(){const host=$("#photoList");host.innerHTML="";(currentEquipment?.photos||[]).forEach((p,i)=>{const wrap=document.createElement("div");const img=document.createElement("img");img.src=p.data;img.alt=p.kind;img.title=p.kind;const b=document.createElement("button");b.className="secondary";b.textContent="Quitar";b.onclick=async()=>{if(confirm("¿Quitar esta fotografía?")){currentEquipment.photos.splice(i,1);await put(currentEquipment);renderPhotos();}};wrap.append(img);wrap.append(document.createElement("br"));const t=document.createElement("small");t.textContent=p.kind;wrap.append(t,b);host.append(wrap);});}
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
(async()=>{try{db=await openDB();await render();}catch(e){$("#status").textContent="No se pudo abrir el almacenamiento local: "+e.message;}})();


// Copias de seguridad: exportación íntegra e importación mediante combinación por ID.
function downloadText(filename, content){
  const blob=new Blob([content],{type:"application/json;charset=utf-8"});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");a.href=url;a.download=filename;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function validBackup(data){
  return data && data.app==="PRL Scan" && Array.isArray(data.records) &&
    data.records.every(x=>x && typeof x==="object" && typeof x.id==="string" &&
      ["company","center","department","section","equipment"].includes(x.type));
}
$("#exportBackup").onclick=async()=>{
  try{
    const records=await all();
    const backup={app:"PRL Scan",backupVersion:1,exportedAt:new Date().toISOString(),records};
    const stamp=new Date().toISOString().replace(/[:.]/g,"-");
    downloadText(`PRLScan_copia_${stamp}.json`,JSON.stringify(backup,null,2));
    $("#backupStatus").textContent=`Copia preparada correctamente: ${records.length} registros.`;
  }catch(e){
    $("#backupStatus").textContent="No se pudo crear la copia: "+e.message;
  }
};
$("#importBackupButton").onclick=()=>$("#importBackupFile").click();
$("#importBackupFile").onchange=async e=>{
  const file=e.target.files?.[0];if(!file)return;
  try{
    const parsed=JSON.parse(await file.text());
    if(!validBackup(parsed))throw new Error("El archivo no tiene el formato de una copia de PRL Scan válida.");
    if(!confirm(`La copia contiene ${parsed.records.length} registros. Se añadirán los nuevos y se actualizarán los que tengan el mismo identificador. Los demás datos locales se conservarán. ¿Continuar?`))return;
    const tx=db.transaction(STORE,"readwrite");
    const store=tx.objectStore(STORE);
    for(const record of parsed.records)store.put(record);
    await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error("Importación cancelada"));});
    await render();
    $("#backupStatus").textContent=`Importación completada: ${parsed.records.length} registros procesados. Los datos locales que no estaban en la copia se han conservado.`;
  }catch(err){
    $("#backupStatus").textContent="No se pudo importar la copia: "+err.message;
  }finally{
    e.target.value="";
  }
};
