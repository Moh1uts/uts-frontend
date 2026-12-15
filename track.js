// --- Lead attribution -------------------------------------------------------
// Remembers HOW a visitor found the site (Google Ads click, LinkedIn post,
// a link in a prospecting email, a Google search...) so that when they
// later send a quote request, the backend knows which marketing brought
// them in. Shown in the dashboard as "Provenance" and in "Rapport Canaux".
//
// Rule: a visit that arrives through a tagged link (utm_* or a Google Ads
// gclid) always replaces what was stored; an untagged visit from another
// site is only stored if nothing was stored yet. Kept 90 days.
(function () {
  var KEY = 'uts_attribution';
  var MAX_AGE = 90 * 24 * 60 * 60 * 1000;
  try {
    var params = new URLSearchParams(window.location.search);
    var tagged = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid'].forEach(function (k) {
      var v = params.get(k);
      if (v) tagged[k] = v.slice(0, 300);
    });
    var hasTags = Object.keys(tagged).length > 0;
    var ref = document.referrer || '';
    var external = ref && ref.indexOf(window.location.hostname) === -1;

    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
    if (saved && saved.savedAt && Date.now() - saved.savedAt > MAX_AGE) saved = null;

    if (hasTags || (!saved && external)) {
      var record = tagged;
      record.landingPage = (window.location.pathname + window.location.hash).slice(0, 300);
      record.referrer = ref.slice(0, 300);
      record.firstVisitAt = new Date().toISOString();
      record.savedAt = Date.now();
      localStorage.setItem(KEY, JSON.stringify(record));
    } else if (!saved) {
      // Typed the address / bookmark: remember the first visit time only.
      localStorage.setItem(KEY, JSON.stringify({ landingPage: window.location.pathname, firstVisitAt: new Date().toISOString(), savedAt: Date.now() }));
    }
  } catch (e) { /* private browsing / storage blocked: attribution just stays empty */ }

  window.getUtsAttribution = function () {
    try {
      var a = JSON.parse(localStorage.getItem(KEY) || 'null') || {};
      delete a.savedAt;
      return a;
    } catch (e) { return {}; }
  };
})();

// --- Old links -------------------------------------------------------------
// The site used to be one page; outreach emails, QR codes and the backend's
// "Get a Quote Now" button link to unitedtransportsolutions.com/#page-contact.
// Those still work: on the home page, an old #... link jumps to its new page.
(function () {
  var map = {
    'page-contact': 'devis.html', 'page-privacy': 'confidentialite.html',
    'page-terms': 'conditions.html', 'services': 'services.html',
    'how': 'comment-ca-marche.html', 'why': 'pourquoi-nous.html'
  };
  var target = map[window.location.hash.slice(1)];
  var onHome = /(^|\/)(index\.html)?$/.test(window.location.pathname);
  // The visit's source (utm tags / referrer) was already saved above, so the
  // new page is opened without them - otherwise it would be re-saved with
  // our own home page as the referrer.
  if (target && onHome) window.location.replace(target);
})();
