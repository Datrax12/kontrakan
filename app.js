/* RUANGHUNI — konfigurasi Supabase */
const SUPABASE_URL = "https://nehcgdncumgrhrqfkhhk.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_oklIbrcI8xE4x6PRVkAhOw_RUv9jS5K";
const DB_TABLE = "kontrakan";
const OWNER_TABLE = "pengaturan_pemilik";
const PROPERTY_BUCKET = "kontrakan-images";
const QRIS_BUCKET = "qris-images";
const METHOD_TABLE = "metode_pembayaran";
const METHOD_JENIS_LABEL = {bank:"TRANSFER BANK",ewallet:"E-WALLET",qris:"QRIS",lainnya:"PEMBAYARAN LAIN"};

const configured = SUPABASE_URL.startsWith("https://") && SUPABASE_ANON_KEY.startsWith("sb_publishable_");
const sb = configured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
let properties = [], owner = {}, methods = [], selectedPhotos = [], methodQrisFile = null, methodQrisRemove = false;
const $ = id => document.getElementById(id);
const money = n => new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(n||0));
const escapeHtml = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const placeholder = "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=80";
function toast(message){const t=$("toast");t.textContent=message;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2800)}
function message(id,text,ok=false){$(id).textContent=text;$(id).style.color=ok?"#34734d":"#bd514b"}
function openModal(id){$(id).classList.add("open")}
function closeModal(id){$(id)?.classList.remove("open")}
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>{
  const id=b.dataset.close;closeModal(id);
  if(id==="resetRequestModal"&&document.body.classList.contains("admin-entry"))openModal("loginModal");
}));
document.querySelectorAll(".modal-backdrop").forEach(m=>m.addEventListener("click",e=>{
  if(e.target!==m)return;
  if(document.body.classList.contains("admin-entry")&&(m.id==="loginModal"||m.id==="confirmModal"))return;
  m.classList.remove("open");
  if(m.id==="resetRequestModal"&&document.body.classList.contains("admin-entry"))openModal("loginModal");
}));
if($("year"))$("year").textContent=new Date().getFullYear();
$("menuToggle")?.addEventListener("click",()=>$("mainNav")?.classList.toggle("open"));


function observeReveal(root=document){
  const items=root.querySelectorAll?.(".reveal:not(.is-visible)")||[];
  if(!("IntersectionObserver" in window)){items.forEach(el=>el.classList.add("is-visible"));return}
  if(!window.__ruangHuniRevealObserver){
    window.__ruangHuniRevealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){entry.target.classList.add("is-visible");window.__ruangHuniRevealObserver.unobserve(entry.target)}
    }),{threshold:.12,rootMargin:"0px 0px -35px 0px"});
  }
  items.forEach(el=>window.__ruangHuniRevealObserver.observe(el));
}
function initReveal(){
  document.querySelectorAll(".hero-copy,.hero-visual,.stats-strip>div,.section-heading,.filter-bar,.owner-banner-copy,.owner-banner-art,.contact-section>div,.payment-heading,.payment-card").forEach(el=>el.classList.add("reveal"));
  document.querySelectorAll(".property-card").forEach(el=>el.classList.add("reveal"));
  observeReveal(document);
}
async function init(){
  const isAdminPage=document.body.classList.contains("admin-entry");
  if(!sb){renderSetupNotice();if(isAdminPage)openModal("loginModal");initReveal();return}
  if(!isAdminPage) await loadPublicData();
  const {data:{session}}=await sb.auth.getSession();
  if(isAdminPage){if(session)showAdmin();else openModal("loginModal")}
  sb.auth.onAuthStateChange((_event,session)=>{if(session&&isAdminPage)showAdmin()});
  initReveal();
}
function renderSetupNotice(){
  if($("propertyGrid"))$("propertyGrid").innerHTML=`<div class="empty-state"><div class="empty-icon">⌂</div><h3>Website siap dikonfigurasi</h3><p>Masukkan URL dan anon key Supabase pada file <b>app.js</b>, lalu jalankan kembali website.</p></div>`;
  if($("listingCount"))$("listingCount").textContent="0";
  if($("statAvailable"))$("statAvailable").textContent="0";
}
async function loadPublicData(){
  const [{data:rows,error},{data:settings},{data:mrows,error:merr}]=await Promise.all([
    sb.from(DB_TABLE).select("*").order("created_at",{ascending:false}),
    sb.from(OWNER_TABLE).select("*").eq("id",1).maybeSingle(),
    sb.from(METHOD_TABLE).select("*").order("urutan",{ascending:true}).order("id",{ascending:true})
  ]);
  if(error){$("propertyGrid").innerHTML=`<div class="empty-state"><h3>Data belum dapat dimuat</h3><p>${escapeHtml(error.message)}</p></div>`;return}
  if(merr)console.error("Gagal memuat metode pembayaran:",merr);
  properties=rows||[];owner=settings||{};methods=mrows||[];
  if(!methods.length&&(owner.nama_bank||owner.nomor_rekening)){methods=[{id:"legacy",jenis:"bank",nama:owner.nama_bank,nomor:owner.nomor_rekening,atas_nama:owner.nama_rekening,qr_url:owner.qris_url}]}
  renderProperties();renderOwnerPublic();
}
function renderPaymentMethods(root=document){
  const wrap=root.getElementById?root.getElementById("paymentMethods"):$("paymentMethods");if(!wrap)return;
  if(!methods.length){wrap.innerHTML=`<div class="payment-bank"><span class="payment-icon">↗</span><div class="payment-label">PEMBAYARAN</div><h3>Informasi belum tersedia</h3><div class="account-holder">Tambahkan metode pembayaran melalui dashboard admin.</div></div>`;return}
  const nonQris=methods.filter(m=>m.jenis!=="qris"&&!m.qr_url);
  const qrisMethods=methods.filter(m=>m.jenis==="qris"||!!m.qr_url);
  let html="";
  if(nonQris.length){
    html+=nonQris.map(m=>`<div class="payment-bank"><span class="payment-icon">↗</span><div class="payment-label">${METHOD_JENIS_LABEL[m.jenis]||"PEMBAYARAN"}</div><h3>${escapeHtml(m.nama)}</h3>${m.nomor?`<div class="account-number">${escapeHtml(m.nomor)}</div>`:""}${m.atas_nama?`<div class="account-holder">Atas nama ${escapeHtml(m.atas_nama)}</div>`:""}${m.nomor?`<button type="button" class="btn btn-outline btn-small" data-copy="${escapeHtml(m.nomor)}">Salin nomor</button>`:""}</div>`).join("");
  }
  if(qrisMethods.length){
    html+=qrisMethods.map(m=>`<div class="payment-bank payment-qris-card"><span class="payment-icon">⬛</span><div class="payment-label">QRIS</div><h3>${escapeHtml(m.nama)}</h3>${m.atas_nama?`<div class="account-holder">Atas nama ${escapeHtml(m.atas_nama)}</div>`:""}${m.qr_url?`<img src="${escapeHtml(m.qr_url)}" alt="QRIS ${escapeHtml(m.nama)}" class="qris-image" style="display:block;margin:14px auto 10px;width:180px;height:180px;object-fit:contain;border:1px solid #e8e9e2;border-radius:12px;padding:10px;background:#fff"><button type="button" class="btn btn-outline btn-small" data-download-qr="${escapeHtml(m.qr_url)}" data-download-name="QRIS-${escapeHtml(m.nama)}">⬇ Unduh QRIS</button>`:`<div class="qris-placeholder" style="margin-top:14px">QR<br><small>Belum tersedia</small></div>`}</div>`).join("");
  }
  wrap.innerHTML=html;
  wrap.querySelectorAll("[data-copy]").forEach(b=>b.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(b.dataset.copy);toast("Nomor berhasil disalin.")}catch{toast("Tidak dapat menyalin otomatis.")}}));
  wrap.querySelectorAll("[data-download-qr]").forEach(b=>b.addEventListener("click",()=>downloadQris(b.dataset.downloadQr,b.dataset.downloadName)));
}
async function downloadQris(url,name){
  try{
    toast("Mengunduh gambar QRIS...");
    const res=await fetch(url);
    if(!res.ok)throw new Error("Gagal mengambil gambar ("+res.status+")");
    const blob=await res.blob();
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);
    a.download=(name||"qris")+".jpg";
    document.body.appendChild(a);a.click();document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
    toast("QRIS berhasil diunduh.");
  }catch(e){toast("Gagal mengunduh QRIS: "+e.message)}
}
function renderOwnerPublic(){
  if(!$("ownerPublic"))return;
  const name=owner.nama_pemilik||"Informasi pemilik";
  $("ownerPublic").querySelector(".contact-info b").textContent=name;
  $("ownerPublic").querySelector(".contact-info span").textContent=owner.whatsapp?"Hubungi "+name+" melalui WhatsApp.":"Informasi kontak belum ditambahkan oleh pemilik.";
  if(owner.whatsapp)$("ownerWhatsapp").href=`https://wa.me/${owner.whatsapp.replace(/\D/g,"")}?text=${encodeURIComponent("Halo, saya tertarik dengan kontrakan yang tersedia. Boleh minta informasi lebih lanjut?")}`;
  else $("ownerWhatsapp").href="#";
  renderPaymentMethods();
}
function filteredProperties(){
  const q=($("searchInput")?.value||"").trim().toLowerCase(), price=$("priceFilter")?.value||"", facility=$("facilityFilter")?.value||"";
  return properties.filter(p=>{
    if((p.status||"kosong")!=="kosong")return false;
    const text=`${p.nama||""} ${p.alamat||""}`.toLowerCase();
    if(q&&!text.includes(q))return false;
    const n=Number(p.harga||0);
    if(price==="1000000"&&n>=1000000)return false;
    if(price==="2000000"&&(n<1000000||n>2000000))return false;
    if(price==="3000000"&&(n<=2000000||n>3000000))return false;
    if(price==="3000001"&&n<=3000000)return false;
    const fs=Array.isArray(p.fasilitas)?p.fasilitas:[];
    if(facility&&!fs.some(x=>x.toLowerCase()===facility.toLowerCase()))return false;
    return true;
  });
}
function renderProperties(){
  if(!$("propertyGrid"))return;
  const rows=filteredProperties();
  if($("listingCount"))$("listingCount").textContent=rows.length;
  if($("statAvailable"))$("statAvailable").textContent=properties.filter(p=>(p.status||"kosong")==="kosong").length;
  $("propertyGrid").innerHTML=rows.map(p=>{
    const photos=Array.isArray(p.foto_urls)?p.foto_urls:[],fac=Array.isArray(p.fasilitas)?p.fasilitas:[];
    return `<article class="property-card"><div class="property-photo"><img loading="lazy" src="${escapeHtml(photos[0]||placeholder)}" alt="${escapeHtml(p.nama)}"><span class="status-pill">TERSEDIA</span>${photos.length>1?`<span class="photo-count">▧ ${photos.length} foto</span>`:""}</div><div class="property-body"><div class="property-location">⌖ ${escapeHtml(p.alamat||"Lokasi belum diisi")}</div><h3>${escapeHtml(p.nama)}</h3><div class="property-price">${money(p.harga)} <small>/ bulan</small></div><div class="facility-list">${fac.slice(0,4).map(f=>`<span class="facility-chip">${escapeHtml(f)}</span>`).join("")||'<span class="facility-chip">Fasilitas belum diisi</span>'}</div><div class="property-footer"><span>${p.jumlah_kamar?`⌂ ${p.jumlah_kamar} kamar`:"Hunian pilihan"}</span><button data-detail="${p.id}">Lihat detail ↗</button></div></div></article>`;
  }).join("")||"";
  $("noResults")?.classList.toggle("hidden",rows.length!==0);
  document.querySelectorAll("[data-detail]").forEach(b=>b.addEventListener("click",()=>showDetail(b.dataset.detail)));
  observeReveal($("propertyGrid"));
}
["searchInput","priceFilter","facilityFilter"].forEach(id=>$(id)?.addEventListener(id==="searchInput"?"input":"change",renderProperties));
function showDetail(id){
  const p=properties.find(x=>String(x.id)===String(id));if(!p)return;
  const photos=Array.isArray(p.foto_urls)?p.foto_urls:[],fac=Array.isArray(p.fasilitas)?p.fasilitas:[];
  const wa=owner.whatsapp?`https://wa.me/${owner.whatsapp.replace(/\D/g,"")}?text=${encodeURIComponent("Halo, saya tertarik dengan "+p.nama+". Apakah masih tersedia?")}`:"#";
  const paymentNote=methods.length?`<div class="payment-note"><b>Informasi pembayaran pemilik</b>${methods.map(m=>`<p>${escapeHtml(m.nama||"")} ${escapeHtml(m.nomor||"")}${m.atas_nama?` <small>(a.n. ${escapeHtml(m.atas_nama)})</small>`:""}</p>${m.qr_url?`<img src="${escapeHtml(m.qr_url)}" alt="QR ${escapeHtml(m.nama)}" style="display:block;margin:6px 0 10px;width:140px;height:140px;object-fit:contain;border:1px solid #e8e9e2;border-radius:5px;padding:6px">`:""}`).join("")}</div>`:"";
  $("detailContent").innerHTML=`<div class="detail-layout"><div><img class="detail-main-image" id="detailMainImage" src="${escapeHtml(photos[0]||placeholder)}" alt="${escapeHtml(p.nama)}"><div class="detail-thumbs">${photos.map((url,i)=>`<img class="${i===0?"active":""}" src="${escapeHtml(url)}" data-photo="${i}" alt="Foto ${i+1}">`).join("")}</div></div><div class="detail-copy"><div class="eyebrow">DETAIL PROPERTI</div><h2>${escapeHtml(p.nama)}</h2><div class="property-location">⌖ ${escapeHtml(p.alamat||"")}</div><div class="detail-price">${money(p.harga)} <small>/ bulan</small></div><div class="detail-meta"><span>⌂ ${p.jumlah_kamar||"-"} kamar</span><span>● Tersedia</span></div><h4>Fasilitas</h4><div class="facility-list">${fac.map(f=>`<span class="facility-chip">${escapeHtml(f)}</span>`).join("")||"Belum dicantumkan"}</div><h4>Deskripsi</h4><p>${escapeHtml(p.deskripsi||"Informasi detail belum ditambahkan oleh pemilik.")}</p><a class="btn btn-primary btn-full" href="${wa}" target="_blank" rel="noopener">Tanyakan via WhatsApp ↗</a>${paymentNote}</div></div>`;
  document.querySelectorAll("[data-photo]").forEach(t=>t.addEventListener("click",()=>{document.querySelectorAll("[data-photo]").forEach(x=>x.classList.remove("active"));t.classList.add("active");$("detailMainImage").src=photos[Number(t.dataset.photo)]}));
  openModal("detailModal");
}
$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();if(!sb){message("loginMessage","Konfigurasi Supabase belum diisi.");return}
  message("loginMessage","Memeriksa akun...");
  const {error}=await sb.auth.signInWithPassword({email:$("loginEmail").value,password:$("loginPassword").value});
  if(error)message("loginMessage","Login gagal: "+error.message);else{closeModal("loginModal");showAdmin()}
});
// Pemulihan password admin melalui email Supabase (hanya di halaman admin yang punya elemennya)
if($("forgotPasswordBtn")&&$("resetRequestForm")){
  $("forgotPasswordBtn").addEventListener("click",()=>{
    $("resetEmail").value=$("loginEmail").value.trim();
    $("resetRequestMessage").textContent="";
    closeModal("loginModal");openModal("resetRequestModal");
  });
  $("backToLoginBtn")?.addEventListener("click",()=>{
    closeModal("resetRequestModal");openModal("loginModal");
  });
  $("resetRequestForm").addEventListener("submit",async e=>{
    e.preventDefault();
    if(!sb){message("resetRequestMessage","Konfigurasi Supabase belum tersedia.");return}
    const email=$("resetEmail").value.trim();
    message("resetRequestMessage","Mengirim tautan pemulihan...");
    const redirectTo=`${window.location.origin}/reset-password.html`;
    const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo});
    if(error)message("resetRequestMessage","Gagal mengirim tautan: "+error.message);
    else {$("resetRequestMessage").style.color="#34734d";$("resetRequestMessage").textContent="Tautan reset dikirim jika email terdaftar. Periksa Inbox atau Spam.";}
  });
}
function confirmAction(title,text){
  const modal=$("confirmModal");
  if(!modal)return Promise.resolve(window.confirm(text));
  $("confirmTitle").textContent=title;
  $("confirmText").textContent=text;
  openModal("confirmModal");
  return new Promise(resolve=>{
    const cleanup=val=>{
      closeModal("confirmModal");
      $("confirmOkBtn").removeEventListener("click",onOk);
      $("confirmCancelBtn").removeEventListener("click",onCancel);
      $("confirmCloseBtn").removeEventListener("click",onCancel);
      modal.removeEventListener("click",onBackdrop);
      resolve(val);
    };
    const onOk=()=>cleanup(true);
    const onCancel=()=>cleanup(false);
    const onBackdrop=e=>{if(e.target===modal)cleanup(false)};
    $("confirmOkBtn").addEventListener("click",onOk);
    $("confirmCancelBtn").addEventListener("click",onCancel);
    $("confirmCloseBtn").addEventListener("click",onCancel);
    modal.addEventListener("click",onBackdrop);
  });
}
function showAdmin(){
  $("adminShell").classList.remove("hidden");document.body.style.overflow="hidden";loadAdminData();
}
async function loadAdminData(){
  const {data:rows,error}=await sb.from(DB_TABLE).select("*").order("created_at",{ascending:false});
  if(error){toast(error.message);return}properties=rows||[];
  const [{data:settings,error:oerr},{data:mrows,error:merr}]=await Promise.all([
    sb.from(OWNER_TABLE).select("*").eq("id",1).maybeSingle(),
    sb.from(METHOD_TABLE).select("*").order("urutan",{ascending:true}).order("id",{ascending:true})
  ]);
  if(oerr)toast("Gagal memuat profil pemilik: "+oerr.message);
  if(merr)toast("Gagal memuat metode pembayaran: "+merr.message);
  owner=settings||{};methods=mrows||[];
  if(!methods.length&&(owner.nama_bank||owner.nomor_rekening)){methods=[{id:"legacy",jenis:"bank",nama:owner.nama_bank,nomor:owner.nomor_rekening,atas_nama:owner.nama_rekening,qr_url:owner.qris_url}]}
  renderAdmin();fillOwnerForm();renderProperties();renderMethodList();
}
function renderAdmin(){
  const available=properties.filter(p=>(p.status||"kosong")==="kosong").length;
  $("metricTotal").textContent=properties.length;$("metricAvailable").textContent=available;$("metricOccupied").textContent=properties.length-available;
  const rows=properties.slice(0,5);$("recentTable").innerHTML=rows.map(p=>adminRow(p,false)).join("")||'<tr><td colspan="4">Belum ada data kontrakan.</td></tr>';
  $("propertyTable").innerHTML=properties.map(p=>adminRow(p,true)).join("")||'<tr><td colspan="5">Belum ada data kontrakan.</td></tr>';
  document.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>editProperty(b.dataset.edit)));
  document.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>deleteProperty(b.dataset.delete)));
}
function adminRow(p,full){
  const img=(p.foto_urls||[])[0]||placeholder,occupied=p.status==="terisi";
  return `<tr><td><div class="table-property"><img src="${escapeHtml(img)}"><div><b>${escapeHtml(p.nama)}</b><br><small>${escapeHtml(p.alamat||"")}</small></div></div></td><td>${money(p.harga)}</td>${full?`<td>${(p.foto_urls||[]).length} foto</td>`:""}<td><span class="status-text ${occupied?"occupied":""}">${occupied?"TERISI":"TERSEDIA"}</span></td><td><div class="table-actions"><button data-edit="${p.id}">Edit</button><button class="delete-action" data-delete="${p.id}">Hapus</button></div></td></tr>`;
}
document.querySelectorAll(".side-link").forEach(b=>b.addEventListener("click",()=>switchPanel(b.dataset.panel)));
function switchPanel(name){
  document.querySelectorAll(".side-link").forEach(b=>b.classList.toggle("active",b.dataset.panel===name));
  document.querySelectorAll(".admin-panel").forEach(p=>p.classList.add("hidden"));
  $("panel-"+name).classList.remove("hidden");
  $("adminPageTitle").textContent=({overview:"Ringkasan",properties:"Kelola Kontrakan",owner:"Profil & Pembayaran"})[name];
}
$("viewSite").addEventListener("click",()=>{window.location.href="index.html"});
$("logoutBtn").addEventListener("click",async()=>{await sb.auth.signOut();window.location.href="index.html"});
$("addProperty").addEventListener("click",()=>newProperty());$("quickAdd").addEventListener("click",()=>newProperty());
function newProperty(){resetPropertyForm();$("propertyModalTitle").textContent="Tambah kontrakan";openModal("propertyModal")}
function resetPropertyForm(){ $("propertyForm").reset();$("propertyId").value="";selectedPhotos=[];renderPhotoPreview();message("propertyMessage","");}
function editProperty(id){
  const p=properties.find(x=>String(x.id)===String(id));if(!p)return;
  resetPropertyForm();$("propertyModalTitle").textContent="Edit kontrakan";$("propertyId").value=p.id;$("propertyName").value=p.nama||"";$("propertyPrice").value=p.harga??"";$("propertyAddress").value=p.alamat||"";$("propertyStatus").value=p.status||"kosong";$("propertyRooms").value=p.jumlah_kamar??"";$("propertyDescription").value=p.deskripsi||"";$("propertyFacilities").value=(p.fasilitas||[]).join(", ");selectedPhotos=(p.foto_urls||[]).map(url=>({url,existing:true}));renderPhotoPreview();openModal("propertyModal");
}
$("propertyPhotos").addEventListener("change",e=>{
  [...e.target.files].forEach(file=>{if(!file.type.startsWith("image/"))return;if(file.size>7*1024*1024){toast("Ukuran foto maksimal 7 MB.");return}selectedPhotos.push({file,url:URL.createObjectURL(file),existing:false})});
  e.target.value="";renderPhotoPreview();
});
function renderPhotoPreview(){
  $("photoPreview").innerHTML=selectedPhotos.map((p,i)=>`<div class="photo-item"><img src="${p.url}" alt="Foto kontrakan"><button type="button" data-remove-photo="${i}" title="Lepas foto">×</button></div>`).join("")||'<div class="photo-empty">Foto yang dipilih akan tampil di sini.</div>';
  document.querySelectorAll("[data-remove-photo]").forEach(b=>b.addEventListener("click",()=>{const p=selectedPhotos.splice(Number(b.dataset.removePhoto),1)[0];if(!p.existing)URL.revokeObjectURL(p.url);renderPhotoPreview()}));
}
async function uploadFile(bucket,file){
  const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"");
  const path=`${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const {error}=await sb.storage.from(bucket).upload(path,file,{upsert:false,contentType:file.type});
  if(error)throw error;
  const {data}=sb.storage.from(bucket).getPublicUrl(path);return data.publicUrl;
}
$("propertyForm").addEventListener("submit",async e=>{
  e.preventDefault();const btn=$("savePropertyBtn");btn.disabled=true;btn.textContent="Menyimpan...";
  try{
    const urls=[];
    for(const p of selectedPhotos){if(p.existing)urls.push(p.url);else urls.push(await uploadFile(PROPERTY_BUCKET,p.file))}
    const payload={nama:$("propertyName").value.trim(),harga:Number($("propertyPrice").value),alamat:$("propertyAddress").value.trim(),status:$("propertyStatus").value,jumlah_kamar:Number($("propertyRooms").value||0),deskripsi:$("propertyDescription").value.trim(),fasilitas:$("propertyFacilities").value.split(",").map(x=>x.trim()).filter(Boolean),foto_urls:urls};
    const id=$("propertyId").value;
    const {error:saveErr}=id?await sb.from(DB_TABLE).update(payload).eq("id",id):await sb.from(DB_TABLE).insert(payload);
    if(saveErr)throw saveErr;
    closeModal("propertyModal");toast(id?"Kontrakan berhasil diperbarui.":"Kontrakan berhasil ditambahkan.");await loadAdminData();
  }catch(err){message("propertyMessage","Gagal menyimpan: "+err.message)}finally{btn.disabled=false;btn.textContent="Simpan kontrakan ↗"}
});
async function deleteProperty(id){
  const p=properties.find(x=>String(x.id)===String(id));if(!p)return;
  const ok=await confirmAction("Hapus kontrakan?",`Kontrakan "${p.nama}" akan dihapus permanen dari daftar.`);
  if(!ok)return;
  const {data,error}=await sb.from(DB_TABLE).delete().eq("id",id);
  if(error){toast("Gagal menghapus: "+error.message);return}
  toast("Kontrakan berhasil dihapus.");await loadAdminData();
}
function fillOwnerForm(){
  $("ownerName").value=owner.nama_pemilik||"";$("ownerPhone").value=owner.whatsapp||"";
}
function renderMethodList(){
  const wrap=$("methodList");if(!wrap)return;
  if(!methods.length){wrap.innerHTML='<p class="method-empty">Belum ada metode pembayaran. Klik "+ Tambah metode".</p>';return}
  wrap.innerHTML=methods.map(m=>`<div class="method-item"><div class="method-item-info"><b>${escapeHtml(m.nama)} <span class="method-badge">· ${METHOD_JENIS_LABEL[m.jenis]||m.jenis}</span></b><p>${escapeHtml(m.nomor||"-")}${m.atas_nama?" · a.n. "+escapeHtml(m.atas_nama):""}${m.qr_url?" · 🖼 QR terpasang":""}</p></div><div class="method-item-actions"><button type="button" class="btn btn-outline btn-small" data-edit-method="${m.id}">Edit</button><button type="button" class="text-danger" data-del-method="${m.id}">Hapus</button></div></div>`).join("");
  wrap.querySelectorAll("[data-edit-method]").forEach(b=>b.addEventListener("click",()=>editMethod(b.dataset.editMethod)));
  wrap.querySelectorAll("[data-del-method]").forEach(b=>b.addEventListener("click",()=>deleteMethod(b.dataset.delMethod)));
}
function resetMethodForm(){
  $("methodForm").reset();$("methodId").value="";methodQrisFile=null;methodQrisRemove=false;$("methodQrisPreview").innerHTML="<span>Belum ada gambar</span>";message("methodMessage","");
}
function newMethod(){resetMethodForm();$("methodModalTitle").textContent="Tambah metode pembayaran.";openModal("methodModal")}
function editMethod(id){
  const m=methods.find(x=>String(x.id)===String(id));if(!m)return;
  resetMethodForm();$("methodModalTitle").textContent="Edit metode pembayaran.";$("methodId").value=m.id;$("methodJenis").value=m.jenis||"bank";$("methodName").value=m.nama||"";$("methodNumber").value=m.nomor||"";$("methodHolder").value=m.atas_nama||"";if(m.qr_url){methodQrisRemove=false;$("methodQrisPreview").innerHTML=`<img src="${escapeHtml(m.qr_url)}" alt="QR metode">`}openModal("methodModal");
}
$("addMethod")?.addEventListener("click",newMethod);
$("methodQrisFile")?.addEventListener("change",e=>{methodQrisFile=e.target.files[0]||null;methodQrisRemove=false;if(methodQrisFile){$("methodQrisPreview").innerHTML=`<img src="${URL.createObjectURL(methodQrisFile)}" alt="Preview QR">`}e.target.value=""});
$("methodQrisRemove")?.addEventListener("click",()=>{methodQrisFile=null;methodQrisRemove=true;$("methodQrisPreview").innerHTML="<span>Gambar akan dihapus setelah disimpan</span>"});
$("methodForm")?.addEventListener("submit",async e=>{
  e.preventDefault();message("methodMessage","Menyimpan metode...");
  try{
    const mid=$("methodId").value;const existing=methods.find(x=>String(x.id)===String(mid));
    let qrUrl=existing?.qr_url||null;
    if(methodQrisFile)qrUrl=await uploadFile(QRIS_BUCKET,methodQrisFile);
    if(methodQrisRemove)qrUrl=null;
    const payload={jenis:$("methodJenis").value,nama:$("methodName").value.trim(),nomor:$("methodNumber").value.trim(),atas_nama:$("methodHolder").value.trim(),qr_url:qrUrl,urutan:methods.length};
    const result=mid&&mid!=="legacy"?await sb.from(METHOD_TABLE).update(payload).eq("id",mid):await sb.from(METHOD_TABLE).insert(payload);
    if(result.error)throw result.error;
    closeModal("methodModal");toast("Metode pembayaran berhasil disimpan.");await loadAdminData();
  }catch(err){message("methodMessage","Gagal menyimpan: "+err.message)}
});
async function deleteMethod(id){
  if(id==="legacy"){toast("Metode lama tidak dapat dihapus langsung. Tambahkan metode baru terlebih dahulu.");return}
  const m=methods.find(x=>String(x.id)===String(id));
  const ok=await confirmAction("Hapus metode pembayaran?",`Metode "${m?.nama||"ini"}" akan dihapus dari beranda.`);
  if(!ok)return;
  const {data,error}=await sb.from(METHOD_TABLE).delete().eq("id",id);
  if(error){toast("Gagal menghapus: "+error.message);return}
  toast("Metode pembayaran dihapus.");await loadAdminData();
}
$("ownerForm").addEventListener("submit",async e=>{
  e.preventDefault();message("ownerMessage","Menyimpan informasi...");
  try{
    const payload={id:1,nama_pemilik:$("ownerName").value.trim(),whatsapp:$("ownerPhone").value.trim()};
    const {error}=await sb.from(OWNER_TABLE).upsert(payload,{onConflict:"id"});if(error)throw error;
    owner=payload;fillOwnerForm();renderOwnerPublic();message("ownerMessage","Informasi pemilik berhasil disimpan.",true);toast("Profil pemilik diperbarui.");
  }catch(err){message("ownerMessage","Gagal menyimpan: "+err.message)}
});
init();