/* ═══════════════════════════════════════════════════
   BAUPROTOKOLL APP — JAVASCRIPT
   Vollständige Logik: Projekte, Termine, Protokollpunkte,
   Export (DOCX/PDF), Diktat, lokale Speicherung
═══════════════════════════════════════════════════ */

// ─── STANDARD-GEWERKE ────────────────────────────────
const STANDARD_GEWERKE = [
  { nr: '00', name: 'Allgemeines' },
  { nr: '01', name: 'Gerüstbau' },
  { nr: '02', name: 'Dachdecker' },
  { nr: '03', name: 'Zimmermann' },
  { nr: '04', name: 'Klempner / Spengler' },
  { nr: '05', name: 'Fassade / WDVS' },
  { nr: '06', name: 'Fenster / Türen' },
  { nr: '07', name: 'Elektro' },
  { nr: '08', name: 'Heizung / Sanitär' },
  { nr: '09', name: 'Trockenbau' },
  { nr: '10', name: 'Maler' },
  { nr: '11', name: 'Sonstiges' },
];

// ─── STATE ─────────────────────────────────────────
let state = {
  projekte: [],             // Array aller Projekte
  aktiveProjektId: null,    // aktuell geöffnetes Projekt
  aktiversTerminIdx: null,  // aktuell bearbeiteter Termin
};

// Modal-Context
let modalContext = { gewerk: null, punktIdx: null };
let ergaenzungContext = { terminIdx: null, punktNr: null };

// ─── INIT ───────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  ladeDaten();
  renderProjektliste();
  renderGewerkeFormular();
});

// ─── LOKALE SPEICHERUNG ─────────────────────────────
function ladeDaten() {
  const raw = localStorage.getItem('bauprotokoll_v2');
  if (raw) {
    try { state = JSON.parse(raw); } catch(e) {}
  }
}
function speichereDaten() {
  localStorage.setItem('bauprotokoll_v2', JSON.stringify(state));
}

// ─── SCREENS ────────────────────────────────────────
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

// ─── PROJEKTLISTE ────────────────────────────────────
function renderProjektliste() {
  const liste = document.getElementById('projekt-liste');
  const empty = document.getElementById('empty-projekte');
  liste.querySelectorAll('.projekt-card').forEach(c => c.remove());

  if (state.projekte.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  state.projekte.forEach((p, idx) => {
    const anzTermine = p.termine ? p.termine.length : 0;
    const letztesProtokoll = anzTermine > 0
      ? `Protokoll Nr. ${anzTermine} · ${formatDatum(p.termine[anzTermine-1].datum)}`
      : 'Noch keine Termine';
    const card = document.createElement('div');
    card.className = 'projekt-card';
    card.innerHTML = `
      <div class="projekt-card-badge">${kuerzelAus(p.bezeichnung)}</div>
      <div class="projekt-card-info" style="cursor:pointer;" onclick="openProjekt(${idx})">
        <div class="projekt-card-name">${esc(p.bezeichnung)}</div>
        <div class="projekt-card-meta">${esc(p.objekt || '')} · ${letztesProtokoll}</div>
      </div>
      <button class="btn-edit-projekt" onclick="event.stopPropagation();projektBearbeiten(${idx})" title="Projektdaten bearbeiten">✎</button>
      <div class="projekt-card-arrow" style="cursor:pointer;" onclick="openProjekt(${idx})">›</div>
    `;
    liste.appendChild(card);
  });
}

function kuerzelAus(name) {
  if (!name) return '??';
  const woerter = name.trim().split(/\s+/);
  if (woerter.length === 1) return woerter[0].substring(0, 3).toUpperCase();
  return woerter.slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

// ─── NEUES PROJEKT FORMULAR ──────────────────────────
function renderGewerkeFormular() {
  const liste = document.getElementById('np-gewerke-liste');
  liste.innerHTML = '';
  STANDARD_GEWERKE.forEach((g, idx) => {
    addGewerkRow(g.nr, g.name);
  });
}

function addGewerkRow(nr = '', name = '', containerId = 'np-gewerke-liste') {
  const liste = document.getElementById(containerId);
  const row = document.createElement('div');
  row.className = 'gewerk-row';
  row.innerHTML = `
    <input type="text" placeholder="Nr." value="${esc(nr)}" class="g-nr" style="font-family:var(--mono);font-size:12px;">
    <input type="text" placeholder="Gewerk-Bezeichnung" value="${esc(name)}" class="g-name">
    <button class="btn-remove" onclick="this.parentElement.remove()">✕</button>
  `;
  liste.appendChild(row);
}
window.addGewerk = addGewerkRow;

function addBeteiligter() {
  const liste = document.getElementById('np-beteiligte-liste');
  const row = document.createElement('div');
  row.className = 'beteiligter-row';
  row.innerHTML = `
    <input type="text" placeholder="Name" class="b-name">
    <input type="text" placeholder="Firma / Institution" class="b-firma">
    <input type="text" placeholder="Kürzel" class="b-kuerzel" style="font-family:var(--mono);font-size:12px;">
    <input type="email" placeholder="E-Mail" class="b-email">
    <button class="btn-remove" onclick="this.parentElement.remove()">✕</button>
  `;
  liste.appendChild(row);
}
window.addBeteiligter = addBeteiligter;

// ─── PROJEKT BEARBEITEN ──────────────────────────────
function projektBearbeiten(idx) {
  state.aktiveProjektId = idx;
  const p = state.projekte[idx];

  document.getElementById('np-bezeichnung').value = p.bezeichnung || '';
  document.getElementById('np-bauherr').value = p.bauherr || '';
  document.getElementById('np-objekt').value = p.objekt || '';
  document.getElementById('np-ort').value = p.ort || '';
  document.getElementById('np-sachverhalt').value = p.sachverhalt || '';
  document.getElementById('np-buero').value = p.buero || '';
  document.getElementById('np-bearbeiter').value = p.bearbeiter || '';
  document.getElementById('np-email-buw').value = p.emailBuw || '';
  document.getElementById('np-onedrive').value = p.onedriveProjektordner || '';

  const gewerkeListe = document.getElementById('np-gewerke-liste');
  gewerkeListe.innerHTML = '';
  (p.gewerke || []).forEach(g => addGewerkRow(g.nr, g.name));

  const betListe = document.getElementById('np-beteiligte-liste');
  betListe.innerHTML = '';
  (p.beteiligte || []).forEach(b => {
    const row = document.createElement('div');
    row.className = 'beteiligter-row';
    row.innerHTML = `
      <input type="text" placeholder="Name" class="b-name" value="${esc(b.name || '')}">
      <input type="text" placeholder="Firma / Institution" class="b-firma" value="${esc(b.firma || '')}">
      <input type="text" placeholder="Kürzel" class="b-kuerzel" style="font-family:var(--mono);font-size:12px;" value="${esc(b.kuerzel || '')}">
      <input type="email" placeholder="E-Mail" class="b-email" value="${esc(b.email || '')}">
      <button class="btn-remove" onclick="this.parentElement.remove()">✕</button>
    `;
    betListe.appendChild(row);
  });

  const saveBtn = document.querySelector('#screen-neues-projekt .form-actions .btn-primary');
  saveBtn.textContent = 'Änderungen speichern';
  saveBtn.onclick = projektAktualisieren;
  document.querySelector('#screen-neues-projekt h1').textContent = 'Projekt bearbeiten';
  showScreen('screen-neues-projekt');
}
window.projektBearbeiten = projektBearbeiten;

function projektAktualisieren() {
  const bez = document.getElementById('np-bezeichnung').value.trim();
  if (!bez) { alert('Bitte Projektbezeichnung eingeben.'); return; }

  const gewerkeRows = document.querySelectorAll('#np-gewerke-liste .gewerk-row');
  const gewerke = [];
  gewerkeRows.forEach(row => {
    const nr = row.querySelector('.g-nr').value.trim();
    const name = row.querySelector('.g-name').value.trim();
    if (nr && name) gewerke.push({ nr, name });
  });

  const betRows = document.querySelectorAll('#np-beteiligte-liste .beteiligter-row');
  const beteiligte = [];
  betRows.forEach(row => {
    const name = row.querySelector('.b-name').value.trim();
    const firma = row.querySelector('.b-firma').value.trim();
    const kuerzel = row.querySelector('.b-kuerzel').value.trim();
    const email = row.querySelector('.b-email') ? row.querySelector('.b-email').value.trim() : '';
    if (name) beteiligte.push({ name, firma, kuerzel, email });
  });

  const p = state.projekte[state.aktiveProjektId];
  p.bezeichnung = bez;
  p.bauherr = document.getElementById('np-bauherr').value.trim();
  p.objekt = document.getElementById('np-objekt').value.trim();
  p.ort = document.getElementById('np-ort').value.trim();
  p.sachverhalt = document.getElementById('np-sachverhalt').value.trim();
  p.buero = document.getElementById('np-buero').value.trim();
  p.bearbeiter = document.getElementById('np-bearbeiter').value.trim();
  p.emailBuw = document.getElementById('np-email-buw').value.trim();
  p.onedriveProjektordner = document.getElementById('np-onedrive').value.trim();
  p.gewerke = gewerke;
  p.beteiligte = beteiligte;

  speichereDaten();
  renderProjektliste();

  const saveBtn = document.querySelector('#screen-neues-projekt .form-actions .btn-primary');
  saveBtn.textContent = 'Projekt anlegen';
  saveBtn.onclick = projektSpeichern;
  document.querySelector('#screen-neues-projekt h1').textContent = 'Neues Projekt';
  showScreen('screen-projekte');
}
window.projektAktualisieren = projektAktualisieren;

function projektSpeichern() {
  const bez = document.getElementById('np-bezeichnung').value.trim();
  if (!bez) { alert('Bitte Projektbezeichnung eingeben.'); return; }

  // Gewerke einlesen
  const gewerkeRows = document.querySelectorAll('#np-gewerke-liste .gewerk-row');
  const gewerke = [];
  gewerkeRows.forEach(row => {
    const nr = row.querySelector('.g-nr').value.trim();
    const name = row.querySelector('.g-name').value.trim();
    if (nr && name) gewerke.push({ nr, name });
  });

  // Beteiligte einlesen
  const betRows = document.querySelectorAll('#np-beteiligte-liste .beteiligter-row');
  const beteiligte = [];
  betRows.forEach(row => {
    const name = row.querySelector('.b-name').value.trim();
    const firma = row.querySelector('.b-firma').value.trim();
    const kuerzel = row.querySelector('.b-kuerzel').value.trim();
    const email = row.querySelector('.b-email') ? row.querySelector('.b-email').value.trim() : '';
    if (name) beteiligte.push({ name, firma, kuerzel, email });
  });

  const projekt = {
    id: Date.now().toString(),
    bezeichnung: bez,
    bauherr: document.getElementById('np-bauherr').value.trim(),
    objekt: document.getElementById('np-objekt').value.trim(),
    ort: document.getElementById('np-ort').value.trim(),
    sachverhalt: document.getElementById('np-sachverhalt').value.trim(),
    buero: document.getElementById('np-buero').value.trim(),
    bearbeiter: document.getElementById('np-bearbeiter').value.trim(),
    emailBuw: document.getElementById('np-email-buw').value.trim(),
    onedriveProjektordner: document.getElementById('np-onedrive').value.trim(),
    gewerke,
    beteiligte,
    termine: [],
  };

  state.projekte.push(projekt);
  speichereDaten();
  renderProjektliste();

  // Formular leeren
  ['np-bezeichnung','np-bauherr','np-objekt','np-ort','np-sachverhalt','np-buero','np-bearbeiter','np-email-buw']
    .forEach(id => document.getElementById(id).value = '');
  document.getElementById('np-beteiligte-liste').innerHTML = '';
  renderGewerkeFormular();

  showScreen('screen-projekte');
}
window.projektSpeichern = projektSpeichern;

// ─── PROJEKT ÖFFNEN ──────────────────────────────────
function openProjekt(idx) {
  state.aktiveProjektId = idx;
  const p = state.projekte[idx];

  document.getElementById('detail-kuerzel').textContent = kuerzelAus(p.bezeichnung);
  document.getElementById('detail-projektname').textContent = p.bezeichnung;
  document.getElementById('detail-objekt').textContent = (p.objekt || '') + (p.ort ? ', ' + p.ort : '');

  renderTerminliste(p);
  showScreen('screen-projekt-detail');
}
window.openProjekt = openProjekt;

function renderTerminliste(p) {
  const container = document.getElementById('protokoll-timeline');
  container.querySelectorAll('.termin-card').forEach(c => c.remove());
  const empty = document.getElementById('empty-termine');

  if (!p.termine || p.termine.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  p.termine.forEach((termin, idx) => {
    const alleErledigt = alleTerminpunkteErledigt(termin);
    const card = document.createElement('div');
    card.className = 'termin-card' + (alleErledigt ? ' termin-eingeklappt' : '');
    card.innerHTML = `
      <div class="termin-card-header" onclick="toggleTerminCard(this)">
        <span class="termin-card-nr">Nr. ${idx+1}</span>
        <span class="termin-card-date">${formatDatum(termin.datum)}</span>
        <span class="termin-card-status">${alleErledigt ? '✓ Alle erledigt' : countOffene(termin) + ' offen'}</span>
        <span class="termin-card-arrow">›</span>
      </div>
      <div class="termin-card-body">
        <div style="display:flex;gap:10px;margin-top:4px;">
          <button class="btn-secondary" style="font-size:13px;" onclick="openTermin(${idx})">Öffnen & Bearbeiten</button>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

function toggleTerminCard(header) {
  header.closest('.termin-card').classList.toggle('open');
}
window.toggleTerminCard = toggleTerminCard;

function alleTerminpunkteErledigt(termin) {
  if (!termin.punkte || termin.punkte.length === 0) return false;
  return termin.punkte.every(p => p.erledigt);
}

function countOffene(termin) {
  if (!termin.punkte) return 0;
  return termin.punkte.filter(p => !p.erledigt).length;
}

// ─── NEUER TERMIN ────────────────────────────────────
function neuerTermin() {
  const p = state.projekte[state.aktiveProjektId];
  const nr = (p.termine ? p.termine.length : 0) + 1;
  const heute = new Date().toISOString().split('T')[0];

  const termin = {
    nr,
    datum: heute,
    kw: getKW(new Date()),
    wetter: '',
    bautagebuch: {},
    fotolink: '',
    punkte: [],
  };

  if (!p.termine) p.termine = [];
  p.termine.push(termin);
  speichereDaten();

  state.aktiversTerminIdx = p.termine.length - 1;
  renderTerminScreen();
  showScreen('screen-termin');
}
window.neuerTermin = neuerTermin;

function openTermin(idx) {
  state.aktiversTerminIdx = idx;
  renderTerminScreen();
  showScreen('screen-termin');
}
window.openTermin = openTermin;

// ─── TERMIN SCREEN RENDERN ───────────────────────────
function renderTerminScreen() {
  const p = state.projekte[state.aktiveProjektId];
  const termin = p.termine[state.aktiversTerminIdx];

  // Metadaten
  document.getElementById('t-nummer').textContent = 'Nr. ' + termin.nr;
  document.getElementById('t-datum').value = termin.datum;
  document.getElementById('t-datum').onchange = (e) => {
    termin.datum = e.target.value;
    termin.kw = getKW(new Date(e.target.value));
    document.getElementById('t-kw').textContent = 'KW ' + termin.kw;
    speichereDaten();
  };
  document.getElementById('t-kw').textContent = 'KW ' + termin.kw;
  document.getElementById('t-fotolink').value = termin.fotolink || '';
  document.getElementById('t-fotolink').onchange = (e) => {
    termin.fotolink = e.target.value;
    speichereDaten();
  };

  // Temperatur
  const tempInput = document.getElementById('t-temperatur');
  tempInput.value = termin.temperatur !== undefined ? termin.temperatur : '';
  document.getElementById('wetter-status').textContent = '';

  // Wetter
  document.querySelectorAll('.wetter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.wetter === termin.wetter);
  });

  // Verteiler / Teilnahme
  const verteilerListe = document.getElementById('verteiler-liste');
  verteilerListe.innerHTML = '';
  if (!termin.verteiler) termin.verteiler = {};

  // Alle Beteiligten – Verteiler-Checkbox standardmäßig aktiviert
  (p.beteiligte || []).forEach((b, idx) => {
    const key = b.kuerzel || b.name;
    // Beim ersten Öffnen: Verteiler vorbelegt, Teilnahme leer
    if (!(key in termin.verteiler)) {
      termin.verteiler[key] = { teilnahme: false, verteiler: true };
    }
    const vt = termin.verteiler[key];
    const uid = `vt_${idx}`;
    const row = document.createElement('div');
    row.className = 'verteiler-row';
    row.innerHTML = `
      <div>
        <div class="vt-name">${esc(b.name)}</div>
        <div class="vt-sub">${esc(b.firma || '')}${b.kuerzel ? ' · ' + esc(b.kuerzel) : ''}${b.email ? ' · ' + esc(b.email) : ''}</div>
      </div>
      <div class="vt-check-wrap">
        <input type="checkbox" id="${uid}_tn" ${vt.teilnahme ? 'checked' : ''}
          onchange="updateVerteiler('${esc(key)}','teilnahme',this.checked)">
      </div>
      <div class="vt-check-wrap">
        <input type="checkbox" id="${uid}_vt" ${vt.verteiler ? 'checked' : ''}
          onchange="updateVerteiler('${esc(key)}','verteiler',this.checked)">
      </div>
    `;
    verteilerListe.appendChild(row);
  });
  speichereDaten();

  // Bautagebuch
  const btbContainer = document.getElementById('bautagebuch-firmen');
  btbContainer.innerHTML = '';
  const firmen = p.gewerke
    .filter(g => g.nr !== '00' && g.nr !== '11')
    .slice(0, 6);
  // + beteiligte Firmen
  p.beteiligte && p.beteiligte.forEach(b => {
    if (!firmen.find(f => f.name === b.firma)) {
      firmen.push({ nr: b.kuerzel || '?', name: b.firma || b.name });
    }
  });

  // Kopfzeile Bautagebuch
  const btbHeader = document.createElement('div');
  btbHeader.className = 'btb-header-row';
  btbHeader.innerHTML = `
    <span class="btb-firma-name"></span>
    <span class="btb-col-label">AK</span>
    <span class="btb-col-label">GF</span>
    <span class="btb-col-label btb-col-tat">Aktuelle Tätigkeit</span>
  `;
  btbContainer.appendChild(btbHeader);

  firmen.forEach(firma => {
    const row = document.createElement('div');
    row.className = 'btb-firma-row';
    const key = firma.name;
    // Migriere alten String-Wert zu Objekt
    let btbVal = termin.bautagebuch[key];
    if (typeof btbVal === 'string') {
      btbVal = { ak: 0, gf: false, taetigkeit: btbVal };
      termin.bautagebuch[key] = btbVal;
    }
    if (!btbVal) btbVal = { ak: 0, gf: false, taetigkeit: '' };

    const uid = 'btb_' + key.replace(/[^a-zA-Z0-9]/g, '_');
    row.innerHTML = `
      <span class="btb-firma-name">${esc(firma.name)}</span>
      <div class="btb-ak-wrap">
        <input type="number" min="0" max="99" class="btb-ak-input"
          value="${btbVal.ak || 0}"
          onchange="updateBautagebuchAK('${esc(key)}', this.value)">
      </div>
      <div class="btb-gf-wrap">
        <input type="checkbox" class="btb-gf-check" id="${uid}_gf"
          ${btbVal.gf ? 'checked' : ''}
          onchange="updateBautagebuchGF('${esc(key)}', this.checked)">
        <label for="${uid}_gf"></label>
      </div>
      <input type="text" class="btb-firma-input btb-col-tat" placeholder="z.B. Dachdeckerarbeiten"
        value="${esc(btbVal.taetigkeit || '')}"
        onchange="updateBautagebuchTat('${esc(key)}', this.value)">
    `;
    btbContainer.appendChild(row);
  });

  // Gewerk-Buttons
  const gewerkBtns = document.getElementById('gewerk-buttons');
  gewerkBtns.innerHTML = '';
  p.gewerke.forEach(g => {
    const btn = document.createElement('button');
    btn.className = 'gewerk-tag-btn';
    btn.textContent = g.nr + ' ' + g.name;
    btn.onclick = () => neuerPunkt(g);
    gewerkBtns.appendChild(btn);
  });

  // Alte Termine
  renderAlteTermine(p, termin);

  // Neue Punkte
  renderNeuePunkte(termin);
}

function updateVerteiler(key, field, val) {
  const p = state.projekte[state.aktiveProjektId];
  const termin = p.termine[state.aktiversTerminIdx];
  if (!termin.verteiler) termin.verteiler = {};
  if (!termin.verteiler[key]) termin.verteiler[key] = { teilnahme: false, verteiler: true };
  termin.verteiler[key][field] = val;
  speichereDaten();
}
window.updateVerteiler = updateVerteiler;

function updateBautagebuch(key, val) {
  // Legacy-Funktion, wird nicht mehr direkt genutzt
  const p = state.projekte[state.aktiveProjektId];
  const termin = p.termine[state.aktiversTerminIdx];
  if (typeof termin.bautagebuch[key] === 'object') {
    termin.bautagebuch[key].taetigkeit = val;
  } else {
    termin.bautagebuch[key] = { ak: 0, gf: false, taetigkeit: val };
  }
  speichereDaten();
}
window.updateBautagebuch = updateBautagebuch;

function updateBautagebuchAK(key, val) {
  const p = state.projekte[state.aktiveProjektId];
  const termin = p.termine[state.aktiversTerminIdx];
  if (typeof termin.bautagebuch[key] !== 'object') {
    termin.bautagebuch[key] = { ak: 0, gf: false, taetigkeit: '' };
  }
  termin.bautagebuch[key].ak = parseInt(val) || 0;
  speichereDaten();
}
window.updateBautagebuchAK = updateBautagebuchAK;

function updateBautagebuchGF(key, val) {
  const p = state.projekte[state.aktiveProjektId];
  const termin = p.termine[state.aktiversTerminIdx];
  if (typeof termin.bautagebuch[key] !== 'object') {
    termin.bautagebuch[key] = { ak: 0, gf: false, taetigkeit: '' };
  }
  termin.bautagebuch[key].gf = val;
  speichereDaten();
}
window.updateBautagebuchGF = updateBautagebuchGF;

function updateBautagebuchTat(key, val) {
  const p = state.projekte[state.aktiveProjektId];
  const termin = p.termine[state.aktiversTerminIdx];
  if (typeof termin.bautagebuch[key] !== 'object') {
    termin.bautagebuch[key] = { ak: 0, gf: false, taetigkeit: '' };
  }
  termin.bautagebuch[key].taetigkeit = val;
  speichereDaten();
}
window.updateBautagebuchTat = updateBautagebuchTat;

function setWetter(btn) {
  const p = state.projekte[state.aktiveProjektId];
  const termin = p.termine[state.aktiversTerminIdx];
  termin.wetter = btn.dataset.wetter;
  speichereDaten();
  document.querySelectorAll('.wetter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}
window.setWetter = setWetter;

function updateTemperatur(val) {
  const p = state.projekte[state.aktiveProjektId];
  const termin = p.termine[state.aktiversTerminIdx];
  termin.temperatur = val !== '' ? parseFloat(val) : undefined;
  speichereDaten();
}
window.updateTemperatur = updateTemperatur;

// ─── AUTOMATISCHER WETTER-ABRUF ─────────────────────
// Geocoding: Nominatim (OpenStreetMap) – kostenlos, kein API-Key
// Wetterdaten: Open-Meteo – kostenlos, kein API-Key
// Für vergangene Termine: historical API; für heute: forecast API

async function wetterAutomatisch() {
  const p = state.projekte[state.aktiveProjektId];
  const termin = p.termine[state.aktiversTerminIdx];
  const btn = document.getElementById('btn-wetter-auto');
  const status = document.getElementById('wetter-status');

  const adresse = [p.objekt, p.ort].filter(Boolean).join(', ');
  if (!adresse) {
    status.textContent = '⚠ Bitte zuerst Objekt/Ort im Projekt eintragen.';
    return;
  }

  btn.classList.add('loading');
  btn.textContent = '⏳ …';
  status.textContent = 'Koordinaten werden gesucht…';

  try {
    // 1. Geocoding: Adresse → Koordinaten
    const geoUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(adresse)}&format=json&limit=1`;
    const geoRes = await fetch(geoUrl, { headers: { 'Accept-Language': 'de' } });
    const geoData = await geoRes.json();

    if (!geoData || geoData.length === 0) {
      status.textContent = `⚠ Adresse nicht gefunden: "${adresse}"`;
      return;
    }

    const lat = parseFloat(geoData[0].lat);
    const lon = parseFloat(geoData[0].lon);
    const ortName = geoData[0].display_name.split(',')[0];
    status.textContent = `📍 ${ortName} (${lat.toFixed(3)}, ${lon.toFixed(3)}) – Wetterdaten werden geladen…`;

    // 2. Datum bestimmen
    const heute = new Date().toISOString().split('T')[0];
    const terminDatum = termin.datum;
    const istHistorisch = terminDatum < heute;

    let tempC, wetterCode;

    if (istHistorisch) {
      // Historical API: Tagesmitteltemperatur und Wettercode
      const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${terminDatum}&end_date=${terminDatum}&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=Europe%2FBerlin`;
      const res = await fetch(url);
      const data = await res.json();
      const max = data.daily.temperature_2m_max[0];
      const min = data.daily.temperature_2m_min[0];
      tempC = Math.round((max + min) / 2 * 2) / 2; // Mittel, auf 0.5 gerundet
      wetterCode = data.daily.weathercode[0];
    } else {
      // Forecast/current API: aktuelle Temperatur
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weathercode&timezone=Europe%2FBerlin`;
      const res = await fetch(url);
      const data = await res.json();
      tempC = Math.round(data.current.temperature_2m * 2) / 2;
      wetterCode = data.current.weathercode;
    }

    // 3. Wettercode → Emoji + Bezeichnung
    const wetter = wetterCodeToEmoji(wetterCode);

    // 4. In Termin eintragen
    termin.temperatur = tempC;
    termin.wetter = wetter.key;
    speichereDaten();

    // UI aktualisieren
    document.getElementById('t-temperatur').value = tempC;
    document.querySelectorAll('.wetter-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.wetter === wetter.key);
    });

    const quelle = istHistorisch ? 'Ø Tagesmittel' : 'aktuell';
    status.textContent = `✓ ${wetter.label}, ${tempC} °C (${quelle}) – Open-Meteo`;

  } catch(e) {
    status.textContent = `⚠ Fehler beim Abruf: ${e.message}`;
  } finally {
    btn.classList.remove('loading');
    btn.textContent = '🌐 Auto';
  }
}
window.wetterAutomatisch = wetterAutomatisch;

// WMO Wettercode → passendes Emoji + Key
function wetterCodeToEmoji(code) {
  if (code === 0)                          return { key: '☀️ sonnig',        label: 'Sonnig' };
  if (code <= 2)                           return { key: '⛅ bewölkt',        label: 'Teils bewölkt' };
  if (code === 3)                          return { key: '⛅ bewölkt',        label: 'Bedeckt' };
  if (code >= 45 && code <= 48)            return { key: '🌫️ neblig',         label: 'Neblig' };
  if (code >= 51 && code <= 57)            return { key: '🌧️ Regen',          label: 'Nieselregen' };
  if (code >= 61 && code <= 67)            return { key: '🌧️ Regen',          label: 'Regen' };
  if (code >= 71 && code <= 77)            return { key: '❄️ Schnee/Frost',   label: 'Schnee' };
  if (code >= 80 && code <= 82)            return { key: '🌧️ Regen',          label: 'Schauer' };
  if (code >= 85 && code <= 86)            return { key: '❄️ Schnee/Frost',   label: 'Schneeschauer' };
  if (code >= 95 && code <= 99)            return { key: '🌧️ Regen',          label: 'Gewitter' };
  return { key: '⛅ bewölkt', label: `Code ${code}` };
}
window.wetterCodeToEmoji = wetterCodeToEmoji;

// ─── ALTE TERMINE RENDERN ────────────────────────────
function renderAlteTermine(p, aktuellerTermin) {
  const container = document.getElementById('alte-termine-container');
  container.innerHTML = '';

  const aktIdx = p.termine.indexOf(aktuellerTermin);

  for (let ti = 0; ti < aktIdx; ti++) {
    const alterTermin = p.termine[ti];
    if (!alterTermin.punkte || alterTermin.punkte.length === 0) continue;

    const alleErledigt = alterTermin.punkte.every(pp => pp.erledigt);

    const block = document.createElement('div');
    block.className = 'alter-termin-block' + (alleErledigt ? ' collapsed' : ' open');

    const headerEl = document.createElement('div');
    headerEl.className = 'alter-termin-header' + (alleErledigt ? ' all-done' : '');
    headerEl.innerHTML = `
      <span class="alter-termin-datum">Protokoll Nr. ${alterTermin.nr} · ${formatDatum(alterTermin.datum)}</span>
      <span class="alter-termin-label">Protokollpunkte vom ${formatDatum(alterTermin.datum)}</span>
      <span class="alter-termin-toggle">›</span>
    `;
    headerEl.onclick = () => block.classList.toggle('collapsed');

    const body = document.createElement('div');
    body.className = 'alter-termin-body';

    alterTermin.punkte.forEach(pp => {
      const ppEl = renderProtokollpunkt(pp, ti, aktuellerTermin, aktIdx);
      body.appendChild(ppEl);
    });

    block.appendChild(headerEl);
    block.appendChild(body);
    container.appendChild(block);
  }
}

function renderProtokollpunkt(pp, terminIdx, aktuellerTermin, aktIdx) {
  const el = document.createElement('div');
  el.className = 'pp-item' + (pp.erledigt ? ' erledigt' : '');

  // Ergänzungen für aktuellen Termin
  const aktDatum = aktuellerTermin.datum;
  const ergaenzungHeute = pp.ergaenzungen
    ? pp.ergaenzungen.find(e => e.terminIdx === aktIdx)
    : null;

  let ergaenzungenHTML = '';
  if (pp.ergaenzungen && pp.ergaenzungen.length > 0) {
    ergaenzungenHTML = '<div class="pp-ergaenzungen">';
    pp.ergaenzungen.forEach(e => {
      ergaenzungenHTML += `
        <div class="pp-ergaenzung">
          <div class="pp-ergaenzung-datum">E ${formatDatum(e.datum)}</div>
          <div class="pp-ergaenzung-text">${esc(e.text)}</div>
        </div>`;
    });
    ergaenzungenHTML += '</div>';
  }

  const kannErgaenzen = !pp.erledigt;

  el.innerHTML = `
    <div class="pp-header">
      <span class="pp-nr">${esc(pp.nr)}</span>
      <span class="pp-titel">${esc(pp.titel)}</span>
      <span class="pp-erledigt-badge">✓ erl.</span>
    </div>
    ${pp.zustaendig ? `<div class="pp-zustaendig">${esc(pp.zustaendig)}</div>` : ''}
    ${pp.inhalt ? `<div class="pp-inhalt">${escNL(pp.inhalt)}</div>` : ''}
    ${ergaenzungenHTML}
    ${kannErgaenzen ? `
    <div class="pp-actions">
      <button class="pp-btn ergaenzen" onclick="ergaenzungOeffnen(${terminIdx}, '${esc(pp.nr)}')">+ Ergänzung</button>
    </div>` : ''}
  `;

  return el;
}

// ─── NEUE PUNKTE ─────────────────────────────────────
function renderNeuePunkte(termin) {
  const container = document.getElementById('neue-punkte-container');
  container.innerHTML = '';

  if (!termin.punkte || termin.punkte.length === 0) {
    container.innerHTML = '<p style="color:var(--text-light);font-size:13px;padding:8px 0;">Noch keine Punkte. Wähle unten ein Gewerk.</p>';
    return;
  }

  termin.punkte.forEach((pp, idx) => {
    const card = document.createElement('div');
    card.className = 'neuer-punkt-card';
    card.innerHTML = `
      <div class="neuer-punkt-header">
        <span class="neuer-punkt-nr">${esc(pp.nr)}</span>
        <span class="neuer-punkt-gewerk">${esc(pp.gewerk)}</span>
        <span class="neuer-punkt-titel" onclick="punktBearbeiten(${idx})">${esc(pp.titel)}</span>
        <button class="neuer-punkt-edit" onclick="punktBearbeiten(${idx})">✎</button>
        <button class="neuer-punkt-del" onclick="punktLoeschen(${idx})">✕</button>
      </div>
      ${pp.inhalt ? `<div class="neuer-punkt-inhalt">${escNL(pp.inhalt)}${pp.zustaendig ? `<div class="neuer-punkt-zustaendig">${esc(pp.zustaendig)}</div>` : ''}</div>` : ''}
    `;
    container.appendChild(card);
  });
}

// ─── NEUER PUNKT (über Gewerk-Button) ────────────────
function neuerPunkt(gewerk) {
  const p = state.projekte[state.aktiveProjektId];
  const termin = p.termine[state.aktiversTerminIdx];

  const bestehend = (termin.punkte || []).filter(pp => pp.gewerkNr === gewerk.nr);
  const laufend = String(bestehend.length + 1).padStart(2, '0');
  const nr = `${String(termin.nr).padStart(2,'0')}.${gewerk.nr}.${laufend}`;

  modalContext = { gewerk, nr, punktIdx: null };

  document.getElementById('modal-title').textContent = nr + ' · ' + gewerk.name;
  document.getElementById('modal-titel').value = '';
  document.getElementById('modal-inhalt').value = '';
  document.getElementById('modal-zustaendig').value = '';
  renderZustaendigChips(p, '');
  document.getElementById('modal-overlay').classList.remove('hidden');
}

function punktBearbeiten(idx) {
  const p = state.projekte[state.aktiveProjektId];
  const termin = p.termine[state.aktiversTerminIdx];
  const pp = termin.punkte[idx];

  modalContext = { gewerk: { nr: pp.gewerkNr, name: pp.gewerk }, nr: pp.nr, punktIdx: idx };

  document.getElementById('modal-title').textContent = pp.nr + ' · ' + pp.gewerk;
  document.getElementById('modal-titel').value = pp.titel;
  document.getElementById('modal-inhalt').value = pp.inhalt || '';
  document.getElementById('modal-zustaendig').value = pp.zustaendig || '';
  renderZustaendigChips(p, pp.zustaendig || '');
  document.getElementById('modal-overlay').classList.remove('hidden');
}
window.punktBearbeiten = punktBearbeiten;

// Kürzel-Chips für Zuständigkeitsauswahl befüllen
function renderZustaendigChips(p, aktuellerWert) {
  const container = document.getElementById('zustaendig-chips');
  container.innerHTML = '';

  // Feste Optionen + Kürzel aus Beteiligten
  const optionen = ['Alle', 'Alle AN', ...(p.beteiligte || []).map(b => b.kuerzel).filter(Boolean)];

  optionen.forEach(kuerzel => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'zust-chip' + (aktuellerWert === kuerzel ? ' active' : '');
    chip.textContent = kuerzel;
    chip.onclick = () => {
      // Chip-Toggle
      const input = document.getElementById('modal-zustaendig');
      if (chip.classList.contains('active')) {
        chip.classList.remove('active');
        input.value = '';
      } else {
        container.querySelectorAll('.zust-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        input.value = kuerzel;
      }
    };
    container.appendChild(chip);
  });

  // Wenn aktueller Wert keinem Chip entspricht → Textfeld vorausfüllen
  const inputField = document.getElementById('modal-zustaendig');
  inputField.oninput = () => {
    // Bei manueller Eingabe alle Chips deaktivieren
    container.querySelectorAll('.zust-chip').forEach(c => c.classList.remove('active'));
  };
}
window.renderZustaendigChips = renderZustaendigChips;

function punktLoeschen(idx) {
  const p = state.projekte[state.aktiveProjektId];
  const termin = p.termine[state.aktiversTerminIdx];
  if (confirm('Punkt löschen?')) {
    termin.punkte.splice(idx, 1);
    speichereDaten();
    renderNeuePunkte(termin);
  }
}
window.punktLoeschen = punktLoeschen;

function modalClose() {
  document.getElementById('modal-overlay').classList.add('hidden');
}
window.modalClose = modalClose;

function modalSpeichern() {
  const titel = document.getElementById('modal-titel').value.trim();
  if (!titel) { alert('Bitte Titel eingeben.'); return; }

  const p = state.projekte[state.aktiveProjektId];
  const termin = p.termine[state.aktiversTerminIdx];
  if (!termin.punkte) termin.punkte = [];

  const punkt = {
    nr: modalContext.nr,
    gewerkNr: modalContext.gewerk.nr,
    gewerk: modalContext.gewerk.name,
    titel,
    inhalt: document.getElementById('modal-inhalt').value.trim(),
    zustaendig: document.getElementById('modal-zustaendig').value.trim(),
    erledigt: false,
    ergaenzungen: [],
  };

  if (modalContext.punktIdx === null) {
    termin.punkte.push(punkt);
  } else {
    // Ergänzungen behalten
    punkt.ergaenzungen = termin.punkte[modalContext.punktIdx].ergaenzungen || [];
    termin.punkte[modalContext.punktIdx] = punkt;
  }

  speichereDaten();
  renderNeuePunkte(termin);
  modalClose();
}
window.modalSpeichern = modalSpeichern;

// ─── ERGÄNZUNGEN ─────────────────────────────────────
function ergaenzungOeffnen(terminIdx, punktNr) {
  ergaenzungContext = { terminIdx, punktNr };
  const p = state.projekte[state.aktiveProjektId];
  const alterTermin = p.termine[terminIdx];
  const pp = alterTermin.punkte.find(x => x.nr === punktNr);

  document.getElementById('modal-ergaenzung-title').textContent = 'Ergänzung: ' + punktNr;
  document.getElementById('modal-ergaenzung-text').value = '';
  document.getElementById('modal-erledigt-check').checked = false;
  document.getElementById('modal-ergaenzung-overlay').classList.remove('hidden');
}
window.ergaenzungOeffnen = ergaenzungOeffnen;

function ergaenzungClose() {
  document.getElementById('modal-ergaenzung-overlay').classList.add('hidden');
}
window.ergaenzungClose = ergaenzungClose;

function ergaenzungSpeichern() {
  const text = document.getElementById('modal-ergaenzung-text').value.trim();
  if (!text) { alert('Bitte Ergänzungstext eingeben.'); return; }

  const p = state.projekte[state.aktiveProjektId];
  const alterTermin = p.termine[ergaenzungContext.terminIdx];
  const pp = alterTermin.punkte.find(x => x.nr === ergaenzungContext.punktNr);

  if (!pp.ergaenzungen) pp.ergaenzungen = [];

  const aktIdx = state.aktiversTerminIdx;
  const aktTermin = p.termine[aktIdx];

  pp.ergaenzungen.push({
    text,
    datum: aktTermin.datum,
    terminIdx: aktIdx,
    terminNr: aktTermin.nr,
  });

  if (document.getElementById('modal-erledigt-check').checked) {
    pp.erledigt = true;
  }

  speichereDaten();
  renderTerminScreen();
  ergaenzungClose();
}
window.ergaenzungSpeichern = ergaenzungSpeichern;

// ─── TERMIN ZURÜCK ───────────────────────────────────
function terminZurueck() {
  const p = state.projekte[state.aktiveProjektId];
  speichereDaten();
  renderTerminliste(p);
  showScreen('screen-projekt-detail');
}
window.terminZurueck = terminZurueck;

// ─── EXPORT MENÜ ─────────────────────────────────────
function exportMenuToggle() {
  document.getElementById('export-menu').classList.toggle('hidden');
}
window.exportMenuToggle = exportMenuToggle;

// Schließen bei Klick außerhalb
document.addEventListener('click', (e) => {
  const menu = document.getElementById('export-menu');
  if (!menu.classList.contains('hidden') && !e.target.closest('.btn-export') && !e.target.closest('.export-menu')) {
    menu.classList.add('hidden');
  }
});

// ─── EXPORT DOCX ─────────────────────────────────────
function exportDocx() {
  document.getElementById('export-menu').classList.add('hidden');
  const p = state.projekte[state.aktiveProjektId];
  const aktTermin = p.termine[state.aktiversTerminIdx];

  if (!window.docx) {
    alert('Bibliothek nicht geladen. Bitte stelle sicher, dass alle drei Dateien (index.html, app.js, docx.umd.js) im gleichen Ordner liegen und lade die Seite neu.');
    return;
  }
  generiereDocx(p, aktTermin);
}
window.exportDocx = exportDocx;

function generiereDocx(p, termin) {
  const { Document, Packer, Paragraph, Table, TableRow, TableCell,
          TextRun, AlignmentType, WidthType, BorderStyle, ShadingType,
          Header, Footer, PageNumber, TabStopType, TabStopPosition,
          UnderlineType } = window.docx;

  const FONT     = 'Calibri';
  const SZ_NORMAL = 20;
  const SZ_SMALL  = 16;
  const SZ_TINY   = 14;
  const TW        = 9070;

  // ── Farben: ausschließlich Schwarzweiß + Grautöne ──
  const C_BLACK   = '000000';
  const C_TEXT    = '000000'; // alle Texte schwarz
  const C_GRAY_DARK   = 'D9D9D9'; // Abschnittsköpfe
  const C_GRAY_MID    = 'EBEBEB'; // Termin-Köpfe (statt Blau)
  const C_GRAY_LIGHT  = 'F2F2F2'; // erledigte Termine (statt Hellblau)
  const C_GRAY_NEU    = 'D9D9D9'; // neue Punkte – dunkler als Termin-Köpfe
  const C_BORDER      = 'AAAAAA'; // Linien

  const pPr = (extra = {}) => ({
    spacing: { before: 0, after: 0, line: 240, lineRule: 'auto' },
    ...extra,
  });

  const run = (text, opts = {}) => new TextRun({
    text: String(text || ''),
    font: FONT,
    size: opts.size || SZ_NORMAL,
    bold: opts.bold || false,
    italics: opts.italics || false,
    color: C_TEXT, // immer schwarz
  });

  const noBorder   = { style: BorderStyle.NONE,   size: 0, color: 'FFFFFF' };
  const thinBorder = { style: BorderStyle.SINGLE,  size: 4, color: C_BLACK };
  const grayBorder = { style: BorderStyle.SINGLE,  size: 2, color: C_BORDER };

  // ── Tabellenzelle ──────────────────────────────────
  const cell = (children, opts = {}) => {
    const paraChildren = Array.isArray(children) ? children : [run(children, opts)];
    return new TableCell({
      children: [new Paragraph({
        ...pPr({ alignment: opts.align || AlignmentType.LEFT }),
        keepLines: true,         // kein Umbruch innerhalb Zelle
        children: paraChildren,
      })],
      width: opts.w ? { size: opts.w, type: WidthType.DXA } : undefined,
      columnSpan: opts.span || 1,
      shading: opts.fill ? { type: ShadingType.CLEAR, fill: opts.fill } : undefined,
      margins: { top: 40, bottom: 40, left: 80, right: 80 },
      borders: opts.borders || undefined,
      verticalAlign: opts.vAlign || undefined,
    });
  };

  // Zelle mit mehrfarbigen Runs
  const cellRuns = (runs, opts = {}) => new TableCell({
    children: [new Paragraph({
      ...pPr({ alignment: opts.align || AlignmentType.LEFT }),
      keepLines: true,
      children: runs,
    })],
    width: opts.w ? { size: opts.w, type: WidthType.DXA } : undefined,
    columnSpan: opts.span || 1,
    shading: opts.fill ? { type: ShadingType.CLEAR, fill: opts.fill } : undefined,
    margins: { top: 40, bottom: 40, left: 80, right: 80 },
    borders: opts.borders || undefined,
  });

  // Leerzeile
  const emptyPara = (size = SZ_NORMAL) => new Paragraph({
    ...pPr(),
    children: [new TextRun({ text: '', font: FONT, size })],
  });

  // ── Tabellenzeilen-Optionen für Seitenumbruch-Kontrolle ──
  // cantSplit: Zeile wird nie mitten auf Seite umgebrochen
  const noSplit = { cantSplit: true };
  // keepNext: Diese Zeile bleibt mit der nächsten zusammen (Titel+Inhalt)
  const rowWithNext = { cantSplit: true };   // für docx.js: über Paragraph.keepNext

  // ═══════════════════════════════════════════════════
  // 1. HINWEISTEXT (vor Kopftabelle, wie im Original)
  // ═══════════════════════════════════════════════════
  const hinweisTexte = [
    { label: 'Protokollinhalte / Hinweise:', bold: true },
    { label: 'Alle an der Bauberatung Beteiligten sind aufgefordert, sich vor Beginn der Baubesprechung über den aktuellen Stand der Ausführungsplanung, der Ausschreibungen und der Vergaben zu informieren.' },
    { label: 'Die Protokolle werden als Ergebnisprotokolle als Fortlaufdokument verfasst.' },
    { label: 'Die beauftragten und vor Ort tätigen Firmen sind mit Hinweis auf die Bauvertragsinhalte zur Teilnahme an den Baubesprechungen verpflichtet.' },
  ];
  const hinweisAbschnitte = hinweisTexte.map(h =>
    new Paragraph({
      ...pPr(),
      children: [run(h.label, { bold: h.bold || false })],
    })
  );

  // ═══════════════════════════════════════════════════
  // 2. KOPFTABELLE (Projekt-Info)
  // Spalten: Label (1800) | Inhalt (7270)
  // ═══════════════════════════════════════════════════
  const W_LABEL = 1800;
  const W_INHALT = TW - W_LABEL;

  const allBorders = {
    top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder,
  };
  // Borders für Abschnitts-Kopfzeilen: außen Rahmen, innen KEIN Trennstrich
  const hdrCellLeft  = { top: thinBorder, bottom: thinBorder, left: thinBorder, right: noBorder };
  const hdrCellRight = { top: thinBorder, bottom: thinBorder, left: noBorder,   right: thinBorder };

  const kopfRows = [
    // Titelzeile
    new TableRow({ children: [
      cell([run('PROTOKOLL', { bold: true })],
        { w: W_LABEL, fill: C_GRAY_DARK, borders: allBorders }),
      cell([run(`Projektprotokoll Information Nr. ${termin.nr}`, { bold: true })],
        { w: W_INHALT, borders: allBorders }),
    ]}),
    // Projekt
    new TableRow({ children: [
      cell([run('Projekt:')], { w: W_LABEL, borders: allBorders }),
      cell([run(p.bezeichnung || '', { bold: true })], { w: W_INHALT, borders: allBorders }),
    ]}),
    // Bauherr
    new TableRow({ children: [
      cell([run('Bauherr:')], { w: W_LABEL, borders: allBorders }),
      cell([run(p.bauherr || '')], { w: W_INHALT, borders: allBorders }),
    ]}),
    // Sachverhalt
    new TableRow({ children: [
      cell([run('Sachverhalt:')], { w: W_LABEL, borders: allBorders }),
      cell([run(p.sachverhalt || '')], { w: W_INHALT, borders: allBorders }),
    ]}),
    // Objekt
    new TableRow({ children: [
      cell([run('Objekt:')], { w: W_LABEL, borders: allBorders }),
      cell([run(p.objekt || '', { bold: true })], { w: W_INHALT, borders: allBorders }),
    ]}),
    // Ort
    new TableRow({ children: [
      cell([run('Ort:')], { w: W_LABEL, borders: allBorders }),
      cell([run(p.ort || '')], { w: W_INHALT, borders: allBorders }),
    ]}),
    // E-Mail-Verteiler (nur wenn vorhanden)
    ...(p.emailBuw ? [new TableRow({ children: [
      cell([run('E-Mail-Verteiler:')], { w: W_LABEL, borders: allBorders }),
      cell([run(p.emailBuw)], { w: W_INHALT, borders: allBorders }),
    ]})] : []),
    // Datum
    new TableRow({ children: [
      cell([run('Datum:')], { w: W_LABEL, borders: allBorders }),
      cell([run(`${formatDatum(termin.datum)} [KW ${termin.kw}]`, { bold: true })],
        { w: W_INHALT, borders: allBorders }),
    ]}),
  ];

  // Beteiligte / Verteiler – als eigene Tabelle NACH den Projektdaten
  const W_TN = 400; const W_VT = 500; const W_NAME = 1600;
  const W_FIRMA = 2600; const W_KZ = 500; const W_MAIL = TW - W_TN - W_VT - W_NAME - W_FIRMA - W_KZ;

  const verteilerRows = [
    new TableRow({ children: [
      cell([run('Teil-\nna.', { bold: true, size: SZ_SMALL })],  { w: W_TN,   borders: allBorders }),
      cell([run('Ver-\nteiler', { bold: true, size: SZ_SMALL })], { w: W_VT,   borders: allBorders }),
      cell([run('Name', { bold: true, size: SZ_SMALL })],         { w: W_NAME, borders: allBorders }),
      cell([run('Institution / Firma', { bold: true, size: SZ_SMALL })], { w: W_FIRMA, borders: allBorders }),
      cell([run('Kürzel', { bold: true, size: SZ_SMALL })],       { w: W_KZ,   borders: allBorders }),
      cell([run('Verteiler\nE-Mail-Adresse', { bold: true, size: SZ_SMALL })], { w: W_MAIL, borders: allBorders }),
    ]}),
  ];

  (p.beteiligte || []).forEach(b => {
    const key = b.kuerzel || b.name;
    const vt = (termin.verteiler && termin.verteiler[key]) || { teilnahme: false, verteiler: true };
    verteilerRows.push(new TableRow({ children: [
      cell([run(vt.teilnahme ? 'X' : '', { bold: true, size: SZ_SMALL })],
        { w: W_TN, borders: allBorders, align: AlignmentType.CENTER }),
      cell([run(vt.verteiler ? 'X' : '', { bold: true, size: SZ_SMALL })],
        { w: W_VT, borders: allBorders, align: AlignmentType.CENTER }),
      cell([run(b.name || '', { size: SZ_SMALL })],   { w: W_NAME, borders: allBorders }),
      cell([run(b.firma || '', { size: SZ_SMALL })],  { w: W_FIRMA, borders: allBorders }),
      cell([run(b.kuerzel || '', { bold: true, size: SZ_SMALL })], { w: W_KZ, borders: allBorders }),
      cell([run(b.email || '', { size: SZ_SMALL })],  { w: W_MAIL, borders: allBorders }),
    ]}));
  });

  const verteilerTabelle = new Table({
    width: { size: TW, type: WidthType.DXA },
    columnWidths: [W_TN, W_VT, W_NAME, W_FIRMA, W_KZ, W_MAIL],
    rows: verteilerRows,
  });

  const kopfTabelle = new Table({
    width: { size: TW, type: WidthType.DXA },
    columnWidths: [W_LABEL, W_INHALT],
    rows: kopfRows,
  });

  // ═══════════════════════════════════════════════════
  // 3. ALLGEMEINES (feste Punkte 00.01–00.07)
  // ═══════════════════════════════════════════════════
  const W_NR = 600; const W_TITEL = 3200; const W_INHALT2 = TW - W_NR - W_TITEL - 800; const W_ZUST = 800;

  const ppBorders = {
    top: noBorder, bottom: grayBorder,
    left: noBorder, right: noBorder,
  };

  const sectionHeaderRow = (label) => new TableRow({
    cantSplit: true,
    children: [
      cell([], { w: W_NR, fill: C_GRAY_DARK, borders: hdrCellLeft }),
      cell([run(label, { bold: true, size: SZ_NORMAL })],
        { w: TW - W_NR, span: 3, fill: C_GRAY_DARK, borders: hdrCellRight }),
    ],
  });

  const allgemeinesRows = [
    sectionHeaderRow('ALLGEMEINES'),
    new TableRow({ children: [
      cell([run('00.01', { size: SZ_SMALL })], { w: W_NR, borders: ppBorders }),
      cell([run('Regeltermin Baubesprechungen', { bold: true, size: SZ_SMALL })],
        { w: W_TITEL, borders: ppBorders }),
      cell([run('Die Bauberatung findet wöchentlich statt. Termin wird mit Aufnahme der Bauarbeiten festgelegt.', { size: SZ_SMALL })],
        { w: W_INHALT2, borders: ppBorders }),
      cell([run('Alle', { size: SZ_SMALL })], { w: W_ZUST, borders: ppBorders }),
    ]}),
    new TableRow({ children: [
      cell([run('00.02', { size: SZ_SMALL })], { w: W_NR, borders: ppBorders }),
      cell([run('Bautagebuch', { bold: true, size: SZ_SMALL })], { w: W_TITEL, borders: ppBorders }),
      cell([run('Alle AN sind aufgefordert, das Bautagebuch arbeitstäglich zu führen.', { size: SZ_SMALL })],
        { w: W_INHALT2, borders: ppBorders }),
      cell([run('Alle AN', { size: SZ_SMALL })], { w: W_ZUST, borders: ppBorders }),
    ]}),
    new TableRow({ children: [
      cell([run('00.03', { size: SZ_SMALL })], { w: W_NR, borders: ppBorders }),
      cell([run('Bauüberwachung, Schriftverkehr', { bold: true, size: SZ_SMALL })],
        { w: W_TITEL, borders: ppBorders }),
      cell([run('Schriftverkehr der Baugewerke ist zu richten an: ' + (p.emailBuw || ''), { size: SZ_SMALL })],
        { w: W_INHALT2, borders: ppBorders }),
      cell([run('Alle AN', { size: SZ_SMALL })], { w: W_ZUST, borders: ppBorders }),
    ]}),
    new TableRow({ children: [
      cell([run('00.04', { size: SZ_SMALL })], { w: W_NR, borders: ppBorders }),
      cell([run('Rechnungslegung', { bold: true, size: SZ_SMALL })], { w: W_TITEL, borders: ppBorders }),
      cell([run('Angebote, Rechnungen und Nachträge gehen zur Prüfung per E-Mail an die Bauüberwachung.', { size: SZ_SMALL })],
        { w: W_INHALT2, borders: ppBorders }),
      cell([run('Alle AN', { size: SZ_SMALL })], { w: W_ZUST, borders: ppBorders }),
    ]}),
    new TableRow({ children: [
      cell([run('00.05', { size: SZ_SMALL })], { w: W_NR, borders: ppBorders }),
      cell([run('Arbeitstäglicher Verschluss Gebäude', { bold: true, size: SZ_SMALL })],
        { w: W_TITEL, borders: ppBorders }),
      cell([run('Das Gebäude ist nach Arbeitsende täglich zu verschließen.', { size: SZ_SMALL })],
        { w: W_INHALT2, borders: ppBorders }),
      cell([run('Alle AN', { size: SZ_SMALL })], { w: W_ZUST, borders: ppBorders }),
    ]}),
  ];

  const allgTabelle = new Table({
    width: { size: TW, type: WidthType.DXA },
    columnWidths: [W_NR, W_TITEL, W_INHALT2, W_ZUST],
    rows: allgemeinesRows,
  });

  // ═══════════════════════════════════════════════════
  // 4. BAUTAGEBUCH-TABELLE
  // ═══════════════════════════════════════════════════
  const W_BTB_AK = 800; const W_BTB_TAT = TW - W_BTB_AK - 1200; const W_BTB_FIRMA = 1200;

  const btbRows = [
    sectionHeaderRow('BAUTAGEBUCH'),
    new TableRow({ children: [
      cell([run('Am Werk', { bold: true, size: SZ_SMALL })], { w: W_BTB_AK, borders: ppBorders }),
      cell([run('Aktuelle Tätigkeit', { bold: true, size: SZ_SMALL })], { w: W_BTB_TAT, borders: ppBorders }),
      cell([run('Firma', { bold: true, size: SZ_SMALL })], { w: W_BTB_FIRMA, borders: ppBorders }),
    ]}),
  ];

  const btbEintraege = Object.entries(termin.bautagebuch || {});
  if (btbEintraege.length > 0) {
    btbEintraege.forEach(([firma, val]) => {
      // Migrationskompatibilität: alter String oder neues Objekt
      const ak = typeof val === 'object' ? (val.ak || 0) : 0;
      const gf = typeof val === 'object' ? val.gf : false;
      const tat = typeof val === 'object' ? (val.taetigkeit || '') : (val || '');
      const amWerk = [ak > 0 ? `${ak} AK` : '', gf ? 'GF' : ''].filter(Boolean).join(' + ') || '—';
      btbRows.push(new TableRow({ children: [
        cell([run(amWerk, { size: SZ_SMALL })], { w: W_BTB_AK, borders: ppBorders }),
        cell([run(tat, { size: SZ_SMALL })], { w: W_BTB_TAT, borders: ppBorders }),
        cell([run(firma || '', { size: SZ_SMALL })], { w: W_BTB_FIRMA, borders: ppBorders }),
      ]}));
    });
  } else {
    btbRows.push(new TableRow({ children: [
      cell([run('', { size: SZ_SMALL })], { w: W_BTB_AK, borders: ppBorders }),
      cell([run('', { size: SZ_SMALL })], { w: W_BTB_TAT, borders: ppBorders }),
      cell([run('', { size: SZ_SMALL })], { w: W_BTB_FIRMA, borders: ppBorders }),
    ]}));
  }
  btbRows.push(new TableRow({ children: [
    cell([run('Wetter:', { size: SZ_SMALL })], { w: W_BTB_AK, borders: ppBorders }),
    cell([run(
      [termin.wetter || '—', termin.temperatur !== undefined ? `${termin.temperatur} °C` : ''].filter(Boolean).join(', '),
      { size: SZ_SMALL }
    )], { w: W_BTB_TAT + W_BTB_FIRMA, span: 2, borders: ppBorders }),
  ]}));

  const btbTabelle = new Table({
    width: { size: TW, type: WidthType.DXA },
    columnWidths: [W_BTB_AK, W_BTB_TAT, W_BTB_FIRMA],
    rows: btbRows,
  });

  // ═══════════════════════════════════════════════════
  // 5. PROTOKOLLPUNKTE
  // Spalten: Nr (600) | Titel/Inhalt (7670-800) | Zuständig (800)
  // ═══════════════════════════════════════════════════
  const ppTabellen = [];

  // Hilfsfunktion: eine Protokollpunkt-Tabelle aufbauen
  const buildPPTabelle = (rows) => new Table({
    width: { size: TW, type: WidthType.DXA },
    columnWidths: [W_NR, W_TITEL, W_INHALT2, W_ZUST],
    rows,
  });

  // ── Tabellenhelfer ──────────────────────────────────
  // Jeder Protokollpunkt bekommt eine eigene Mini-Tabelle.
  // Ein keepNext-Paragraph davor sorgt dafür, dass der Punkt
  // komplett auf die nächste Seite wandert statt mitten aufzubrechen.

  const mkTable = (rows) => new Table({
    width: { size: TW, type: WidthType.DXA },
    columnWidths: [W_NR, W_TITEL, W_INHALT2, W_ZUST],
    rows,
  });

  // Unsichtbarer Klebe-Paragraph: erzwingt dass die folgende Tabelle
  // nicht von ihm getrennt wird → Word schiebt Tabelle auf nächste Seite
  // wenn sie nicht mehr passt.
  const keepNextPara = () => new Paragraph({
    spacing: { before: 0, after: 0, line: 240, lineRule: 'auto' },
    keepNext: true,
    children: [new TextRun({ text: '', font: FONT, size: 2 })], // 1pt unsichtbar
  });

  // Trennlinie Ergänzungen
  const ergBorders = {
    top: grayBorder,
    bottom: noBorder, left: noBorder, right: noBorder,
  };

  // Erledigt-Badge
  const erledigtBadge = () => cell([run('✓ erl.', { size: SZ_TINY, bold: true })],
    { w: W_ZUST, borders: ppBorders });

  // Baut alle Elemente (keepNextPara + Tabelle) für einen Protokollpunkt
  const buildPunktElems = (pp, borders_title, borders_content) => {
    const rows = [];

    // Titelzeile – Nr. | Gewerk – Titel | Zuständig
    rows.push(new TableRow({
      cantSplit: true,
      children: [
        cell([run(pp.nr, { bold: true, size: SZ_SMALL })],
          { w: W_NR, borders: borders_title }),
        cell([
            run((pp.gewerk ? pp.gewerk + ' – ' : '') + pp.titel, { bold: true, size: SZ_SMALL }),
          ],
          { w: W_TITEL + (pp.erledigt && !(pp.ergaenzungen||[]).length ? W_INHALT2 : 0),
            span: (pp.erledigt && !(pp.ergaenzungen||[]).length) ? 3 : 2,
            borders: borders_title }),
        ...(pp.erledigt && !(pp.ergaenzungen||[]).length
          ? [erledigtBadge()]
          : [cell([run(pp.zustaendig || '', { size: SZ_SMALL })],
              { w: W_ZUST, borders: borders_title })]),
      ],
    }));

    // Inhalt
    if (!pp.erledigt && pp.inhalt) {
      rows.push(new TableRow({
        cantSplit: true,
        children: [
          cell([], { w: W_NR, borders: borders_content }),
          cell([run(pp.inhalt, { size: SZ_SMALL })],
            { w: W_TITEL + W_INHALT2, span: 2, borders: borders_content }),
          cell([], { w: W_ZUST, borders: borders_content }),
        ],
      }));
    }

    // Ergänzungen
    (pp.ergaenzungen || []).forEach(e => {
      rows.push(new TableRow({
        cantSplit: true,
        children: [
          cell([run(`E ${formatDatum(e.datum)}`, { bold: true, size: SZ_SMALL })],
            { w: W_NR, borders: ergBorders }),
          cell([run(e.text, { size: SZ_SMALL })],
            { w: W_TITEL + W_INHALT2, span: 2, borders: ergBorders }),
          cell([], { w: W_ZUST, borders: ergBorders }),
        ],
      }));
    });

    // Erledigt-Vermerk
    if (pp.erledigt && (pp.ergaenzungen||[]).length > 0) {
      const letzte = pp.ergaenzungen[pp.ergaenzungen.length - 1];
      rows.push(new TableRow({
        cantSplit: true,
        children: [
          cell([run(`E ${formatDatum(letzte.datum)}`, { bold: true, size: SZ_SMALL })],
            { w: W_NR, borders: ergBorders }),
          cell([run('erledigt', { bold: true, size: SZ_SMALL })],
            { w: W_TITEL + W_INHALT2, span: 2, borders: ergBorders }),
          cell([run('✓', { bold: true, size: SZ_SMALL })],
            { w: W_ZUST, borders: ergBorders }),
        ],
      }));
    }

    // keepNextPara bindet die Tabelle an den Kontext davor:
    // Word hält diesen Para mit der folgenden Tabelle zusammen.
    return [keepNextPara(), mkTable(rows)];
  };

  // ── Alte Termine ────────────────────────────────
  for (let ti = 0; ti < state.aktiversTerminIdx; ti++) {
    const alter = p.termine[ti];
    if (!alter.punkte || alter.punkte.length === 0) continue;

    const alleErledigt = alter.punkte.every(pp => pp.erledigt);

    if (alleErledigt) {
      // Eingeklappt: ein einziger Block mit Kopf + Überschriften
      const rows = [
        new TableRow({
          cantSplit: true,
          children: [
            cell([], { w: W_NR, fill: C_GRAY_LIGHT, borders: hdrCellLeft }),
            cell([run(`PROTOKOLLPUNKTE vom ${formatDatum(alter.datum)} – alle erledigt`, { bold: true, size: SZ_SMALL })],
              { w: TW - W_NR, span: 3, fill: C_GRAY_LIGHT, borders: hdrCellRight }),
          ],
        }),
        ...alter.punkte.map(pp => new TableRow({
          cantSplit: true,
          children: [
            cell([run(pp.nr, { size: SZ_SMALL, italics: true })], { w: W_NR, borders: ppBorders }),
            cell([run(pp.titel, { size: SZ_SMALL, italics: true })], { w: W_TITEL + W_INHALT2, span: 2, borders: ppBorders }),
            cell([run('✓', { size: SZ_SMALL, bold: true })], { w: W_ZUST, borders: ppBorders }),
          ],
        })),
      ];
      ppTabellen.push(emptyPara(SZ_TINY));
      ppTabellen.push(mkTable(rows));
    } else {
      // Vollständig: Kopfzeile als eigene Tabelle, dann pro Punkt eine Tabelle
      const kopfRows = [new TableRow({
        cantSplit: true,
        children: [
          cell([], { w: W_NR, fill: C_GRAY_MID, borders: hdrCellLeft }),
          cell([run(`PROTOKOLLPUNKTE vom ${formatDatum(alter.datum)}`, { bold: true, size: SZ_NORMAL })],
            { w: TW - W_NR, span: 3, fill: C_GRAY_MID, borders: hdrCellRight }),
        ],
      })];
      ppTabellen.push(emptyPara(SZ_TINY));
      ppTabellen.push(mkTable(kopfRows));
      alter.punkte.forEach(pp => {
        ppTabellen.push(...buildPunktElems(pp, ppBorders, ppBorders));
      });
    }
  }

  // ── Neue Punkte dieses Termins ───────────────────
  if (termin.punkte && termin.punkte.length > 0) {
    const neuKopf = [new TableRow({
      cantSplit: true,
      children: [
        cell([], { w: W_NR, fill: C_GRAY_NEU, borders: hdrCellLeft }),
        cell([run('PROTOKOLLPUNKTE NEU', { bold: true, size: SZ_NORMAL })],
          { w: TW - W_NR, span: 3, fill: C_GRAY_NEU, borders: hdrCellRight }),
      ],
    })];
    ppTabellen.push(emptyPara(SZ_TINY));
    ppTabellen.push(mkTable(neuKopf));
    termin.punkte.forEach(pp => {
      ppTabellen.push(...buildPunktElems(pp, ppBorders, ppBorders));
    });
  }

  // ═══════════════════════════════════════════════════
  // 6. ABSCHLUSSZEILE & ANLAGEN
  // ═══════════════════════════════════════════════════
  const naechsterTermin = new Paragraph({
    ...pPr({ spacing: { before: 120, after: 0, line: 240 } }),
    children: [
      run('Nächster Termin: ', { bold: true, size: SZ_SMALL }),
      run('Das Protokoll wird fortlaufend ergänzt. Nächster Besprechungstermin wird rechtzeitig bekanntgegeben.', { size: SZ_SMALL }),
    ],
  });

  // Texterläuterung
  const nr2 = String(termin.nr).padStart(2, '0');
  const texterlaeuterung = new Paragraph({
    ...pPr({ spacing: { before: 60, after: 0 } }),
    children: [
      run(`Texterläuterung:  ${nr2}.XX.YY  –  ${nr2} = Nummer des Protokolls  |  XX = Nummer des Gewerks  |  YY = laufende Nummer des Eintrags`, { size: SZ_TINY,  }),
    ],
  });

  const widerspruch = new Paragraph({
    ...pPr(),
    children: [
      run('Evtl. Widersprüche oder Fehler in dem Besprechungsprotokoll sind dem Aufsteller innerhalb von 3 Werktagen nach Erhalt mitzuteilen.', { size: SZ_TINY,  }),
    ],
  });

  // Aufgestellt-Zeile
  const aufgestellt = new Paragraph({
    ...pPr({ spacing: { before: 120, after: 0 } }),
    children: [
      run('aufgestellt:  ', { bold: true, size: SZ_SMALL }),
      run(`${formatDatum(termin.datum)}    `, { size: SZ_SMALL }),
      run((p.buero || ''), { bold: true, size: SZ_SMALL }),
      run('    ', { size: SZ_SMALL }),
      run((p.bearbeiter || ''), { size: SZ_SMALL }),
    ],
  });

  // Anlagen
  const anlagenZeilen = [];
  const anlagenItems = [];
  if (termin.fotolink) anlagenItems.push('Fotos Termin: ' + termin.fotolink);
  if (p.onedriveProjektordner) anlagenItems.push('Projektordner: ' + p.onedriveProjektordner);

  if (anlagenItems.length > 0) {
    anlagenZeilen.push(new Paragraph({
      ...pPr({ spacing: { before: 80, after: 0 } }),
      children: [run('Anlagen:', { bold: true, size: SZ_SMALL })],
    }));
    anlagenItems.forEach(item => {
      anlagenZeilen.push(new Paragraph({
        ...pPr(),
        children: [run(item, { size: SZ_SMALL })],
      }));
    });
  } else {
    anlagenZeilen.push(new Paragraph({
      ...pPr({ spacing: { before: 80, after: 0 } }),
      children: [run('Anlagen: Keine Anlagen', { size: SZ_SMALL })],
    }));
  }

  // ═══════════════════════════════════════════════════
  // 7. KOPF- UND FUSSZEILE – exakt nach Originalvorlage
  // ═══════════════════════════════════════════════════

  const { ImageRun } = window.docx;

  // Logo-Helper: base64-String → ImageRun
  const makeLogoRun = (b64var, wEmu, hEmu) => {
    try {
      if (typeof window[b64var] !== 'undefined' && window[b64var]) {
        const binStr = atob(window[b64var]);
        const bytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
        return new ImageRun({
          data: bytes,
          transformation: { width: Math.round(wEmu / 9525), height: Math.round(hEmu / 9525) },
          type: 'png',
        });
      }
    } catch(e) {}
    return new TextRun({ text: 'S² ARCHITEKTEN specht·schendel', font: FONT, size: 28, bold: true });
  };

  // Vollständiges Logo (Seite 1): 50mm × 27mm (Seitenverhältnis 1.84:1)
  const LOGO_W = 1800000;
  const LOGO_H = typeof LOGO_H_EMU !== 'undefined' ? LOGO_H_EMU : 978163;
  // Quadrat-Logo (Folgeseiten): 15mm × 15mm
  const LOGO_Q_W = typeof LOGO_Q_W_EMU !== 'undefined' ? LOGO_Q_W_EMU : 540000;
  const LOGO_Q_H = typeof LOGO_Q_H_EMU !== 'undefined' ? LOGO_Q_H_EMU : 540000;

  const logoFull = () => makeLogoRun('LOGO_B64', LOGO_W, LOGO_H);
  const logoQuad = () => makeLogoRun('LOGO_Q_B64', LOGO_Q_W, LOGO_Q_H);

  const kontakt1 = 'Philipp Specht  |  Brahmsstraße 11  |  99423 Weimar  |  0176 87956431  |  philipp@specht-schendel.de';
  const kontakt2 = 'Sylvia Schendel  |  Weg zur Quelle 5  |  12587 Berlin  |  0177-4688684  |  sylvia@specht-schendel.de';
  const bueroName = p.buero || 'S² ARCHITEKTEN specht-schendel PartGmbB';
  const emailInfo = p.emailBuw || 'info@specht-schendel.de';
  const TAB_POS_RIGHT = 9026;

  // Trennlinie
  const trennlinie = new Paragraph({
    spacing: { before: 60, after: 0, line: 240, lineRule: 'auto' },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000', space: 1 } },
    children: [new TextRun({ text: '', font: FONT, size: SZ_TINY })],
  });

  // Hilfszeile rechts-ausgerichtet
  const hdrRightOnly = (text, bold = false) => new Paragraph({
    spacing: { before: 0, after: 0, line: 215, lineRule: 'auto' },
    tabStops: [{ type: TabStopType.RIGHT, position: TAB_POS_RIGHT }],
    children: [
      new TextRun({ text: '\t', font: FONT, size: SZ_TINY }),
      new TextRun({ text, font: FONT, size: SZ_TINY, bold }),
    ],
  });

  // logo.js-Variablen über window zugänglich machen
  if (typeof LOGO_B64 !== 'undefined')   window.LOGO_B64   = LOGO_B64;
  if (typeof LOGO_Q_B64 !== 'undefined') window.LOGO_Q_B64 = LOGO_Q_B64;

  // ── Seite 1 Kopfzeile ────────────────────────────
  // Struktur wie Original:
  //   Zeile 1: Logo (bündig links) | rechts: Philipp Specht | AKT: ...
  //   Zeile 2: (leer)              | rechts: Brahmsstraße 11, 99423 Weimar
  //   Zeile 3:                     | rechts: philipp@specht-schendel.de
  //   Zeile 4:                     | rechts: 0176-87956431
  //   Zeile 5: (leer)              | rechts: (leer)
  //   Zeile 6:                     | rechts: Sylvia Schendel | AKB: 18554
  //   Zeile 7:                     | rechts: Weg zur Quelle 5, 12587 Berlin
  //   Zeile 8:                     | rechts: sylvia@specht-schendel.de
  //   Zeile 9:                     | rechts: 0177-4688684
  //   Zeile 10: (leer)             | rechts: (leer)
  //   Zeile 11:                    | rechts: S² ARCHITEKTEN (fett)
  //   Zeile 12:                    | rechts: specht-schendel PartGmbB
  //   Zeile 13:                    | rechts: info@specht-schendel.de
  //   Zeile 14:                    | rechts: www.specht-schendel.de
  //   Zeile 15: S² ARCHITEKTEN specht-schendel PartGmbB (unter Logo)
  //   Trennlinie

  // Logo ist 50mm breit = 1800000 EMU. Linker Rand = 1418 DXA.
  // indentFromLeft = -1418 DXA * (914400/1440) EMU/DXA ≈ neg. indent,
  // aber docx.js Header ignoriert Seitenränder → Logo erscheint direkt an der linken Grenze.

  const hdrR = (text, bold = false) => new Paragraph({
    spacing: { before: 0, after: 0, line: 210, lineRule: 'auto' },
    tabStops: [{ type: TabStopType.RIGHT, position: TAB_POS_RIGHT }],
    children: [
      new TextRun({ text: '\t', font: FONT, size: SZ_TINY }),
      new TextRun({ text, font: FONT, size: SZ_TINY, bold }),
    ],
  });

  const headerFirstPage = new Header({
    children: [
      // Zeile 1: Logo + erste Kontaktzeile rechts
      new Paragraph({
        spacing: { before: 0, after: 0, line: 210, lineRule: 'auto' },
        tabStops: [{ type: TabStopType.RIGHT, position: TAB_POS_RIGHT }],
        children: [
          logoFull(),
          new TextRun({ text: '\t', font: FONT, size: SZ_TINY }),
          new TextRun({ text: 'Philipp Specht  |  AKT: 2977-19-1-A', font: FONT, size: SZ_TINY }),
        ],
      }),
      hdrR('Brahmsstraße 11, 99423 Weimar'),
      hdrR('philipp@specht-schendel.de'),
      hdrR('0176-87956431'),
      hdrR(''),
      hdrR('Sylvia Schendel  |  AKB: 18554'),
      hdrR('Weg zur Quelle 5, 12587 Berlin'),
      hdrR('sylvia@specht-schendel.de'),
      hdrR('0177-4688684'),
      hdrR(''),
      hdrR('S² ARCHITEKTEN', true),
      hdrR('specht-schendel PartGmbB'),
      hdrR('info@specht-schendel.de'),
      hdrR('www.specht-schendel.de'),
      // Büroname unter dem Logo (links, in Logo-Breite)
      new Paragraph({
        spacing: { before: 0, after: 0, line: 210, lineRule: 'auto' },
        children: [
          new TextRun({ text: 'S²', font: FONT, size: SZ_TINY, bold: true }),
          new TextRun({ text: ' ARCHITEKTEN specht-schendel PartGmbB', font: FONT, size: SZ_TINY }),
        ],
      }),
      trennlinie,
    ],
  });

  // ── Folgeseiten Kopfzeile ─────────────────────────
  // Quadratisches S²-Symbol + Trennlinie
  const headerDefault = new Header({
    children: [
      new Paragraph({
        spacing: { before: 0, after: 0 },
        children: [logoQuad()],
      }),
      trennlinie,
    ],
  });

  // ── Fußzeile ──────────────────────────────────────
  const footerContent = new Footer({
    children: [
      new Paragraph({
        spacing: { before: 0, after: 0, line: 215, lineRule: 'auto' },
        border: { top: { style: BorderStyle.SINGLE, size: 4, color: '000000', space: 1 } },
        tabStops: [{ type: TabStopType.RIGHT, position: TAB_POS_RIGHT }],
        children: [
          new TextRun({ text: 'S²', font: FONT, size: SZ_TINY, bold: true }),
          new TextRun({ text: ' ARCHITEKTEN specht-schendel  |  ' + emailInfo, font: FONT, size: SZ_TINY }),
          new TextRun({ text: '\t', font: FONT, size: SZ_TINY }),
          new TextRun({ text: 'Seite ', font: FONT, size: SZ_TINY }),
          new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: SZ_TINY }),
          new TextRun({ text: ' von ', font: FONT, size: SZ_TINY }),
          new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: SZ_TINY }),
        ],
      }),
      new Paragraph({
        spacing: { before: 0, after: 0, line: 215, lineRule: 'auto' },
        children: [new TextRun({ text: kontakt1, font: FONT, size: SZ_TINY })],
      }),
      new Paragraph({
        spacing: { before: 0, after: 0, line: 215, lineRule: 'auto' },
        children: [new TextRun({ text: kontakt2, font: FONT, size: SZ_TINY })],
      }),
    ],
  });

  // ═══════════════════════════════════════════════════
  // 8. DOKUMENT ZUSAMMENBAUEN
  // ═══════════════════════════════════════════════════
  const doc = new Document({
    styles: {
      default: {
        document: { run: { font: FONT, size: SZ_NORMAL } },
      },
    },
    sections: [{
      properties: {
        page: {
          size: { width: 11906, height: 16838 }, // A4
          margin: { top: 2835, right: 1418, bottom: 1134, left: 1418, header: 709, footer: 567 },
        },
        titlePage: true,
      },
      headers: { default: headerDefault, first: headerFirstPage },
      footers: { default: footerContent },
      children: [
        // 1. Titelzeile (PROTOKOLL + Nr.) – als eigener Absatz vor der Tabelle
        new Paragraph({
          spacing: { before: 200, after: 160, line: 240, lineRule: 'auto' },
          children: [
            run('PROTOKOLL', { bold: true, size: 28 }),
            run('  |  ', { size: 28 }),
            run(`Projektprotokoll Information Nr. ${termin.nr}`, { size: 28 }),
          ],
        }),
        // 2. Projektdaten (ohne Titelzeile, ohne Verteiler)
        kopfTabelle,
        emptyPara(SZ_TINY),
        // 3. Verteiler
        verteilerTabelle,
        emptyPara(SZ_TINY),
        // 4. Protokollinhalte / Hinweise
        ...hinweisAbschnitte,
        emptyPara(SZ_TINY),
        // 5. Allgemeines
        allgTabelle,
        emptyPara(SZ_TINY),
        // 6. Bautagebuch
        btbTabelle,
        // 7. Protokollpunkte
        ...ppTabellen,
        emptyPara(SZ_SMALL),
        naechsterTermin,
        emptyPara(SZ_TINY),
        texterlaeuterung,
        widerspruch,
        emptyPara(SZ_TINY),
        aufgestellt,
        ...anlagenZeilen,
      ],
    }],
  });

  Packer.toBlob(doc).then(blob => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${termin.datum.replace(/-/g,'')}_Projektprotokoll_Nr${termin.nr}.docx`;
    a.click();
    URL.revokeObjectURL(url);
  });
}

// ─── EXPORT PDF ──────────────────────────────────────
function exportPdf() {
  document.getElementById('export-menu').classList.add('hidden');
  alert('PDF-Export: Bitte nutze im Browser "Drucken → Als PDF speichern". Drucklayout ist optimiert.');
}
window.exportPdf = exportPdf;

// ─── DIKTAT / SPRACHEINGABE ──────────────────────────
let recognition = null;
let currentDiktatField = null;

function startDiktat(fieldId) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert('Spracherkennung wird in diesem Browser nicht unterstützt. Bitte Chrome oder Edge verwenden.');
    return;
  }

  const btn = document.querySelector(`[onclick="startDiktat('${fieldId}')"]`);

  if (recognition && currentDiktatField === fieldId) {
    recognition.stop();
    recognition = null;
    currentDiktatField = null;
    if (btn) { btn.textContent = '🎤 Diktieren'; btn.classList.remove('recording'); }
    return;
  }

  if (recognition) recognition.stop();

  recognition = new SpeechRecognition();
  recognition.lang = 'de-DE';
  recognition.continuous = true;
  recognition.interimResults = false;
  currentDiktatField = fieldId;

  recognition.onresult = (event) => {
    const field = document.getElementById(fieldId);
    const transcript = event.results[event.results.length - 1][0].transcript;
    field.value += (field.value ? ' ' : '') + transcript;
  };

  recognition.onend = () => {
    if (btn) { btn.textContent = '🎤 Diktieren'; btn.classList.remove('recording'); }
    recognition = null;
    currentDiktatField = null;
  };

  recognition.start();
  if (btn) { btn.textContent = '⏹ Stop'; btn.classList.add('recording'); }
}
window.startDiktat = startDiktat;

// ─── HILFSFUNKTIONEN ─────────────────────────────────
function formatDatum(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

function getKW(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

function esc(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escNL(str) {
  return esc(str).replace(/\n/g, '<br>');
}
