// Cookietoestemming + Meta-pixel (laadt pas na toestemming voor marketingcookies).
(function () {
  var PIXEL_ID = "4314613288605647";
  var KEY = "renobest-cookie-consent";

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

  function loadPixel() {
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

  function newEventId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return String(Date.now()) + "-" + Math.random().toString(16).slice(2);
  }

  // Wordt opgeroepen door app.js na een geslaagde aanvraag.
  // Lead pas na de controle in app.js (geldig gsm-nummer, geen nepnaam/-mail, gekwalificeerd).
  // Advanced matching: e-mail, gsm, naam en postcode gaan mee; de pixel hasht ze zelf (SHA-256).
  window.renobestTrackLead = function (details) {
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
