// Cookietoestemming + Meta-pixel (laadt pas na toestemming voor marketingcookies).
// Bezoekers via TikTok (utm_source=tiktok of ttclid in de link) krijgen de TikTok-pixel
// en NOOIT de Meta-pixel: hun aanvragen mogen niet als Meta-lead tellen (Thibo 18/12).
(function () {
  var PIXEL_ID = "4314613288605647";
  var TIKTOK_PIXEL_ID = "D3UDA93C77U1STIOSFQ0"; // "Pixel van Renobest", TikTok-advertiser Renobest BV
  var KEY = "renobest-cookie-consent";
  var TIKTOK_KEY = "renobest-via-tiktok";

  // Eén keer via TikTok binnen = de hele sessie TikTok (ook na herladen of terugkeren in dezelfde tab).
  var viaTikTok = (function () {
    var fromUrl = false;
    try {
      var params = new URLSearchParams(window.location.search);
      fromUrl = /tiktok/i.test(params.get("utm_source") || "") || !!params.get("ttclid");
    } catch (error) {
      fromUrl = false;
    }
    try {
      if (fromUrl) sessionStorage.setItem(TIKTOK_KEY, "1");
      return fromUrl || sessionStorage.getItem(TIKTOK_KEY) === "1";
    } catch (error) {
      return fromUrl;
    }
  })();
  window.renobestViaTikTok = function () { return viaTikTok; };

  function readConsent() {
    try {
      return localStorage.getItem(KEY);
    } catch (error) {
      return null;
    }
  }

  function saveConsent(value) {
    try {
      localStorage.setItem(KEY, value);
    } catch (error) {
      // localStorage niet beschikbaar: enkel voor deze pagina
    }
  }

  function loadTikTokPixel() {
    if (window.ttq) return;
    /* eslint-disable */
    !function (w, d, t) {
      w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=i,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script");n.type="text/javascript",n.async=!0,n.src=i+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};
      ttq.load(TIKTOK_PIXEL_ID);
      ttq.page();
    }(window, document, "ttq");
    /* eslint-enable */
  }

  function loadPixel() {
    if (viaTikTok) {
      loadTikTokPixel();
      return;
    }
    if (window.fbq) return;
    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq("init", PIXEL_ID);
    window.fbq("track", "PageView");
  }

  function sha256(value) {
    if (!value || !window.crypto || !window.crypto.subtle || !window.TextEncoder) return Promise.resolve("");
    return window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)).then(function (buffer) {
      return Array.prototype.map.call(new Uint8Array(buffer), function (byte) {
        return ("0" + byte.toString(16)).slice(-2);
      }).join("");
    });
  }

  function newEventId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return String(Date.now()) + "-" + Math.random().toString(16).slice(2);
  }

  // Conversions API (server) via Zapier-workflow "Renobest | Calculator-LP Lead -> Meta Conversions API":
  // zelfde Lead met hetzelfde eventID als de pixel, zodat Meta ontdubbelt. Enkel met cookietoestemming,
  // nooit voor TikTok-bezoekers; de workflow controleert meta_lead, mail en gsm opnieuw.
  var CAPI_HOOK = "https://hooks.zapier.com/hooks/catch/5723286/CqaRmg8d92whwfl0v/";

  function readCookie(name) {
    var match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    return match ? decodeURIComponent(match[1]) : "";
  }

  function sendCapiLead(details) {
    if (viaTikTok || readConsent() !== "all" || !details || !details.eventId) return;
    var user = details.user || {};
    var params = new URLSearchParams(window.location.search);
    var body = new URLSearchParams({
      aanvraag_id: details.eventId,
      meta_lead: "ja",
      email: String(user.email || ""),
      phone: String(user.phone || ""),
      first_name: String(user.firstName || ""),
      last_name: String(user.lastName || ""),
      postcode: String(user.postcode || ""),
      fbclid: params.get("fbclid") || "",
      fbc: readCookie("_fbc"),
      event_source_url: window.location.href.split("#")[0],
      test_event_code: params.get("test_event_code") || ""
    });
    try {
      // Formulier-POST zonder CORS-preflight; keepalive overleeft het wisselen van scherm.
      fetch(CAPI_HOOK, { method: "POST", mode: "no-cors", keepalive: true, body: body });
    } catch (error) {
      // CAPI faalt stil; de pixel en de aanvraag zelf gaan gewoon door
    }
  }

  // Wordt opgeroepen door app.js na een geslaagde aanvraag.
  // Lead pas na de controle in app.js (geldig gsm-nummer, geen nepnaam/-mail, gekwalificeerd).
  // Advanced matching: e-mail, gsm, naam en postcode gaan mee; de pixel hasht ze zelf (SHA-256).
  window.renobestTrackLead = function (details) {
    if (viaTikTok) {
      if (!window.ttq) return;
      var user = (details && details.user) || {};
      var email = String(user.email || "").trim().toLowerCase();
      var phone = String(user.phone || "").replace(/[^0-9+]/g, "");
      if (/^0[0-9]{9}$/.test(phone)) phone = "+32" + phone.slice(1);
      var eventId = (details && details.eventId) || newEventId();
      var sendLead = function () {
        window.ttq.track("SubmitForm", {
          content_name: "calculator",
          content_category: (details && details.interesse) || ""
        }, { event_id: eventId });
      };
      // Advanced matching: TikTok vraagt SHA-256 van mail en gsm (E.164).
      sha256(email).then(function (hashedEmail) {
        return sha256(phone).then(function (hashedPhone) {
          var match = {};
          if (hashedEmail) match.email = hashedEmail;
          if (hashedPhone) match.phone_number = hashedPhone;
          try { window.ttq.identify(match); } catch (error) { /* pixel faalt stil */ }
        });
      }).catch(function () {}).then(sendLead);
      return;
    }
    sendCapiLead(details);
    if (!window.fbq) return;
    if (details && details.user && window.LeadValidatie) {
      try { window.fbq("init", PIXEL_ID, window.LeadValidatie.matchData(details.user)); } catch (error) { /* pixel faalt stil */ }
    }
    window.fbq("trackSingle", PIXEL_ID, "Lead", {
      content_name: "calculator",
      content_category: (details && details.interesse) || ""
    }, { eventID: (details && details.eventId) || newEventId() });
    // Wil de lead een afspraak (showroom of thuis), dan ook een Schedule-event:
    // daarop kan de campagne optimaliseren in plaats van op elke calculatorlead.
    if (details && details.afspraak) {
      window.fbq("trackSingle", PIXEL_ID, "Schedule", {
        content_name: "calculator",
        content_category: details.interesse || "",
        afspraak: details.afspraak
      }, { eventID: "schedule-" + ((details && details.eventId) || newEventId()) });
    }
  };


  // Afhaakmeting per stap: anonieme events (geen persoonsgegevens, geen cookies of opslag;
  // de sessie-id leeft enkel in het geheugen van deze pagina). Komen in Client Check,
  // tabel calculator_step_events. Met cookietoestemming gaat ook een custom event naar Meta.
  var STEP_ENDPOINT = "https://ubbthfgfxhttxlkyqdlw.supabase.co/rest/v1/calculator_step_events";
  var STEP_KEY = "sb_publishable_X-si7sf_3g1D5-M95npQJg_bFEtB3AF";
  var sessionId = newEventId();

  function utmParam(key) {
    try {
      var value = new URLSearchParams(window.location.search).get(key);
      if (value) return value.slice(0, 200);
      var stored = JSON.parse(sessionStorage.getItem("renobest-tracking") || "{}");
      return stored[key] ? String(stored[key]).slice(0, 200) : null;
    } catch (error) {
      return null;
    }
  }

  window.renobestTrackStep = function (details) {
    if (!details || !details.step) return;
    var event = details.event || "view";
    var payload = {
      calculator: "renobest",
      session_id: sessionId,
      event: event,
      step: String(details.step).slice(0, 40),
      step_index: typeof details.index === "number" ? details.index : null,
      route: details.route || null,
      device: window.matchMedia && window.matchMedia("(max-width: 760px)").matches ? "mobile" : "desktop",
      utm_source: utmParam("utm_source"),
      utm_campaign: utmParam("utm_campaign"),
      utm_content: utmParam("utm_content"),
      utm_term: utmParam("utm_term")
    };
    try {
      fetch(STEP_ENDPOINT, {
        method: "POST",
        keepalive: true,
        headers: { apikey: STEP_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify(payload)
      }).catch(function () {});
    } catch (error) {
      // meting mag de calculator nooit blokkeren
    }
    if (window.fbq && event === "view") {
      window.fbq("trackSingleCustom", PIXEL_ID, "CalculatorStap", {
        stap: payload.step,
        stap_nummer: payload.step_index,
        route: payload.route || ""
      });
    }
  };

  function closeBanner(banner, value) {
    saveConsent(value);
    banner.remove();
    if (value === "all") loadPixel();
  }

  function showBanner() {
    var banner = document.createElement("div");
    banner.className = "cookie-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Cookies");
    banner.innerHTML =
      '<p>We gebruiken cookies om onze advertenties te meten en te verbeteren. ' +
      '<a href="https://renobest.be/privacy-policy/" target="_blank" rel="noreferrer">Privacy policy</a></p>' +
      '<div class="cookie-actions">' +
      '<button type="button" class="cookie-button muted" data-cookie="necessary">Alleen noodzakelijke</button>' +
      '<button type="button" class="cookie-button" data-cookie="all">Alles accepteren</button>' +
      "</div>";
    banner.addEventListener("click", function (event) {
      var button = event.target.closest("[data-cookie]");
      if (button) closeBanner(banner, button.getAttribute("data-cookie"));
    });
    document.body.appendChild(banner);
  }

  var consent = readConsent();
  if (consent === "all") loadPixel();
  else if (consent !== "necessary") {
    if (document.body) showBanner();
    else document.addEventListener("DOMContentLoaded", showBanner);
  }
})();
