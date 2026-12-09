/* netanellocks.co.il – שליחת פניות מהטופס ולחיצות טלפון/וואטסאפ לגיליון הלידים */
(function () {
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbzEZ5S1THaKFMTBhwY-7cHm2iGNQHgS_2xCRGOuMFuyEK2L9mHliDxLC-KAiE1kUEgvEQ/exec';

  // שמות העמודים בעברית (במקום הכתובת)
  var PAGE_NAMES = {
    '/': 'דף הבית',
    '/index.html': 'דף הבית',
    '/porzat-dlatot': 'פריצת דלתות',
    '/tsilindrim': 'צילינדרים',
    '/manulim-hachamim': 'מנעולים חכמים',
    '/manulei-shabbat': 'מנעולי שבת',
    '/manul-kasefet': 'מנעול כספת',
    '/dlatot-ve-tosafot': 'דלתות ותוספות'
  };

  function pageName() {
    var p = location.pathname || '/';
    return PAGE_NAMES[p] || PAGE_NAMES[p.replace(/\.html$/, '').replace(/\/$/, '')] || p;
  }

  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

  // איזה כפתור נלחץ – שם קצר וברור
  function buttonLabel(el) {
    try {
      if (!el || !el.closest) return '';
      var c;
      if (el.closest('.wa-bubble')) return 'בועת וואטסאפ צפה';
      if (el.closest('.nb-call, .nb-wa')) return 'סרגל עליון';
      if (el.closest('.mb-call, .mb-wa')) return 'סרגל תחתון (נייד)';
      if ((c = el.closest('.area-card'))) return 'כרטיס אזור: ' + clean(c.textContent);
      if (el.closest('.shabbat-note')) return 'הערת שבת';
      if (el.closest('footer')) return 'תחתית העמוד';
      var a = el.closest('a, button, [onclick]') || el;
      var text = clean(a.textContent) || clean(a.getAttribute('aria-label'));
      var where = '';
      if (el.closest('.hero-btns')) {
        where = 'ראש העמוד';
      } else {
        var sec = el.closest('section');
        var h = sec && sec.querySelector('h1, h2, h3');
        if (h) where = clean(h.textContent).slice(0, 40);
        else if (el.closest('main')) where = 'גוף העמוד';
      }
      return (text + (where ? ' | ' + where : '')).slice(0, 120);
    } catch (e) {
      return '';
    }
  }

  function labelFor(host) {
    host = (host || '').replace(/^www\./, '');
    if (/(^|\.)google\./.test(host)) return 'גוגל';
    if (/(^|\.)bing\.com$/.test(host)) return 'בינג';
    if (/chatgpt\.com$|openai\.com$/.test(host)) return 'ChatGPT';
    if (/instagram\.com$/.test(host)) return 'אינסטגרם';
    if (/tiktok\.com$/.test(host)) return 'טיקטוק';
    if (/facebook\.com$|fb\.com$|fb\.me$/.test(host)) return 'פייסבוק';
    if (/easy\.co\.il$/.test(host)) return 'איזי';
    if (/b144\.co\.il$/.test(host)) return 'B144';
    return host;
  }

  function detectSource() {
    try {
      var saved = sessionStorage.getItem('nl_src');
      if (saved) return saved;
    } catch (e) {}
    var src = '';
    try {
      var p = new URLSearchParams(location.search);
      if (p.get('gclid') || p.get('gbraid') || p.get('wbraid')) {
        src = 'Google Ads';
      } else if (p.get('utm_source')) {
        src = p.get('utm_source').slice(0, 60);
      } else if (document.referrer) {
        var host = new URL(document.referrer).hostname.replace(/^www\./, '');
        if (host !== location.hostname.replace(/^www\./, '')) src = labelFor(host);
      } else {
        src = 'ישיר';
      }
    } catch (e) {}
    if (src) {
      try { sessionStorage.setItem('nl_src', src); } catch (e) {}
    }
    return src || 'ישיר';
  }

  var SOURCE = detectSource();

  function send(payload) {
    if (!ENDPOINT || ENDPOINT.indexOf('https://') !== 0) return;
    payload.page = pageName();
    payload.source = SOURCE;
    var body = JSON.stringify(payload);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain;charset=UTF-8' }))) return;
    } catch (e) {}
    try {
      fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: body });
    } catch (e) {}
  }

  // נקרא מהטופס בדף הבית
  window.nlSendLead = function (lead) {
    lead.kind = 'lead';
    send(lead);
  };

  // הטופס פותח וואטסאפ – לא לספור את זה כלחיצה על כפתור וואטסאפ
  var skipNextWhatsapp = false;
  window.nlSkipNextWhatsapp = function () { skipNextWhatsapp = true; };

  function logClick(type, el) { send({ kind: 'click', type: type, button: buttonLabel(el) }); }

  // Google Ads + Analytics לכפתורי וואטסאפ שלא נספרים במעקב הרגיל של הדף
  // (בועת וואטסאפ, הערת שבת, כרטיסי ערים – נפתחים דרך window.open – ושליחת הטופס).
  // קישורי wa.me ו-tel: רגילים כבר נספרים בקוד שבראש כל עמוד, ולכן לא נספרים כאן שוב.
  var ADS_WHATSAPP = 'AW-18236884391/ZCGVCLeV7b0dEKeLg_hD';
  var GA_ID = 'G-B4R1P4HWGD';
  function reportWhatsapp(method) {
    try {
      if (typeof window.gtag !== 'function') return;
      window.gtag('event', 'conversion', { send_to: ADS_WHATSAPP });
      window.gtag('event', 'contact_click', { method: method, send_to: GA_ID });
    } catch (e) {}
  }

  // הלחיצה האחרונה – כדי לדעת איזה כפתור פתח וואטסאפ דרך window.open
  var lastClickEl = null, lastClickTime = 0;

  // קישורי טלפון ווואטסאפ רגילים
  document.addEventListener('click', function (e) {
    lastClickEl = e.target;
    lastClickTime = Date.now();
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.indexOf('tel:') === 0) logClick('phone', a);
    else if (/wa\.me|whatsapp/i.test(href)) logClick('whatsapp', a);
  }, true);

  // כפתורים שפותחים וואטסאפ דרך window.open (כרטיסי ערים, בועת וואטסאפ, הערת שבת)
  var originalOpen = window.open;
  window.open = function (url) {
    try {
      if (/wa\.me|whatsapp/i.test(String(url))) {
        if (skipNextWhatsapp) {
          // הטופס: הפנייה כבר נשמרה בגיליון הפניות – רק מדווחים לגוגל
          skipNextWhatsapp = false;
          reportWhatsapp('form');
        } else {
          logClick('whatsapp', Date.now() - lastClickTime < 2000 ? lastClickEl : null);
          reportWhatsapp('whatsapp');
        }
      }
    } catch (e) {}
    return originalOpen.apply(window, arguments);
  };
})();
