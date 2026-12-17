// Gedeelde controle voor calculator-LP's (Red Pepper, vraag Wannes 17/12/2026, Wrike 4628064232).
// Doel: een aanvraag met nepgegevens gaat niet weg en geeft geen Lead-event aan Meta,
// zodat Meta niet leert om rommel binnen te halen. Zelfde regels als de Kinetico-LP.
(function () {
  "use strict";

  function norm(t) {
    return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }

  var NEP_NAMEN = ["asdf", "qwerty", "azerty", "xxx", "aaa", "abc", "nvt", "geen", "none", "naam", "voornaam",
    "achternaam", "anoniem", "nee", "no", "x", "xx"];
  var NEP_MAIL_LOKAAL = ["geen", "test", "a", "aa", "abc", "x", "xx", "xxx", "nvt", "none", "no", "nee", "asdf",
    "qwerty", "noreply", "no-reply"];
  var NEP_MAIL_DOMEIN = ["geen.nl", "geen.be", "geen.com", "test.com", "test.be", "test.nl", "example.com",
    "example.be", "nvt.be", "nvt.nl", "none.com", "asdf.com", "mail.mail", "mail.com.com"];

  // Echte naam: enkel letters, spatie, koppelteken of apostrof, minstens 2 letters, geen opvulwoord.
  // "THIBO TEST" blijft geldig (achternaam "TEST" mag, enkel de lege woorden hierboven niet).
  function geldigeNaam(t) {
    var raw = String(t || "").trim(), n = norm(raw);
    if (!/^[a-zA-Z\u00C0-\u017F' .-]+$/.test(raw)) return false;
    if (n.replace(/[^a-z]/g, "").length < 2) return false;
    if (/^(.)\1+$/.test(n.replace(/ /g, ""))) return false; // "aaa", "rr"
    return NEP_NAMEN.indexOf(n) < 0;
  }

  // Voor- en achternaam samen: niet dezelfde (RJ RJ, A B wordt al door de lengte geweigerd).
  function geldigeVolledigeNaam(voornaam, achternaam) {
    return geldigeNaam(voornaam) && geldigeNaam(achternaam) && norm(voornaam) !== norm(achternaam);
  }

  function geldigeMail(t) {
    var m = /^([^\s@]+)@([^\s@]+\.[a-z]{2,})$/i.exec(String(t || "").trim());
    if (!m) return false;
    var lokaal = m[1].toLowerCase(), domein = m[2].toLowerCase();
    if (NEP_MAIL_LOKAAL.indexOf(lokaal) >= 0 || /^[0-9]+$/.test(lokaal)) return false;
    if (NEP_MAIL_DOMEIN.indexOf(domein) >= 0 || domein.split(".")[0].length < 2) return false;
    return true;
  }

  // Advanced matching voor de pixel: de pixel hasht deze waarden zelf (SHA-256) voor ze vertrekken.
  // ph = enkel cijfers met landcode (32...), em in kleine letters, namen zonder accenten.
  function matchData(d) {
    var out = { country: "be" };
    if (d.email) out.em = String(d.email).trim().toLowerCase();
    if (d.phone) {
      var digits = String(d.phone).replace(/\D/g, "");
      if (digits.indexOf("00") === 0) digits = digits.slice(2);
      else if (digits.charAt(0) === "0") digits = "32" + digits.slice(1);
      out.ph = digits;
    }
    if (d.firstName) out.fn = norm(d.firstName).replace(/ /g, "");
    if (d.lastName) out.ln = norm(d.lastName).replace(/ /g, "");
    if (d.postcode) out.zp = String(d.postcode).trim();
    if (d.city) out.ct = norm(d.city).replace(/ /g, "");
    return out;
  }

  function nieuwAanvraagId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return String(Date.now()) + "-" + Math.random().toString(16).slice(2);
  }

  window.LeadValidatie = {
    norm: norm,
    geldigeNaam: geldigeNaam,
    geldigeVolledigeNaam: geldigeVolledigeNaam,
    geldigeMail: geldigeMail,
    matchData: matchData,
    nieuwAanvraagId: nieuwAanvraagId
  };
})();
