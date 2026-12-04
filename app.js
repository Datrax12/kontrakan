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
  document.querySelectorAll(".hero-copy,.hero-visual,.stats-strip>div,.section-heading,.filter-bar,.owner-banner-copy,.owner-banner-art,.contact-section>div,.payment-heading,.payment-card,.qris-page-head,.qris-showcase").forEach(el=>el.classList.add("reveal"));
  document.querySelectorAll(".property-card").forEach(el=>el.classList.add("reveal"));
  observeReveal(document);
}
function isAdminUser(user){
  if(!user)return false;
  if(user.app_metadata?.role==="admin")return true;
  if(user.app_metadata?.role&&user.app_metadata.role!=="admin")return false;
  if(user.user_metadata?.account_type==="penyewa")return false;
  return true;
}
function renderVisitorAuth(session){
  const guest=$("authGuestActions"),userBar=$("authUserActions");
  if(!guest||!userBar)return;
  if(session?.user){
    const name=session.user.user_metadata?.full_name||session.user.email||"Akun";
    if($("userDisplayName"))$("userDisplayName").textContent=name;
    if($("userAvatar"))$("userAvatar").textContent=String(name).trim().charAt(0).toUpperCase()||"U";
    guest.classList.add("hidden");
    userBar.classList.remove("hidden");
  }else{
    guest.classList.remove("hidden");
    userBar.classList.add("hidden");
  }
}
const SEWA_TABLE="sewa_kontrakan";
let lastSignupEmail="";
let pendingAfterAuth=null; // aksi yang ditunda sampai user login/terverifikasi
function getVerificationRedirectUrl(){
  return new URL("verifikasi.html",window.location.href).href;
}
function switchAuthTab(mode="login"){
  const isRegister=mode==="register";
  document.querySelectorAll("[data-auth-tab]").forEach(btn=>{
    const active=btn.dataset.authTab===mode;
    btn.classList.toggle("active",active);
    btn.setAttribute("aria-selected",active?"true":"false");
  });
  $("authLoginPanel")?.classList.toggle("hidden",isRegister);
  $("authRegisterPanel")?.classList.toggle("hidden",!isRegister);
  if($("authLoginMessage"))$("authLoginMessage").textContent="";
  if($("authRegisterMessage"))$("authRegisterMessage").textContent="";
  // Reset langkah OTP saat kembali ke form pendaftaran
  $("registerStepForm")?.classList.remove("hidden");
  $("registerStepOtp")?.classList.add("hidden");
}
function showAuthContext(text){
  const el=$("authContextNotice");
  if(!el)return;
  el.textContent=text||"";
  el.classList.toggle("hidden",!text);
}
function openAuthModal(mode="login",contextText=""){
  switchAuthTab(mode);
  showAuthContext(contextText);
  openModal("authModal");
}
// Aksi yang butuh akun: buka modal auth dengan konteks, lalu lanjutkan setelah login
function requireAuth(reasonText,afterAction){
  pendingAfterAuth=afterAction||null;
  openAuthModal("login",reasonText||"");
}
async function runPendingAfterAuth(){
  const fn=pendingAfterAuth;pendingAfterAuth=null;
  showAuthContext("");
  if(typeof fn==="function")await fn();
}
function showRegisterOtpStep(email){
  $("registerStepForm")?.classList.add("hidden");
  $("registerStepOtp")?.classList.remove("hidden");
  if($("otpTargetEmail"))$("otpTargetEmail").textContent=email||"email Anda";
  message("authOtpMessage","");
}
async function handleAuthCallbackOnHome(){
  if(!sb)return;
  const search=new URLSearchParams(window.location.search);
  const hash=new URLSearchParams(window.location.hash.replace(/^#/,""));
  const errDesc=search.get("error_description")||hash.get("error_description");
  const tokenHash=search.get("token_hash");
  const type=search.get("type")||hash.get("type");
  const code=search.get("code");
  const hasAccessToken=hash.has("access_token");
  if(!errDesc&&!tokenHash&&!code&&!hasAccessToken)return;
  if(errDesc){
    toast("Verifikasi gagal: "+errDesc);
    window.history.replaceState(null,"",window.location.pathname);
    return;
  }
  try{
    if(tokenHash){
      const {error}=await sb.auth.verifyOtp({token_hash:tokenHash,type:type||"signup"});
      if(error)toast("Gagal memverifikasi akun: "+error.message);
      else toast("Email berhasil diverifikasi! Akun kamu sudah aktif.");
    }else if(code){
      const {error}=await sb.auth.exchangeCodeForSession(code);
      if(error)toast("Gagal memverifikasi akun: "+error.message);
      else toast("Email berhasil diverifikasi! Akun kamu sudah aktif.");
    }else if(hasAccessToken&&type==="signup"){
      toast("Email berhasil diverifikasi! Akun kamu sudah aktif.");
    }
  }finally{
    window.history.replaceState(null,"",window.location.pathname);
  }
}
async function init(){
  const isAdminPage=document.body.classList.contains("admin-entry");
  const isQrisPage=document.body.classList.contains("qris-page");
  if(!sb){
    renderSetupNotice();
    if(isAdminPage)openModal("loginModal");
    if(isQrisPage)renderQrisPage();
    initReveal();
    return;
  }
  if(!isAdminPage&&!isQrisPage)await handleAuthCallbackOnHome();
  if(!isAdminPage) await loadPublicData();
  if(isQrisPage) renderQrisPage();
  const {data:{session}}=await sb.auth.getSession();
  if(isAdminPage){
    if(session&&isAdminUser(session.user))showAdmin();
    else{
      openModal("loginModal");
      if(session&&!isAdminUser(session.user))message("loginMessage","Akun yang sedang aktif adalah akun penyewa. Masuk dengan akun admin.");
    }
  }else{
    renderVisitorAuth(session);
  }
  sb.auth.onAuthStateChange((_event,session)=>{
    if(isAdminPage){
      if(session&&isAdminUser(session.user))showAdmin();
    }else{
      renderVisitorAuth(session);
    }
  });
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
  if(error){
    if($("propertyGrid"))$("propertyGrid").innerHTML=`<div class="empty-state"><h3>Data belum dapat dimuat</h3><p>${escapeHtml(error.message)}</p></div>`;
    else console.error("Gagal memuat properti:",error);
  }
  if(merr)console.error("Gagal memuat metode pembayaran:",merr);
  properties=rows||[];owner=settings||{};methods=mrows||[];
  if(!methods.length&&(owner.nama_bank||owner.nomor_rekening||owner.qris_url)){methods=[{id:"legacy",jenis:owner.qris_url&&!owner.nama_bank?"qris":"bank",nama:owner.nama_bank||"QRIS Pemilik",nomor:owner.nomor_rekening,atas_nama:owner.nama_rekening,qr_url:owner.qris_url}]}
  renderProperties();renderOwnerPublic();
}
function getQrisPageUrl(id){
  return id!==undefined&&id!==null?`qris.html?id=${encodeURIComponent(id)}`:"qris.html";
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
    html+=qrisMethods.map(m=>{
      const qrisHref=getQrisPageUrl(m.id);
      return `<div class="payment-bank payment-qris-card" data-qris-href="${escapeHtml(qrisHref)}" role="link" tabindex="0" aria-label="Buka halaman QRIS ${escapeHtml(m.nama)}"><span class="payment-icon">⬛</span><div class="payment-label">QRIS</div><h3>${escapeHtml(m.nama)}</h3>${m.atas_nama?`<div class="account-holder">Atas nama ${escapeHtml(m.atas_nama)}</div>`:""}${m.qr_url?`<a href="${escapeHtml(qrisHref)}" class="qris-card-preview" title="Klik untuk masuk ke halaman QRIS"><img src="${escapeHtml(m.qr_url)}" alt="QRIS ${escapeHtml(m.nama)}" class="qris-image"><span class="qris-open-hint">Ketuk QRIS untuk buka halaman penuh ↗</span></a><div class="qris-card-actions"><a href="${escapeHtml(qrisHref)}" class="btn btn-primary btn-small">Buka Halaman QRIS ↗</a><button type="button" class="btn btn-outline btn-small" data-download-qr="${escapeHtml(m.qr_url)}" data-download-name="QRIS-${escapeHtml(m.nama)}">⬇ Unduh QRIS</button></div>`:`<a href="${escapeHtml(qrisHref)}" class="qris-card-preview"><div class="qris-placeholder" style="margin-top:14px">QR<br><small>Belum tersedia</small></div></a>`}</div>`;
    }).join("");
  }
  wrap.innerHTML=html;
  wrap.querySelectorAll("[data-copy]").forEach(b=>b.addEventListener("click",async e=>{e.stopPropagation();try{await navigator.clipboard.writeText(b.dataset.copy);toast("Nomor berhasil disalin.")}catch{toast("Tidak dapat menyalin otomatis.")}}));
  wrap.querySelectorAll("[data-download-qr]").forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();downloadQris(b.dataset.downloadQr,b.dataset.downloadName)}));
  wrap.querySelectorAll(".payment-qris-card[data-qris-href]").forEach(card=>{
    card.addEventListener("click",e=>{
      if(e.target.closest("button,a"))return;
      window.location.href=card.dataset.qrisHref;
    });
    card.addEventListener("keydown",e=>{
      if((e.key==="Enter"||e.key===" ")&&!e.target.closest("button,a")){
        e.preventDefault();
        window.location.href=card.dataset.qrisHref;
      }
    });
  });
}
function getFileExtFromMime(mime,url){
  const map={"image/png":"png","image/jpeg":"jpg","image/jpg":"jpg","image/webp":"webp","image/gif":"gif","image/svg+xml":"svg"};
  if(mime&&map[mime.toLowerCase()])return map[mime.toLowerCase()];
  const match=String(url||"").split("?")[0].match(/\.([a-zA-Z0-9]{2,5})$/);
  return match?match[1].toLowerCase():"jpg";
}
async function downloadQris(url,name){
  if(!url){toast("Gambar QRIS belum tersedia.");return}
  try{
    toast("Mengunduh gambar QRIS...");
    const res=await fetch(url);
    if(!res.ok)throw new Error("Gagal mengambil gambar ("+res.status+")");
    const blob=await res.blob();
    const ext=getFileExtFromMime(blob.type,url);
    const safeName=String(name||"qris").replace(/[^a-zA-Z0-9-_]+/g,"-").replace(/^-+|-+$/g,"")||"qris";
    const objectUrl=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=objectUrl;
    a.download=`${safeName}.${ext}`;
    document.body.appendChild(a);a.click();document.body.removeChild(a);
    setTimeout(()=>URL.revokeObjectURL(objectUrl),1000);
    toast("QRIS berhasil diunduh.");
  }catch(e){
    window.open(url,"_blank","noopener");
    toast("Membuka QRIS di tab baru untuk disimpan ("+e.message+").");
  }
}
function renderQrisPage(selectedId){
  const container=$("qrisPageContent");if(!container)return;
  const qrisMethods=methods.filter(m=>m.jenis==="qris"||!!m.qr_url);
  if(!qrisMethods.length){
    container.innerHTML=`<div class="qris-empty-card"><div class="empty-icon">⬛</div><h3>QRIS belum tersedia</h3><p>Pemilik kontrakan belum mengunggah gambar QRIS. Silakan periksa metode pembayaran lainnya atau hubungi pemilik.</p><div class="qris-empty-actions"><a class="btn btn-primary btn-small" href="index.html#pembayaran">Lihat Metode Pembayaran Lain</a><a class="btn btn-outline btn-small" href="index.html">Kembali ke Beranda</a></div></div>`;
    return;
  }
  const paramId=selectedId??new URLSearchParams(window.location.search).get("id");
  const active=qrisMethods.find(m=>String(m.id)===String(paramId))||qrisMethods[0];
  const waHref=owner.whatsapp?`https://wa.me/${owner.whatsapp.replace(/\D/g,"")}?text=${encodeURIComponent("Halo, saya ingin mengonfirmasi pembayaran melalui QRIS ("+(active.nama||"QRIS")+").")}`:"";
  const switcher=qrisMethods.length>1?`<div class="qris-switcher">${qrisMethods.map(m=>`<button type="button" class="qris-switch-btn ${String(m.id)===String(active.id)?"active":""}" data-qris-switch="${escapeHtml(m.id)}">${escapeHtml(m.nama||"QRIS")}</button>`).join("")}</div>`:"";
  container.innerHTML=`${switcher}<div class="qris-showcase"><div class="qris-viewer-card"><div class="payment-label">QRIS RESMI</div><h2>${escapeHtml(active.nama||"QRIS Pembayaran")}</h2>${active.atas_nama?`<div class="qris-merchant">Atas nama <b>${escapeHtml(active.atas_nama)}</b></div>`:(owner.nama_pemilik?`<div class="qris-merchant">Pemilik: <b>${escapeHtml(owner.nama_pemilik)}</b></div>`:"")}<div class="qris-frame">${active.qr_url?`<img src="${escapeHtml(active.qr_url)}" alt="QRIS ${escapeHtml(active.nama)}" class="qris-large-img">`:`<div class="qris-placeholder">QR<br><small>Belum tersedia</small></div>`}</div>${active.qr_url?`<button type="button" class="btn btn-primary btn-full" id="qrisPageDownloadBtn">⬇ Unduh Gambar QRIS</button>`:`<p class="qris-missing-note">Gambar QRIS untuk metode ini belum diunggah.</p>`}</div><div class="qris-guide-card"><div class="eyebrow">PANDUAN TRANSAKSI</div><h3>Cara bayar pakai QRIS</h3><ol class="qris-steps"><li>Buka aplikasi mobile banking (BCA, Mandiri, BRI, BNI, dll) atau e-wallet (GoPay, OVO, DANA, ShopeePay).</li><li>Pilih menu <b>Scan QR / QRIS</b>, lalu pindai kode QR di samping atau pilih gambar dari galeri setelah menekan tombol <b>Unduh Gambar QRIS</b>.</li><li>Periksa kembali nama penerima agar sesuai sebelum memasukkan nominal pembayaran.</li><li>Simpan bukti transaksi dan konfirmasikan ke pemilik kontrakan.</li></ol><div class="qris-owner-box"><div><span>Pemilik kontrakan</span><b>${escapeHtml(owner.nama_pemilik||"RuangHuni")}</b></div>${waHref?`<a class="btn btn-outline btn-small" href="${escapeHtml(waHref)}" target="_blank" rel="noopener">Konfirmasi WhatsApp ↗</a>`:""}</div></div></div>`;
  $("qrisPageDownloadBtn")?.addEventListener("click",()=>downloadQris(active.qr_url,"QRIS-"+(active.nama||"RuangHuni")));
  container.querySelectorAll("[data-qris-switch]").forEach(btn=>btn.addEventListener("click",()=>{
    const nextId=btn.dataset.qrisSwitch;
    const nextUrl=getQrisPageUrl(nextId);
    window.history.replaceState(null,"",nextUrl);
    renderQrisPage(nextId);
  }));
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
  const paymentNote=methods.length?`<div class="payment-note"><b>Informasi pembayaran pemilik</b>${methods.map(m=>`<p>${escapeHtml(m.nama||"")} ${escapeHtml(m.nomor||"")}${m.atas_nama?` <small>(a.n. ${escapeHtml(m.atas_nama)})</small>`:""}</p>${m.qr_url?`<div class="detail-qris-box"><a href="${escapeHtml(getQrisPageUrl(m.id))}" title="Buka halaman QRIS"><img src="${escapeHtml(m.qr_url)}" alt="QR ${escapeHtml(m.nama)}" class="detail-qris-img"></a><div class="detail-qris-actions"><a class="btn btn-outline btn-small" href="${escapeHtml(getQrisPageUrl(m.id))}">Buka QRIS ↗</a><button type="button" class="btn btn-outline btn-small" data-download-qr="${escapeHtml(m.qr_url)}" data-download-name="QRIS-${escapeHtml(m.nama)}">⬇ Unduh QRIS</button></div></div>`:""}`).join("")}</div>`:"";
  $("detailContent").innerHTML=`<div class="detail-layout"><div><img class="detail-main-image" id="detailMainImage" src="${escapeHtml(photos[0]||placeholder)}" alt="${escapeHtml(p.nama)}"><div class="detail-thumbs">${photos.map((url,i)=>`<img class="${i===0?"active":""}" src="${escapeHtml(url)}" data-photo="${i}" alt="Foto ${i+1}">`).join("")}</div></div><div class="detail-copy"><div class="eyebrow">DETAIL PROPERTI</div><h2>${escapeHtml(p.nama)}</h2><div class="property-location">⌖ ${escapeHtml(p.alamat||"")}</div><div class="detail-price">${money(p.harga)} <small>/ bulan</small></div><div class="detail-meta"><span>⌂ ${p.jumlah_kamar||"-"} kamar</span><span>● Tersedia</span></div><h4>Fasilitas</h4><div class="facility-list">${fac.map(f=>`<span class="facility-chip">${escapeHtml(f)}</span>`).join("")||"Belum dicantumkan"}</div><h4>Deskripsi</h4><p>${escapeHtml(p.deskripsi||"Informasi detail belum ditambahkan oleh pemilik.")}</p><a class="btn btn-primary btn-full" href="${wa}" target="_blank" rel="noopener">Tanyakan via WhatsApp ↗</a>${paymentNote}</div></div>`;
  document.querySelectorAll("[data-photo]").forEach(t=>t.addEventListener("click",()=>{document.querySelectorAll("[data-photo]").forEach(x=>x.classList.remove("active"));t.classList.add("active");$("detailMainImage").src=photos[Number(t.dataset.photo)]}));
  $("detailContent").querySelectorAll("[data-download-qr]").forEach(b=>b.addEventListener("click",()=>downloadQris(b.dataset.downloadQr,b.dataset.downloadName)));
  addRentalActions(p);
  openModal("detailModal");
}
$("visitorLoginBtn")?.addEventListener("click",()=>openAuthModal("login"));
$("visitorRegisterBtn")?.addEventListener("click",()=>openAuthModal("register"));
document.querySelectorAll("[data-auth-tab]").forEach(b=>b.addEventListener("click",()=>switchAuthTab(b.dataset.authTab)));
document.querySelectorAll("[data-auth-switch]").forEach(b=>b.addEventListener("click",()=>switchAuthTab(b.dataset.authSwitch)));
$("visitorLogoutBtn")?.addEventListener("click",async()=>{
  if(!sb)return;
  await sb.auth.signOut();
  renderVisitorAuth(null);
  toast("Kamu telah keluar dari akun.");
});
async function resendSignupVerification(email,msgId,btn){
  if(!sb||!email){message(msgId,"Masukkan email terlebih dahulu untuk mengirim ulang verifikasi.");return}
  if(btn){btn.disabled=true;btn.textContent="Mengirim ulang..."}
  try{
    const {error}=await sb.auth.resend({
      type:"signup",
      email,
      options:{emailRedirectTo:getVerificationRedirectUrl()}
    });
    if(error){
      message(msgId,"Gagal mengirim ulang kode verifikasi: "+error.message);
    }else{
      message(msgId,"Kode verifikasi dikirim ulang ke "+email+". Cek Inbox atau folder Spam Gmail.",true);
    }
  }finally{
    if(btn){btn.disabled=false;btn.textContent="Kirim ulang kode verifikasi"}
  }
}
$("authLoginForm")?.addEventListener("submit",async e=>{
  e.preventDefault();
  if(!sb){message("authLoginMessage","Konfigurasi Supabase belum diisi.");return}
  const btn=$("authLoginSubmit");btn.disabled=true;btn.textContent="Memeriksa...";
  message("authLoginMessage","");
  $("openOtpFromLoginBtn")?.classList.add("hidden");
  try{
    const {data,error}=await sb.auth.signInWithPassword({
      email:$("authLoginEmail").value.trim(),
      password:$("authLoginPassword").value
    });
    if(error){
      const needsConfirm=/confirm/i.test(error.message||"");
      if(needsConfirm){
        lastSignupEmail=$("authLoginEmail").value.trim();
        message("authLoginMessage","Email belum diverifikasi. Klik tombol di bawah untuk masukkan kode verifikasi dari email.");
        $("openOtpFromLoginBtn")?.classList.remove("hidden");
      }else{
        message("authLoginMessage","Gagal masuk: "+error.message);
      }
      return;
    }
    closeModal("authModal");
    $("authLoginForm").reset();
    renderVisitorAuth(data.session);
    toast("Berhasil masuk ke RuangHuni.");
    await runPendingAfterAuth();
  }finally{btn.disabled=false;btn.textContent="Masuk Sekarang ↗"}
});
// Dari login: user belum verifikasi → tampilkan langkah OTP memakai email login
$("openOtpFromLoginBtn")?.addEventListener("click",()=>{
  const email=$("authLoginEmail")?.value.trim()||lastSignupEmail;
  lastSignupEmail=email;
  switchAuthTab("register");
  showRegisterOtpStep(email);
  if($("authOtpEmailInput"))$("authOtpEmailInput").value=email;
  $("otpEmailFieldWrap")?.classList.remove("hidden");
});
$("authRegisterForm")?.addEventListener("submit",async e=>{
  e.preventDefault();
  if(!sb){message("authRegisterMessage","Konfigurasi Supabase belum diisi.");return}
  const name=$("authRegisterName").value.trim();
  const phone=$("authRegisterPhone").value.trim();
  const email=$("authRegisterEmail").value.trim();
  const password=$("authRegisterPassword").value;
  const confirm=$("authRegisterConfirm").value;
  if(password.length<8){message("authRegisterMessage","Password minimal 8 karakter.");return}
  if(password!==confirm){message("authRegisterMessage","Konfirmasi password tidak cocok.");return}
  const btn=$("authRegisterSubmit");btn.disabled=true;btn.textContent="Mengirim kode...";
  message("authRegisterMessage","");
  try{
    const {data,error}=await sb.auth.signUp({
      email,
      password,
      options:{
        data:{full_name:name,phone,account_type:"penyewa"},
        emailRedirectTo:getVerificationRedirectUrl()
      }
    });
    if(error){message("authRegisterMessage","Gagal mendaftar: "+error.message);return}
    lastSignupEmail=email;
    if(Array.isArray(data?.user?.identities)&&data.user.identities.length===0){
      message("authRegisterMessage","Email ini sudah terdaftar. Silakan masuk dengan akun tersebut.");
      return;
    }
    if(data.session){
      // Konfirmasi email dimatikan di Supabase: akun langsung aktif
      closeModal("authModal");
      $("authRegisterForm").reset();
      renderVisitorAuth(data.session);
      toast("Pendaftaran berhasil! Selamat datang, "+name+".");
      await runPendingAfterAuth();
    }else{
      // Konfirmasi email aktif: tampilkan langkah kode verifikasi
      $("authRegisterForm").reset();
      showRegisterOtpStep(email);
      if($("authOtpEmailInput"))$("authOtpEmailInput").value=email;
      $("otpEmailFieldWrap")?.classList.add("hidden");
      message("authOtpMessage","Kode verifikasi dikirim ke "+email+". Cek Inbox atau Spam Gmail.",true);
    }
  }finally{btn.disabled=false;btn.textContent="Kirim Kode Verifikasi ↗"}
});
$("resendOtpBtn")?.addEventListener("click",e=>{
  resendSignupVerification(lastSignupEmail,"authOtpMessage",e.currentTarget);
});
$("backToRegisterBtn")?.addEventListener("click",()=>switchAuthTab("register"));
$("authOtpForm")?.addEventListener("submit",async e=>{
  e.preventDefault();
  if(!sb){message("authOtpMessage","Konfigurasi Supabase belum diisi.");return}
  const email=($("authOtpEmailInput")?.value.trim())||lastSignupEmail;
  const token=($("authOtpCode")?.value||"").trim();
  if(!email){message("authOtpMessage","Email pendaftaran belum diketahui. Isi email terlebih dahulu.");return}
  if(!token){message("authOtpMessage","Masukkan kode verifikasi dari email.");return}
  const btn=$("authOtpSubmit");btn.disabled=true;btn.textContent="Memverifikasi...";
  message("authOtpMessage","");
  try{
    let {data,error}=await sb.auth.verifyOtp({email,token,type:"signup"});
    if(error&&/not_found|expired/i.test(error.message||"")){
      ({data,error}=await sb.auth.verifyOtp({email,token,type:"email"}));
    }
    if(error){message("authOtpMessage","Kode verifikasi tidak valid atau kedaluwarsa: "+error.message);return}
    $("authOtpCode").value="";
    toast("Email berhasil diverifikasi! Akun kamu sudah aktif.");
    renderVisitorAuth(data?.session||null);
    closeModal("authModal");
    await runPendingAfterAuth();
  }finally{btn.disabled=false;btn.textContent="Verifikasi & Aktifkan Akun ↗"}
});
$("loginForm")?.addEventListener("submit",async e=>{
  e.preventDefault();if(!sb){message("loginMessage","Konfigurasi Supabase belum diisi.");return}
  message("loginMessage","Memeriksa akun...");
  const {data,error}=await sb.auth.signInWithPassword({email:$("loginEmail").value,password:$("loginPassword").value});
  if(error){message("loginMessage","Login gagal: "+error.message);return}
  if(!isAdminUser(data.user)){
    await sb.auth.signOut();
    message("loginMessage","Akun ini terdaftar sebagai penyewa. Gunakan akun admin untuk masuk dashboard.");
    return;
  }
  closeModal("loginModal");showAdmin();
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
    const redirectTo=new URL("reset-password.html",window.location.href).href;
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
$("viewSite")?.addEventListener("click",()=>{window.location.href="index.html"});
$("logoutBtn")?.addEventListener("click",async()=>{await sb.auth.signOut();window.location.href="index.html"});
$("addProperty")?.addEventListener("click",()=>newProperty());$("quickAdd")?.addEventListener("click",()=>newProperty());
function newProperty(){resetPropertyForm();$("propertyModalTitle").textContent="Tambah kontrakan";openModal("propertyModal")}
function resetPropertyForm(){ $("propertyForm").reset();$("propertyId").value="";selectedPhotos=[];renderPhotoPreview();message("propertyMessage","");}
function editProperty(id){
  const p=properties.find(x=>String(x.id)===String(id));if(!p)return;
  resetPropertyForm();$("propertyModalTitle").textContent="Edit kontrakan";$("propertyId").value=p.id;$("propertyName").value=p.nama||"";$("propertyPrice").value=p.harga??"";$("propertyAddress").value=p.alamat||"";$("propertyStatus").value=p.status||"kosong";$("propertyRooms").value=p.jumlah_kamar??"";$("propertyDescription").value=p.deskripsi||"";$("propertyFacilities").value=(p.fasilitas||[]).join(", ");selectedPhotos=(p.foto_urls||[]).map(url=>({url,existing:true}));renderPhotoPreview();openModal("propertyModal");
}
$("propertyPhotos")?.addEventListener("change",e=>{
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
$("propertyForm")?.addEventListener("submit",async e=>{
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
$("ownerForm")?.addEventListener("submit",async e=>{
  e.preventDefault();message("ownerMessage","Menyimpan informasi...");
  try{
    const payload={id:1,nama_pemilik:$("ownerName").value.trim(),whatsapp:$("ownerPhone").value.trim()};
    const {error}=await sb.from(OWNER_TABLE).upsert(payload,{onConflict:"id"});if(error)throw error;
    owner=payload;fillOwnerForm();renderOwnerPublic();message("ownerMessage","Informasi pemilik berhasil disimpan.",true);toast("Profil pemilik diperbarui.");
  }catch(err){message("ownerMessage","Gagal menyimpan: "+err.message)}
});
/* ==================== PENGAJUAN SEWA / BERLANGGANAN ==================== */
function currentSession(){
  if(!sb)return Promise.resolve(null);
  return sb.auth.getSession().then(({data})=>data?.session||null);
}
function isEmailVerified(user){
  return !!user&&!!(user.email_confirmed_at||user.confirmed_at);
}
// Wajib punya akun terverifikasi sebelum mengajukan sewa / perpanjang
async function requireVerifiedAccount(contextText){
  const session=await currentSession();
  if(session?.user&&isEmailVerified(session.user))return session;
  return new Promise(resolve=>{
    requireAuth(contextText,()=>resolve(currentSession()));
    if(session?.user&&!isEmailVerified(session.user)){
      lastSignupEmail=session.user.email||"";
      switchAuthTab("register");
      showRegisterOtpStep(lastSignupEmail);
      if($("authOtpEmailInput"))$("authOtpEmailInput").value=lastSignupEmail;
      $("otpEmailFieldWrap")?.classList.remove("hidden");
      message("authOtpMessage","Akunmu belum terverifikasi. Masukkan kode verifikasi yang dikirim ke email.");
    }
  });
}
function openRentalModal(property,type="sewa"){
  if(!property)return;
  $("rentalPropertyId").value=property.id;
  $("rentalType").value=type||"sewa";
  $("rentalDuration").value="1";
  $("rentalStartDate").value=new Date().toISOString().slice(0,10);
  $("rentalNotes").value="";
  $("rentalForm")?.classList.remove("hidden");
  $("rentalSuccessPanel")?.classList.add("hidden");
  message("rentalMessage","");
  const label=(property.nama||"Kontrakan")+" — "+money(property.harga)+" / bulan";
  if($("rentalPropertySummary"))$("rentalPropertySummary").textContent=label;
  if($("rentalModalTitle"))$("rentalModalTitle").textContent=type==="perpanjang"?"Tambah Masa Tinggal":"Sewa / Berlangganan Kamar";
  updateRentalTotal();
  openModal("rentalModal");
}
function updateRentalTotal(){
  const p=properties.find(x=>String(x.id)===String($("rentalPropertyId").value));
  const months=Number($("rentalDuration").value||1);
  if($("rentalTotalPreview"))$("rentalTotalPreview").textContent=money((p?.harga||0)*months);
}
["rentalDuration"].forEach(id=>$(id)?.addEventListener("change",updateRentalTotal));
// Tombol sewa/perpanjang di halaman detail properti
function addRentalActions(p){
  const detail=$("detailContent");
  if(!detail)return;
  const wrap=document.createElement("div");
  wrap.className="detail-rental-actions";
  wrap.style.cssText="display:grid;gap:9px;margin-top:14px";
  wrap.innerHTML=`<button type="button" class="btn btn-primary btn-full" data-rent-sewa="${p.id}">Sewa / Berlangganan Kamar ↗</button><button type="button" class="btn btn-outline btn-full" data-rent-perpanjang="${p.id}">Tambah Masa Tinggal ↗</button>`;
  detail.appendChild(wrap);
  wrap.querySelectorAll("[data-rent-sewa],[data-rent-perpanjang]").forEach(b=>b.addEventListener("click",async()=>{
    const type=b.dataset.rentSewa!==undefined?"sewa":"perpanjang";
    const session=await requireVerifiedAccount(type==="perpanjang"
      ?"Untuk menambah masa tinggal, kamu harus masuk ke akun penyewa yang sudah terverifikasi."
      :"Untuk menyewa / berlangganan kamar, kamu harus masuk atau daftar akun penyewa. Akun baru diverifikasi dengan kode verifikasi email.");
    if(!session?.user){toast("Masuk ke akun terlebih dahulu.");return}
    closeModal("detailModal");
    openRentalModal(p,type);
  }));
}
$("rentalForm")?.addEventListener("submit",async e=>{
  e.preventDefault();
  if(!sb){message("rentalMessage","Konfigurasi Supabase belum diisi.");return}
  const session=await currentSession();
  if(!session?.user){message("rentalMessage","Sesi berakhir. Masuk kembali ke akunmu.");return}
  const p=properties.find(x=>String(x.id)===String($("rentalPropertyId").value));
  if(!p){message("rentalMessage","Properti tidak ditemukan.");return}
  const jenis=$("rentalType").value;
  const durasi=Number($("rentalDuration").value||1);
  const total=(p.harga||0)*durasi;
  const btn=$("rentalSubmitBtn");btn.disabled=true;btn.textContent="Mengirim pengajuan...";
  message("rentalMessage","");
  try{
    const payload={
      user_id:session.user.id,
      kontrakan_id:p.id,
      nama_kontrakan:p.nama||"",
      jenis,durasi_bulan:durasi,total_harga:total,
      tanggal_mulai:$("rentalStartDate").value||null,
      catatan:$("rentalNotes").value.trim(),
      nama_penyewa:session.user.user_metadata?.full_name||"",
      email_penyewa:session.user.email||"",
      whatsapp_penyewa:session.user.user_metadata?.phone||"",
      status:"menunggu"
    };
    const {error}=await sb.from(SEWA_TABLE).insert(payload);
    if(error)throw error;
    $("rentalForm").classList.add("hidden");
    $("rentalSuccessPanel").classList.remove("hidden");
    const wa=owner.whatsapp?`https://wa.me/${owner.whatsapp.replace(/\D/g,"")}?text=${encodeURIComponent("Halo, saya "+payload.nama_penyewa+" mengajukan "+(jenis==="perpanjang"?"perpanjangan":"sewa")+" "+p.nama+" selama "+durasi+" bulan.")}`:"#";
    if($("rentalWhatsappLink"))$("rentalWhatsappLink").href=wa;
    if($("rentalSuccessSummary"))$("rentalSuccessSummary").innerHTML=`<b>Pengajuan terkirim!</b><br>${escapeHtml(p.nama)} • ${durasi} bulan • ${money(total)}<br>Status: menunggu persetujuan pemilik.`;
    toast("Pengajuan berhasil dikirim.");
  }catch(err){
    message("rentalMessage","Gagal mengirim pengajuan: "+err.message);
  }finally{btn.disabled=false;btn.textContent="Konfirmasi Pengajuan ↗"}
});
$("openMyRentalsFromSuccess")?.addEventListener("click",()=>{closeModal("rentalModal");openMyRentals()});
$("myRentalsBtn")?.addEventListener("click",async()=>{
  const session=await requireVerifiedAccount("Masuk ke akunmu untuk melihat riwayat pengajuan sewa.");
  if(!session?.user){toast("Masuk ke akun terlebih dahulu.");return}
  openMyRentals();
});
const STATUS_LABEL={menunggu:"MENUNGGU",disetujui:"DISETUJUI",aktif:"AKTIF",ditolak:"DITOLAK",selesai:"SELESAI"};
async function openMyRentals(){
  openModal("myRentalsModal");
  const wrap=$("myRentalsList");
  wrap.innerHTML='<div class="empty-state"><div class="loader"></div><p>Memuat riwayat sewa...</p></div>';
  const {data:rows,error}=await sb.from(SEWA_TABLE).select("*").order("created_at",{ascending:false});
  if(error){wrap.innerHTML=`<div class="empty-state"><p>${escapeHtml(error.message)}</p></div>`;return}
  if(!rows?.length){wrap.innerHTML='<div class="empty-state"><div class="empty-icon">⌂</div><h3>Belum ada pengajuan</h3><p>Ajukan sewa kamar dari halaman detail kontrakan.</p></div>';return}
  wrap.innerHTML=rows.map(r=>`<div class="rental-history-item"><div class="rental-history-info"><b>${escapeHtml(r.nama_kontrakan||"Kontrakan")} · ${r.jenis==="perpanjang"?"Perpanjangan":"Sewa baru"}</b><small>${r.durasi_bulan} bulan • ${money(r.total_harga)}${r.tanggal_mulai?" • mulai "+r.tanggal_mulai:""}</small></div><span class="rental-history-status status-${escapeHtml(r.status)}">${STATUS_LABEL[r.status]||r.status}</span></div>`).join("");
}

init();