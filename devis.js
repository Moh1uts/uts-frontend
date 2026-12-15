const regLabels = {
  fr: {
    name:"Nom / Société", phone:"Téléphone / WhatsApp", email:"Email", city:"Ville de départ",
    dest:"Destination", date:"Date d'expédition souhaitée", nature:"Nature de la marchandise",
    colis:"Nombre de colis", poids:"Poids brut approx. (kg)",
    longueur:"Longueur (cm)", largeur:"Largeur (cm)", hauteur:"Hauteur (cm)", volume:"Volume total (m³)",
    box:"Colis", gerbable:"Marchandise gerbable", ice:"ICE", notes:"Notes complémentaires",
    subject:"Nouvelle demande de devis", intro:"Nouvelle demande de devis reçue depuis le site :",
    na:"Non précisé",
    successTitle:"Merci ! Votre demande a bien été préparée.",
    successHint:"Si votre application WhatsApp ou email ne s'est pas ouverte automatiquement, copiez le message ci-dessous et envoyez-le manuellement à contact@unitedtransportsolutions.com ou au +212 700-172779.",
    copyBtn:"Copier le message", copyBtnDone:"Copié !", openEmailBtn:"Ouvrir mon application email"
  },
  en: {
    name:"Name / Company", phone:"Phone / WhatsApp", email:"Email", city:"Departure city",
    dest:"Destination", date:"Requested shipping date", nature:"Nature of goods",
    colis:"Number of packages", poids:"Approx. gross weight (kg)",
    longueur:"Length (cm)", largeur:"Width (cm)", hauteur:"Height (cm)", volume:"Total volume (m³)",
    box:"Package", gerbable:"Stackable goods", ice:"ICE (business ID)", notes:"Additional notes",
    subject:"New quote request", intro:"New quote request received from the website:",
    na:"Not specified",
    successTitle:"Thank you! Your request has been prepared.",
    successHint:"If your WhatsApp or email app did not open automatically, copy the message below and send it manually to contact@unitedtransportsolutions.com or +212 700-172779.",
    copyBtn:"Copy message", copyBtnDone:"Copied!", openEmailBtn:"Open my email app"
  },
  ar: {
    name:"الاسم / الشركة", phone:"الهاتف / واتساب", email:"البريد الإلكتروني", city:"مدينة الانطلاق",
    dest:"الوجهة", date:"تاريخ الشحن المطلوب", nature:"نوع البضاعة",
    colis:"عدد الطرود", poids:"الوزن الإجمالي التقريبي (كغ)",
    longueur:"الطول (سم)", largeur:"العرض (سم)", hauteur:"الارتفاع (سم)", volume:"الحجم الإجمالي (م³)",
    box:"طرد", gerbable:"قابلة للتكديس", ice:"ICE", notes:"ملاحظات إضافية",
    subject:"طلب عرض سعر جديد", intro:"تم استلام طلب عرض سعر جديد من الموقع:",
    na:"غير محدد",
    successTitle:"شكرًا! تم إعداد طلبكم.",
    successHint:"إذا لم يفتح تطبيق واتساب أو البريد الإلكتروني تلقائيًا، انسخوا الرسالة أدناه وأرسلوها يدويًا إلى contact@unitedtransportsolutions.com أو +212 700-172779.",
    copyBtn:"نسخ الرسالة", copyBtnDone:"تم النسخ!", openEmailBtn:"فتح تطبيق البريد الإلكتروني"
  }
};

let regSubmitInProgress = false;

// Multi-box dimensions: a visitor with several boxes clicks "+ Ajouter une
// boîte" to get another Longueur/Largeur/Hauteur row. Every box shares the
// same unit (regDimUnit, cm or m); regVolume shows the TOTAL volume summed
// across every box, auto-computed and read-only. Box rows are plain DOM
// elements (no framework), tracked by a simple counter for unique ids.
let regBoxCount = 0;

function regBoxRowHtml(idx){
  const L = regLabels[currentLang] || regLabels.fr;
  const removeLabel = (document.querySelector('[data-i18n="f_removebox"]') || {}).textContent
    || (currentLang === 'en' ? 'Remove' : currentLang === 'ar' ? 'إزالة' : 'Retirer');
  const qtyTitle = currentLang === 'en' ? 'Number of identical packages of this size'
    : currentLang === 'ar' ? 'عدد الطرود المتطابقة بهذا الحجم'
    : 'Nombre de colis identiques de cette taille';
  return '' +
    '<div class="reg-box-row" data-box="' + idx + '">' +
      '<input type="number" class="reg-box-l" min="0" step="0.01" placeholder="' + L.longueur.replace(' (cm)','') + '">' +
      '<input type="number" class="reg-box-w" min="0" step="0.01" placeholder="' + L.largeur.replace(' (cm)','') + '">' +
      '<input type="number" class="reg-box-h" min="0" step="0.01" placeholder="' + L.hauteur.replace(' (cm)','') + '">' +
      '<span class="reg-box-qty-wrap" title="' + qtyTitle + '">' +
        '<span class="reg-box-qty-x">×</span>' +
        '<input type="number" class="reg-box-qty" min="1" step="1" value="1">' +
      '</span>' +
      '<button type="button" class="reg-box-remove btn small ghost" title="' + removeLabel + '">✕</button>' +
    '</div>';
}

function regAddBox(){
  const wrap = document.getElementById('regBoxesWrap');
  const row = document.createElement('div');
  row.innerHTML = regBoxRowHtml(regBoxCount++);
  const el = row.firstElementChild;
  wrap.appendChild(el);
  el.querySelectorAll('input').forEach(inp => {
    inp.addEventListener('input', recomputeRegVolume);
    inp.addEventListener('change', recomputeRegVolume);
  });
  el.querySelector('.reg-box-remove').addEventListener('click', () => {
    // Always keep at least one row - a visitor with one box shouldn't be
    // able to end up with zero dimension fields to fill in.
    const rows = wrap.querySelectorAll('.reg-box-row');
    if(rows.length <= 1) return;
    el.remove();
    regSyncRemoveButtons();
    recomputeRegVolume();
  });
  regSyncRemoveButtons();
  recomputeRegVolume();
}

function regSyncRemoveButtons(){
  const rows = document.getElementById('regBoxesWrap').querySelectorAll('.reg-box-row');
  rows.forEach(row => {
    row.querySelector('.reg-box-remove').style.display = rows.length > 1 ? '' : 'none';
  });
}

// Reads every box row into {longueur, largeur, hauteur, count} (raw, in
// whatever unit regDimUnit currently is), skipping rows left completely
// empty. `count` is the "×" smart-dimensions field - how many identical
// boxes of that exact size, so a visitor with 3 identical boxes fills in
// one row with count=3 instead of pasting the same dimensions three times.
function regReadBoxes(){
  const rows = document.getElementById('regBoxesWrap').querySelectorAll('.reg-box-row');
  const boxes = [];
  rows.forEach(row => {
    const l = row.querySelector('.reg-box-l').value.trim();
    const w = row.querySelector('.reg-box-w').value.trim();
    const h = row.querySelector('.reg-box-h').value.trim();
    const qtyRaw = parseInt(row.querySelector('.reg-box-qty').value, 10);
    const count = Number.isFinite(qtyRaw) && qtyRaw > 1 ? qtyRaw : 1;
    if(l || w || h) boxes.push({ longueur: l, largeur: w, hauteur: h, count });
  });
  return boxes;
}

function regResetBoxes(){
  document.getElementById('regBoxesWrap').innerHTML = '';
  regBoxCount = 0;
  regAddBox();
}

// Total volume across every box, in m³, shown read-only in regVolume.
// Each row's volume is multiplied by its own "×" quantity, so 3 identical
// 1m³ boxes entered as one row with count=3 still count as 3m³ total.
function recomputeRegVolume(){
  const unit = document.getElementById('regDimUnit').value; // 'cm' | 'm'
  const volumeEl = document.getElementById('regVolume');
  let totalM3 = 0;
  let any = false;
  regReadBoxes().forEach(b => {
    const l = parseFloat(b.longueur) || 0, w = parseFloat(b.largeur) || 0, h = parseFloat(b.hauteur) || 0;
    if(l > 0 && w > 0 && h > 0){
      const cubic = l * w * h;
      totalM3 += ((unit === 'cm') ? (cubic / 1000000) : cubic) * (b.count || 1);
      any = true;
    }
  });
  volumeEl.value = any ? totalM3.toFixed(3) : '';
}

document.getElementById('regAddBoxBtn').addEventListener('click', regAddBox);
document.getElementById('regDimUnit').addEventListener('change', recomputeRegVolume);
regAddBox(); // start with a single box row

function submitRegistration(channel){
  if(regSubmitInProgress) return; // ignore rapid repeat clicks (prevents duplicate leads)
  const val = id => document.getElementById(id).value.trim();
  const name = val('regName');
  const phoneCode = document.getElementById('regPhoneCode').value;
  const phoneNumber = val('regPhoneNumber');
  const phone = phoneNumber ? `${phoneCode} ${phoneNumber}` : '';
  const email = val('regEmail');
  const city = document.getElementById('regCity').value;
  // Destination is now city + country (so the dashboard can auto-suggest
  // nearby arrival airports instead of a fixed European list - see
  // backend/src/services/airports.js). "Autre" swaps in the free-text field,
  // same pattern as the staff "Ajouter une demande" form.
  const destCity = val('regDestCity');
  const regDestCountrySel = document.getElementById('regDestCountry');
  const destCountry = regDestCountrySel.value === 'Autre' ? val('regDestCountryOther') : regDestCountrySel.value;
  const dest = (destCity && destCountry) ? `${destCity}, ${destCountry}` : (destCity || destCountry);
  const date = val('regDate');
  const nature = val('regNature');
  const colis = val('regColis');
  const poids = val('regPoids');
  const dimUnit = document.getElementById('regDimUnit').value; // 'cm' | 'm'
  const dimUnitLabel = dimUnit === 'm' ? 'm' : 'cm';
  const boxesRaw = regReadBoxes(); // [{longueur, largeur, hauteur, count}, ...] in whatever unit regDimUnit is
  const volume = val('regVolume'); // total, always m³
  // Normalize every box to cm for the backend/database, regardless of what
  // the visitor picked, so stored dimensions are always in the same unit.
  // `count` (the "×" smart-dimensions field) passes straight through - the
  // backend groups/sums it, see src/services/dimensions.js.
  const toCm = v => v ? (dimUnit === 'm' ? (parseFloat(v) * 100) : parseFloat(v)) : '';
  const dimensions = boxesRaw
    .map(b => ({ longueur: toCm(b.longueur), largeur: toCm(b.largeur), hauteur: toCm(b.hauteur), count: b.count }))
    .filter(b => b.longueur && b.largeur && b.hauteur);
  // Legacy single-box columns (first box), kept for older parts of the
  // backend/reports that only know about longueur/largeur/hauteur.
  const longueur = dimensions[0] ? dimensions[0].longueur : '';
  const largeur = dimensions[0] ? dimensions[0].largeur : '';
  const hauteur = dimensions[0] ? dimensions[0].hauteur : '';
  const gerbable = document.getElementById('regGerbable').value;
  const ice = val('regIce');
  const notes = val('regNotes');

  const errorEl = document.getElementById('regError');
  if(!name || !phone || !email || !city || !destCity || !destCountry || !nature || !poids || !gerbable){
    errorEl.style.display = 'block';
    return;
  }
  errorEl.style.display = 'none';

  // Lock the buttons now, before the backend call fires, so extra clicks
  // (impatience, slow connection, double-tap on mobile) can't create
  // duplicate entries in the "Clients Potentiels" dashboard.
  regSubmitInProgress = true;
  const waBtn = document.getElementById('regSendWaBtn');
  const emailBtn = document.getElementById('regSendEmailBtn');
  waBtn.disabled = true;
  emailBtn.disabled = true;
  waBtn.style.opacity = '0.6';
  emailBtn.style.opacity = '0.6';

  // --- Backend integration ---------------------------------------------
  // Logs this quote into the backend's "Potential Clients" so it shows up
  // in the dashboard automatically. Replace BACKEND_URL and API_KEY below
  // with the real values once the backend is deployed (see backend/README.md
  // section "Connecting the website to this backend"). If this fails or
  // isn't configured yet, the WhatsApp/email flow below still works as normal.
  const BACKEND_URL = 'https://uts-backendrepo.onrender.com/api/public/quote';
  const API_KEY = '58ba20dcbf0267bd5b97e3cdbfd810b12a5ee38574c7a520';
  fetch(BACKEND_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': API_KEY },
    body: JSON.stringify({ name, phone, email, city, destination: dest, destinationCity: destCity, destinationCountry: destCountry, preferredDate: date, nature, packages: colis, weightKg: poids, longueur, largeur, hauteur, dimensions, volume, gerbable, ice, notes, attribution: getUtsAttribution() })
  }).catch(() => { /* silent - WhatsApp/email fallback below still works */ });

  const L = regLabels[currentLang] || regLabels.fr;
  // One "Boîte N: L x l x H cm" line per box (raw entered values, in
  // whatever unit the visitor picked), or a single "non précisé" line if
  // every box was left empty.
  const boxLines = boxesRaw.length
    ? boxesRaw.map((b, i) => `${L.box} ${i + 1}: ${b.longueur || '—'} x ${b.largeur || '—'} x ${b.hauteur || '—'} ${dimUnitLabel}${b.count > 1 ? ` x${b.count}` : ''}`)
    : [`${L.box} 1: ${L.na}`];
  const lines = [
    L.intro, '',
    `${L.name}: ${name}`,
    `${L.phone}: ${phone}`,
    `${L.email}: ${email || L.na}`,
    `${L.city}: ${city}`,
    `${L.dest}: ${dest}`,
    `${L.date}: ${date || L.na}`,
    `${L.nature}: ${nature}`,
    `${L.colis}: ${colis || L.na}`,
    `${L.poids}: ${poids}`,
    ...boxLines,
    `${L.volume}: ${volume || L.na}`,
    `${L.gerbable}: ${gerbable || L.na}`,
    `${L.ice}: ${ice || L.na}`,
    `${L.notes}: ${notes || L.na}`
  ];
  const message = lines.join('\n');

  if(channel === 'whatsapp'){
    window.open('https://wa.me/212700172779?text=' + encodeURIComponent(message), '_blank');
  } else {
    const subject = encodeURIComponent(L.subject + ' — ' + name);
    const mailtoHref = 'mailto:contact@unitedtransportsolutions.com?subject=' + subject + '&body=' + encodeURIComponent(message);
    window.location.href = mailtoHref;
    document.getElementById('regMailtoLink').href = mailtoHref;
  }

  // Always show an on-page confirmation + copyable fallback, since a
  // WhatsApp/email app may not open automatically (no default app configured,
  // popup blocked, etc.) and the user would otherwise see no feedback at all.
  document.getElementById('regSuccessTitle').textContent = L.successTitle;
  document.getElementById('regSuccessHint').textContent = L.successHint;
  document.getElementById('regSuccessText').value = message;
  document.getElementById('regCopyBtn').textContent = L.copyBtn;
  const mailtoLinkEl = document.getElementById('regMailtoLink');
  mailtoLinkEl.style.display = (channel === 'email') ? 'inline-block' : 'none';
  mailtoLinkEl.textContent = L.openEmailBtn;
  document.getElementById('regSuccess').style.display = 'block';
  document.getElementById('regSuccess').scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  // Clear the form and re-enable the buttons so that navigating away and
  // back (this is a single-page app, so the DOM/state persists - it's not a
  // fresh page load) shows a clean, ready-to-fill form instead of the old
  // values with the buttons stuck disabled.
  ['regName','regPhoneNumber','regEmail','regDestCity','regDestCountryOther','regDate','regNature','regColis','regPoids','regVolume','regIce','regNotes'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('regCity').selectedIndex = 0;
  document.getElementById('regDestCountry').selectedIndex = 0;
  document.getElementById('regDestCountryOther').style.display = 'none';
  document.getElementById('regPhoneCode').selectedIndex = 0;
  document.getElementById('regGerbable').selectedIndex = 0;
  document.getElementById('regDimUnit').selectedIndex = 0;
  regResetBoxes();
  regSubmitInProgress = false;
  waBtn.disabled = false;
  emailBtn.disabled = false;
  waBtn.style.opacity = '';
  emailBtn.style.opacity = '';
}

function copyRegMessage(){
  const textEl = document.getElementById('regSuccessText');
  const btn = document.getElementById('regCopyBtn');
  const L = regLabels[currentLang] || regLabels.fr;
  const done = () => { btn.textContent = L.copyBtnDone; setTimeout(() => { btn.textContent = L.copyBtn; }, 2000); };
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(textEl.value).then(done).catch(() => { textEl.select(); document.execCommand('copy'); done(); });
  } else {
    textEl.select();
    document.execCommand('copy');
    done();
  }
}
