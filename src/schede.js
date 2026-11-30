// Le schede dei progetti (si aprono con «VAI!»): un PANNELLO SOPRA LA HALL, come le schede di engine.land.
// Scelte dell'utente del 30/11/2026, che vuole coerenza con il resto del sito: la stanza resta visibile dietro,
// velata; il pannello è un po' storto, ha la X per chiuderlo e ha lo STESSO COLORE dello schermo LED di quel
// progetto nella hall (src/progetti.js), con le scritte nel carattere dei titoli del sito e una banda nera con il
// nome ripetuto, come quelle sugli schermi. Dentro: logo, titolo, una frase, l'elemento animato (il quiz
// vero/falso, le liste «in diretta»), i tre punti «cosa fa», i numeri che girano, i pulsanti.
// Il testo lungo del progetto e le schermate dei siti NON ci sono: l'utente li ha tolti.
// Testi in src/schede-dati.js, stile in src/schede.css; come si apre e si chiude è in src/main.js (apriPagina).
// Le versioni di prima (stile Apple, come «Chi siamo», a riquadri…) sono in src/vecchie/.
import { progetti } from "./progetti.js";
import { schede } from "./schede-dati.js";

const stringi = (v, a, b) => Math.min(b, Math.max(a, v));
const fermo = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const pulito = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// ------------------------------------------------------------------ l'elemento animato davanti al sito
// Un pezzo di interfaccia che racconta il progetto.
const DOMANDE = [
  ["Il segnale preannuncia una strada che si restringe da entrambi i lati.", true,
    '<path d="M50 8 94 84H6z" fill="#fff" stroke="#d9141f" stroke-width="9" stroke-linejoin="round"/><path d="M39 74V61q0-7 6-12V37M61 74V61q0-7-6-12V37" stroke="#111" stroke-width="5" fill="none" stroke-linecap="round"/>'],
  ["Il segnale vieta sia la fermata sia la sosta dei veicoli.", false,
    '<circle cx="50" cy="48" r="38" fill="#1c56b8" stroke="#d9141f" stroke-width="9"/><path d="M24 22 76 74" stroke="#d9141f" stroke-width="9"/>'],
  ["Il segnale obbliga a fermarsi e a dare la precedenza.", true,
    '<path d="M32 6h36l26 26v32L68 90H32L6 64V32z" fill="#d9141f" stroke="#fff" stroke-width="4"/><text x="50" y="57" text-anchor="middle" font-size="22" font-weight="800" fill="#fff">STOP</text>'],
];
// meravigliä: canale, tipo di campagna e migliaia di persone raggiunte alla partenza
const CAMPAGNE = [["IG", "Instagram", "Reel sponsorizzato", 18.4], ["FB", "Facebook", "Campagna locale", 12.1], ["TT", "TikTok", "Video", 9.6], ["G", "Google", "Ricerca", 7.3]];

// Le liste «in diretta» (lo stile che piace all'utente, nato per Relatia): quattro righe che a turno avanzano di
// una fase; alla terza il numero in fondo sale e al giro dopo la riga lascia il posto alla voce successiva.
const iniziali = (nome) => nome.split(" ").map((x) => x[0]).join("").slice(0, 2);
const migliaia = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
const LISTE = {
  relatia: {
    classe: "",
    titolo: "Contatti",
    piede: "Clienti fedeli",
    parte: 128,
    sale: 1,
    voci: [["Giulia R.", "Meta"], ["Marco B.", "Sito web"], ["Sara T.", "Form"], ["Luca P.", "Instagram"], ["Elena V.", "Google Ads"], ["Paolo D.", "Excel"]],
    riga: ([nome, da]) => `<b>${nome}</b>da ${da}`,
    etichetta: (v, fase) => ["Nuovo", "In trattativa", "Cliente"][fase],
  },
  // i negozi sotto casa: l'offerta viene salvata e il cliente entra in negozio
  mypushop: {
    classe: "pr-negozi",
    titolo: "Vicino a te",
    piede: "Clienti in negozio oggi",
    parte: 128,
    sale: 1,
    voci: [["Panificio Rosa", 120, "-20% oggi"], ["Fiorista Lia", 250, "Novità"], ["Libreria Blu", 400, "2 × 1"], ["Gelateria Polo", 90, "-15% oggi"], ["Enoteca Mille", 180, "-10% oggi"], ["Ottica Viva", 310, "Saldi"]],
    riga: ([nome, metri]) => `<b>${nome}</b>a ${metri} m`,
    etichetta: (v, fase) => [v[2], "♥ Salvata", "In negozio"][fase],
  },
  // i lavaggi a domicilio della giornata; ogni auto lavata risparmia circa 86 litri (3 milioni di litri su 35 mila auto)
  "mister-lavaggio": {
    classe: "pr-lavaggi",
    titolo: "Lavaggi di oggi",
    piede: "Litri d'acqua risparmiati",
    parte: 1290,
    sale: 86,
    voci: [["Marta G.", "SUV · sotto casa"], ["Davide L.", "Berlina · in ufficio"], ["Silvia C.", "City car · a casa"], ["Andrea M.", "SUV · in azienda"], ["Irene C.", "Utilitaria · a casa"], ["Fabio N.", "Berlina · al lavoro"]],
    riga: ([nome, dove]) => `<b>${nome}</b>${dove}`,
    etichetta: (v, fase) => ["In arrivo", "Lavaggio", "Fatto ✓"][fase],
  },
};
const htmlLista = (c) => `
    <div class="vt-primo pr-lead ${c.classe}">
      <p class="pr-riga"><span><b>${c.titolo}</b></span><em>in diretta</em></p>
      <ul class="ld-lista">${c.voci.slice(0, 4)
        .map((v, k) => `<li data-fase="${k % 3}"><i>${iniziali(v[0])}</i><span>${c.riga(v)}</span><u>${c.etichetta(v, k % 3)}</u></li>`)
        .join("")}</ul>
      <p class="ld-piede">${c.piede} <b class="ld-n">${migliaia(c.parte)}</b></p>
    </div>`;

// ---- piccoli attrezzi per animare gli elementi «in diretta»
// un numero che scorre dal valore vecchio al nuovo invece di cambiare di colpo
function scorri(el, da, a, scrivi, ms = 700) {
  if (fermo()) return void (el.textContent = scrivi(a));
  const inizio = performance.now();
  const passo = (t) => {
    if (!el.isConnected) return;
    const p = Math.min(1, (t - inizio) / ms);
    el.textContent = scrivi(da + (a - da) * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}
// le righe cambiano posto scivolando: si segna dov'erano, si cambia l'ordine, e ognuna parte da dov'era
function scivola(righe, cambia) {
  const prima = new Map(righe.map((r) => [r, r.offsetTop]));
  cambia();
  if (fermo()) return;
  for (const r of righe) {
    const d = prima.get(r) - r.offsetTop;
    if (d) r.animate([{ transform: `translateY(${d}px)` }, { transform: "none" }], { duration: 560, easing: "cubic-bezier(0.3, 1.25, 0.5, 1)" });
  }
}
// un saltello, per segnalare che qualcosa è appena cambiato
const salta = (el, quanto = 1.16) => !fermo() && el.animate([{ transform: `scale(${quanto})` }, { transform: "none" }], { duration: 480, easing: "cubic-bezier(0.3, 1.6, 0.5, 1)" });

// Le liste «in diretta»: ogni 1,7 secondi tocca alla riga che aspetta da più tempo. Avanza di una fase (l'etichetta
// salta e cambia colore); alla terza il numero in fondo sale scorrendo; al giro dopo la riga esce di lato e ne
// entra una nuova dall'alto, mentre le altre scivolano giù.
function listaViva(el, c) {
  const lista = el.querySelector(".ld-lista");
  const conta = el.querySelector(".ld-n");
  const coda = [...lista.children].map((riga, k) => ({ riga, voce: k, fase: k % 3 }));
  let totale = c.parte;
  let prossima = coda.length;
  let ultimo = -1;
  ciclo(el, 1700, (p) => {
    const giro = Math.floor(performance.now() / 1700);
    if (giro === ultimo || p > 0.5) return;
    ultimo = giro;
    const x = coda.shift();
    coda.push(x);
    const { riga } = x;
    const scrivi = () => {
      riga.dataset.fase = String(x.fase);
      riga.querySelector("u").textContent = c.etichetta(c.voci[x.voce], x.fase);
    };
    if (x.fase < 2) {
      x.fase++;
      scrivi();
      salta(riga.querySelector("u"));
      riga.classList.remove("mosso");
      void riga.offsetWidth;
      riga.classList.add("mosso");
      if (x.fase === 2) {
        scorri(conta, totale, (totale += c.sale), (v) => migliaia(Math.round(v)));
        salta(conta, 1.22);
      }
      return;
    }
    // la riga ha finito: esce, e al suo posto (in cima) ne arriva una nuova
    const nuova = () => {
      x.voce = prossima++ % c.voci.length;
      x.fase = 0;
      riga.querySelector("i").textContent = iniziali(c.voci[x.voce][0]);
      riga.querySelector("span").innerHTML = c.riga(c.voci[x.voce]);
      scrivi();
      scivola([...lista.children].filter((r) => r !== riga), () => lista.prepend(riga));
      if (!fermo()) riga.animate([{ opacity: 0, transform: "translateY(-70%) scale(0.94)" }, { opacity: 1, transform: "none" }], { duration: 520, easing: "cubic-bezier(0.3, 1.3, 0.5, 1)" });
    };
    if (fermo()) return nuova();
    riga.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(26%)" }], { duration: 320, easing: "ease-in", fill: "forwards" }).finished.then((anim) => {
      anim.cancel();
      if (riga.isConnected) nuova();
    });
  });
}

const PRIMO_PIANO = {
  // una domanda del quiz, con il segnale e la risposta giusta che si accende
  "quiz-patente": () => `
    <div class="vt-primo pr-quiz">
      <p class="pr-riga"><span>Domanda <b class="q-n">12</b>/30</span><em class="q-tempo">08:14</em></p>
      <svg class="q-segnale" viewBox="0 0 100 96"></svg>
      <p class="q-testo"></p>
      <p class="q-risposte"><span class="q-v">Vero</span><span class="q-f">Falso</span><b class="q-esito">Risposta esatta</b></p>
      <p class="q-punti">${"<i></i>".repeat(10)}</p>
    </div>`,
  "mister-lavaggio": () => htmlLista(LISTE["mister-lavaggio"]),
  mypushop: () => htmlLista(LISTE.mypushop),
  relatia: () => htmlLista(LISTE.relatia),
  // le campagne sui social, con le persone raggiunte che salgono
  meraviglia: () => `
    <div class="vt-primo pr-lead pr-campagne">
      <p class="pr-riga"><span><b>Campagne</b></span><em>in diretta</em></p>
      <ul class="ld-lista">${CAMPAGNE.map(([sigla, canale, tipo]) => `<li><i>${sigla}</i><span><b>${canale}</b>${tipo}</span><u></u><s><b></b></s></li>`).join("")}</ul>
      <p class="ld-piede">Persone raggiunte <b class="ld-n"></b></p>
    </div>`,
};

// ------------------------------------------------------------------ la scheda
// Un numero che gira come un contatore: ogni cifra è una colonna con 0-9 ripetuto quattro volte, che all'apertura
// scorre e si ferma sulla cifra giusta (lo stile è in schede.css, «i numeri che girano»).
const COLONNA = "0123456789".repeat(4).split("").map((c) => `<span>${c}</span>`).join("");
function numero(st) {
  const testo = String(st.plain ?? st.n);
  let k = 0;
  const cifre = [...testo]
    .map((c) => (/\d/.test(c) ? `<span class="rl" style="--d:${c};--k:${k++}"><span class="rl-n">${COLONNA}</span></span>` : `<span>${pulito(c)}</span>`))
    .join("");
  return `<b class="giri" role="img" aria-label="${pulito(testo)}">${cifre}</b><i>${pulito(st.unit)}</i>`;
}

export function htmlScheda(id) {
  const p = progetti[id];
  const s = schede[id];
  if (!p || !s) return null;
  const chiaro = p.inchiostro.toLowerCase() === "#ffffff"; // scritte bianche (quasi tutti) o scure (Quiz Patente, sull'arancione)
  // la parte in evidenza del titolo: nera sui colori vivaci, bianca se le scritte sono scure; sui colori molto
  // scuri (il viola di Relatia) il nero non si leggerebbe, e allora è una tinta chiara dello stesso colore
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(p.colore.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const scuro = 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.12;
  const evidenza = !chiaro ? "#ffffff" : scuro ? `color-mix(in srgb, ${p.colore} 38%, #fff)` : "#14110f";
  const claim = s.claim
    .map((c) => (c === "br" ? "<br />" : c === "heart" ? '<span class="pn-cuore">♥</span>' : c.em ? `<em>${pulito(c.em)}</em>` : pulito(c)))
    .join("");
  const logo = s.logo.scritta
    ? `<div class="pn-logo con-scritta"><img src="${s.logo.src}" alt="" /><span>${pulito(s.logo.scritta.join(" "))}</span></div>`
    : `<div class="pn-logo"><img src="${s.logo.src}" alt="${pulito(p.nome)}" /></div>`;
  const banda = `${pulito(p.nome.toUpperCase())} <i>✺</i> `.repeat(14);
  return {
    titolo: p.nome,
    colore: p.colore,
    inchiostro: p.inchiostro,
    html: `
      <article class="pn sk" data-id="${id}" style="--a:${chiaro ? p.colore : p.inchiostro};--a2:${s.secondo};--evidenza:${evidenza}">
        <a class="pn-chiudi" href="/" aria-label="Chiudi e torna nella hall"><span aria-hidden="true">×</span></a>
        <div class="pn-corpo">
        <div class="pn-banda" aria-hidden="true"><span>${banda}</span></div>
        <div class="pn-sinistra">
          ${logo}
          <div class="pn-davanti" aria-hidden="true">${PRIMO_PIANO[id]?.() ?? ""}</div>
        </div>
        <div class="pn-destra">
          <p class="pn-categoria">${pulito(p.categoria)}</p>
          <h1 class="pn-titolo">${claim}</h1>
          <p class="pn-frase">${pulito(s.intro)}</p>
          <ul class="pn-punti">${s.punti.map(([t, d], i) => `<li><i>0${i + 1}</i><p><b>${pulito(t)}</b><span>${pulito(d)}</span></p></li>`).join("")}</ul>
          ${
            s.stats
              ? `<ul class="pn-numeri">${s.stats.map((st) => `<li><p>${numero(st)}</p><span>${pulito(st.label)}</span></li>`).join("")}</ul>`
              : ""
          }
          <p class="pn-azioni">${s.bottoni
            .map((b, i) => `<a class="pn-bottone${i ? " vuoto" : ""}" href="${pulito(b.url)}" target="_blank" rel="noopener noreferrer">${pulito(b.testo)} <span aria-hidden="true">↗</span></a>`)
            .join("")}</p>
        </div>
        </div>
      </article>`,
  };
}

// ------------------------------------------------------------------ animazioni
// Chiama frame(p) a ogni fotogramma finché l'elemento è nella pagina; p va da 0 a 1 e ricomincia ogni "durata" ms.
function ciclo(el, durata, frame) {
  const inizio = performance.now();
  const passo = (t) => {
    if (!el.isConnected) return;
    frame(fermo() ? 0.7 : ((t - inizio) % durata) / durata);
    requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

const VIVI = {
  "quiz-patente"(el) {
    const segnale = el.querySelector(".q-segnale");
    const testo = el.querySelector(".q-testo");
    const numero = el.querySelector(".q-n");
    const tempo = el.querySelector(".q-tempo");
    const punti = [...el.querySelectorAll(".q-punti i")];
    let ora = -1;
    ciclo(el, 12000, (p) => {
      const i = Math.min(2, Math.floor(p * 3));
      const dentro = (p * 3) % 1;
      if (i !== ora) {
        ora = i;
        segnale.innerHTML = DOMANDE[i][2];
        testo.textContent = DOMANDE[i][0];
        numero.textContent = String(12 + i);
        el.classList.remove("risposta-vero", "risposta-falso");
      }
      el.classList.toggle("cambia", dentro < 0.08 || dentro > 0.95);
      const risposto = dentro > 0.55;
      el.classList.toggle("risposta-vero", risposto && DOMANDE[i][1]);
      el.classList.toggle("risposta-falso", risposto && !DOMANDE[i][1]);
      punti.forEach((pt, k) => pt.classList.toggle("ok", k < 5 + i + (risposto ? 1 : 0)));
      const secondi = 494 - Math.floor(p * 36);
      tempo.textContent = `0${Math.floor(secondi / 60)}:${String(secondi % 60).padStart(2, "0")}`;
    });
  },
  "mister-lavaggio": (el) => listaViva(el, LISTE["mister-lavaggio"]),
  mypushop: (el) => listaViva(el, LISTE.mypushop),
  relatia: (el) => listaViva(el, LISTE.relatia),
  // Le campagne di meravigliä: una classifica in diretta. A turno una campagna cresce (il numero scorre, la barra
  // si allunga con un riflesso), il totale sale, e se supera quella sopra le righe si scambiano di posto scivolando.
  meraviglia(el) {
    const lista = el.querySelector(".ld-lista");
    const conta = el.querySelector(".ld-n");
    const righe = [...lista.children].map((riga, k) => ({ riga, mille: CAMPAGNE[k][3] }));
    const scritta = (v) => `+${v.toFixed(1).replace(".0", "").replace(".", ",")}k`;
    const somma = () => righe.reduce((a, r) => a + r.mille, 0) * 1000;
    const barra = (r) => (r.riga.querySelector("s b").style.transform = `scaleX(${(r.mille / (r.mille + 9)).toFixed(3)})`);
    righe.forEach((r) => {
      r.riga.querySelector("u").textContent = scritta(r.mille);
      barra(r);
    });
    conta.textContent = Math.round(somma()).toLocaleString("it-IT");
    let ultimo = -1;
    ciclo(el, 1600, (p) => {
      const giro = Math.floor(performance.now() / 1600);
      if (giro === ultimo || p > 0.5) return;
      ultimo = giro;
      // cresce più spesso chi sta in basso, così la classifica si muove
      const r = righe[Math.random() < 0.6 ? 1 + Math.floor(Math.random() * (righe.length - 1)) : 0];
      const primaSomma = somma();
      const prima = r.mille;
      r.mille += 0.8 + Math.random() * 2.6;
      scorri(r.riga.querySelector("u"), prima, r.mille, scritta);
      salta(r.riga.querySelector("u"));
      barra(r);
      r.riga.classList.remove("mosso");
      void r.riga.offsetWidth;
      r.riga.classList.add("mosso");
      scorri(conta, primaSomma, somma(), (v) => Math.round(v).toLocaleString("it-IT"));
      const ordine = [...righe].sort((a, b) => b.mille - a.mille);
      if (ordine.some((x, i) => lista.children[i] !== x.riga)) {
        righe.splice(0, righe.length, ...ordine);
        scivola(ordine.map((x) => x.riga), () => ordine.forEach((x) => lista.append(x.riga)));
      }
    });
  },
};

// Da chiamare dopo aver messo la scheda nella pagina: fa partire i numeri e la scena.
// Da chiamare dopo aver messo la scheda nella pagina.
export function avviaScheda(radice) {
  if (!schede[radice.dataset.id]) return;
  const primo = radice.querySelector(".vt-primo");
  if (primo) VIVI[radice.dataset.id]?.(primo);
  // i numeri partono a girare appena il pannello è comparso, e rigirano quando ci si passa sopra con il mouse
  setTimeout(() => radice.classList.add("partiti"), 450);
  if (fermo()) return;
  radice.querySelectorAll(".pn-numeri li").forEach((zona) =>
    zona.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      const colonne = [...zona.querySelectorAll(".rl-n")];
      colonne.forEach((c) => {
        c.style.transition = "none";
        c.style.transform = "translateY(0)";
      });
      void zona.offsetWidth;
      colonne.forEach((c) => {
        c.style.transition = "";
        c.style.transform = "";
      });
    }),
  );
}

// Il progetto che viene dopo (lo usa la barra in basso mentre una scheda è aperta).
export function prossimoProgetto(id) {
  const ids = Object.keys(progetti);
  return ids[(ids.indexOf(id) + 1) % ids.length];
}
