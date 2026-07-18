const PUB_ID = "2PACX-1vSa-6b_1Gm0JycN77x3VbbLzWNA5ye9yrjG41w1Vzc_02ud7GeEINlEDzj3oDMWuwTwLLgbjjTAm9to";
const CSV_URL = `https://docs.google.com/spreadsheets/d/e/${PUB_ID}/pub?output=csv`;

function parseCSV(text){
  const rows = [];
  let row = [], field = "", inQuotes = false;
  for(let i = 0; i < text.length; i++){
    const c = text[i];
    if(inQuotes){
      if(c === '"'){
        if(text[i+1] === '"'){ field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else {
      if(c === '"') inQuotes = true;
      else if(c === ','){ row.push(field); field = ""; }
      else if(c === '\n'){ row.push(field); rows.push(row); row = []; field = ""; }
      else if(c === '\r'){ /* skip */ }
      else field += c;
    }
  }
  if(field.length || row.length){ row.push(field); rows.push(row); }
  return rows;
}

const gallery   = document.getElementById("gallery");
const lightbox  = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");
let photos = [];
let currentIndex = 0;

function extractDriveId(url){
  if(!url) return null;
  let m = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if(m) return m[1];
  m = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if(m) return m[1];
  return null;
}

function driveImageUrl(url){
  const id = extractDriveId(url);
  if(!id) return url;
  return `https://lh3.googleusercontent.com/d/${id}=w1600`;
}

async function loadSheet(){
  const res = await fetch(CSV_URL);
  const text = await res.text();
  const rows = parseCSV(text);

  const header = (rows[0] || []).map(h => h.trim().toLowerCase());
  const hasHeader = header.includes("id") || header.includes("keterangan foto") || header.includes("link foto");
  const dataRows = hasHeader ? rows.slice(1) : rows;

  photos = dataRows.map(r => ({
    id: r[0] || "",
    keterangan: r[1] || "",
    link: r[2] || ""
  })).filter(p => p.link);

  renderGallery();
}

function renderGallery(){
  gallery.innerHTML = "";
  photos.forEach((p, idx) => {
    const div = document.createElement("div");
    div.className = "break-inside-avoid mb-3 rounded-lg overflow-hidden bg-neutral-900 cursor-zoom-in";
    const img = document.createElement("img");
    img.src = driveImageUrl(p.link);
    img.alt = p.keterangan || "";
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.className = "block w-full h-auto";
    div.appendChild(img);
    div.addEventListener("click", () => openLightbox(idx));
    gallery.appendChild(div);
  });
}

function openLightbox(idx){
  currentIndex = idx;
  updateLightbox();
  lightbox.classList.remove("hidden");
  lightbox.classList.add("flex");
}

function updateLightbox(){
  const p = photos[currentIndex];
  lightboxImg.src = driveImageUrl(p.link);
  lightboxImg.alt = p.keterangan || "";
}

function closeLightbox(){
  lightbox.classList.add("hidden");
  lightbox.classList.remove("flex");
}

document.getElementById("closeBtn").addEventListener("click", closeLightbox);
lightbox.addEventListener("click", (e) => { if(e.target === lightbox) closeLightbox(); });

document.getElementById("prevBtn").addEventListener("click", (e) => {
  e.stopPropagation();
  currentIndex = (currentIndex - 1 + photos.length) % photos.length;
  updateLightbox();
});
document.getElementById("nextBtn").addEventListener("click", (e) => {
  e.stopPropagation();
  currentIndex = (currentIndex + 1) % photos.length;
  updateLightbox();
});

document.addEventListener("keydown", (e) => {
  if(lightbox.classList.contains("hidden")) return;
  if(e.key === "Escape") closeLightbox();
  if(e.key === "ArrowLeft") document.getElementById("prevBtn").click();
  if(e.key === "ArrowRight") document.getElementById("nextBtn").click();
});

loadSheet();