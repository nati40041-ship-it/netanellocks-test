/* netanellocks.co.il – שליחת פניות מהטופס ולחיצות טלפון/וואטסאפ לגיליון הלידים */
(function () {
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbzEZ5S1THaKFMTBhwY-7cHm2iGNQHgS_2xCRGOuMFuyEK2L9mHliDxLC-KAiE1kUEgvEQ/exec';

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
    payload.page = location.pathname;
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

  function logClick(type) { send({ kind: 'click', type: type }); }

  // קישורי טלפון ווואטסאפ רגילים
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.indexOf('tel:') === 0) logClick('phone');
    else if (/wa\.me|whatsapp/i.test(href)) logClick('whatsapp');
  }, true);

  // כפתורים שפותחים וואטסאפ דרך window.open (כרטיסי ערים, בועת וואטסאפ ועוד)
  var originalOpen = window.open;
  window.open = function (url) {
    try {
      if (/wa\.me|whatsapp/i.test(String(url))) {
        if (skipNextWhatsapp) skipNextWhatsapp = false;
        else logClick('whatsapp');
      }
    } catch (e) {}
    return originalOpen.apply(window, arguments);
  };
})();
