// Le schede dei progetti (si aprono con «VAI!»), in «stile Apple» (idea dell'utente del 30/11/2026): una pagina
// che scorre, sobria, con poche parole grandissime al centro, tanto vuoto, un solo colore d'accento (quello del
// progetto, usato come sfumatura nelle parole in evidenza) e le cose che compaiono mentre si scende.
//   1. apertura nera: nome del progetto, titolo enorme al centro, una frase, due pulsanti
//   2. «il prodotto»: l'elemento animato (il quiz vero/falso, le liste «in diretta») grande, con un alone di colore
//   3. fascia grigio chiaro con riquadri bianchi dagli angoli tondi: il testo completo, il logo, i tre punti
//   4. fascia nera con i numeri giganti, che girano come un contatore quando ci si arriva
//   5. chiusura: invito, pulsanti e il progetto successivo
// Niente schermate dei siti (l'utente le ha fatte togliere), niente che si muove da solo tranne l'elemento animato.
// Testi e colori sono in src/schede-dati.js, lo stile in src/schede.css. Le versioni di prima (come «Chi siamo»,
// a riquadri, vetrina 3D…) sono in src/vecchie/.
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
function listaViva(el, c) {
  const righe = [...el.querySelectorAll(".ld-lista li")];
  const conta = el.querySelector(".ld-n");
  const voce = righe.map((_, k) => k);
  const fase = righe.map((_, k) => k % 3);
  let totale = c.parte;
  let prossima = righe.length;
  let ultimo = -1;
  ciclo(el, 1700, (p) => {
    const giro = Math.floor(performance.now() / 1700);
    if (giro === ultimo || p > 0.5) return;
    ultimo = giro;
    const k = giro % righe.length;
    if (fase[k] === 2) {
      voce[k] = prossima++ % c.voci.length;
      righe[k].querySelector("i").textContent = iniziali(c.voci[voce[k]][0]);
      righe[k].querySelector("span").innerHTML = c.riga(c.voci[voce[k]]);
      fase[k] = 0;
    } else if (++fase[k] === 2) conta.textContent = migliaia((totale += c.sale));
    righe[k].dataset.fase = String(fase[k]);
    righe[k].querySelector("u").textContent = c.etichetta(c.voci[voce[k]], fase[k]);
    righe[k].classList.remove("mosso");
    void righe[k].offsetWidth;
    righe[k].classList.add("mosso");
  });
}

const PRIMO_PIANO = {
  // una domanda del quiz, con il segnale e la risposta giusta che si accende
  "quiz-patente": () => `
    <div class="vt-primo pr-quiz">
      <p class="pr-riga"><span>Domanda <b class="q-n">12</b>/30</span><em class="q-tempo">08:14</em></p>
      <svg class="q-segnale" viewBox="0 0 100 96"></svg>
      <p class="q-testo"></p>
      <p class="q-risposte"><span class="q-v">Vero</span><span class="q-f">Falso</span></p>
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
  const dopo = prossimoProgetto(id);
  const claim = s.claim
    .map((c) => (c === "br" ? "<br />" : c === "heart" ? '<span class="ap-cuore">♥</span>' : c.em ? `<em>${pulito(c.em)}</em>` : pulito(c)))
    .join("");
  const logo = s.logo.scritta
    ? `<div class="ap-logo con-scritta"><img src="${s.logo.src}" alt="" /><span>${pulito(s.logo.scritta.join(" "))}</span></div>`
    : `<div class="ap-logo"><img src="${s.logo.src}" alt="${pulito(p.nome)}" /></div>`;
  const pulsanti = s.bottoni
    .map((b, i) => `<a class="ap-bottone${i ? " vuoto" : ""}" href="${pulito(b.url)}" target="_blank" rel="noopener noreferrer">${pulito(b.testo)}<span aria-hidden="true"> ↗</span></a>`)
    .join("");
  const numeri = s.stats
    ? `<ul class="ap-numeri">${s.stats.map((st, i) => `<li class="ap-entra" style="--k:${i}"><p>${numero(st)}</p><span>${pulito(st.label)}</span></li>`).join("")}</ul>`
    : // chi non ha numeri (Relatia) mette qui i suoi punti di forza, come frasi grandi
      `<ul class="ap-forza">${s.forza.map((f, i) => `<li class="ap-entra" style="--k:${i}">${pulito(f)}</li>`).join("")}</ul>`;
  return {
    titolo: p.nome,
    colore: "#000000",
    inchiostro: "#ffffff",
    html: `
      <article class="ap sk" data-id="${id}" style="--a:${s.accento};--a2:${s.secondo}">
        <header class="ap-apre">
          <p class="ap-nome">${pulito(p.nome)}</p>
          <h1 class="ap-titolo">${claim}</h1>
          <p class="ap-frase">${pulito(s.intro)}</p>
          <p class="ap-azioni">${pulsanti}</p>
        </header>

        <section class="ap-prodotto">
          <div class="ap-davanti ap-entra" aria-hidden="true">${PRIMO_PIANO[id]?.() ?? ""}</div>
          <p class="ap-didascalia ap-entra">${pulito(s.tag)}</p>
        </section>

        <section class="ap-chiaro">
          <h2 class="ap-sezione ap-entra">Cosa fa, <em>in breve.</em></h2>
          <div class="ap-griglia">
            <div class="ap-t ap-progetto ap-entra">
              <p class="ap-etichetta">Il progetto</p>
              <h3>${pulito(p.frase)}</h3>
              <p>${pulito(s.desc)}</p>
            </div>
            <div class="ap-t ap-marchio ap-entra" style="--k:1">${logo}</div>
            ${s.punti.map(([t, d], i) => `<div class="ap-t ap-punto ap-entra" style="--k:${i}"><p class="ap-etichetta">0${i + 1}</p><h3>${pulito(t)}</h3><p>${pulito(d)}</p></div>`).join("")}
          </div>
        </section>

        <section class="ap-scuro">
          <h2 class="ap-sezione ap-entra">${s.stats ? "I numeri <em>parlano.</em>" : "In quattro <em>parole.</em>"}</h2>
          ${numeri}
        </section>

        <footer class="ap-chiude">
          <h2 class="ap-sezione grande ap-entra">${s.foto?.app ? "Provala <em>sul tuo telefono.</em>" : "Guardalo <em>dal vivo.</em>"}</h2>
          <p class="ap-azioni ap-entra">${pulsanti}</p>
          <a class="ap-prossimo ap-entra" href="/progetti/${dopo}/"><span>Prossimo progetto</span><b>${pulito(progetti[dopo].nome)}</b><i aria-hidden="true">→</i></a>
          <p class="ap-legale"><span>Un progetto Reddoak</span><a href="/chi-siamo/">Chi siamo</a></p>
        </footer>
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
  meraviglia(el) {
    const righe = [...el.querySelectorAll(".ld-lista li")];
    const conta = el.querySelector(".ld-n");
    const mille = CAMPAGNE.map((c) => c[3]);
    let ultimo = -1;
    const disegna = () => {
      righe.forEach((r, k) => {
        r.querySelector("u").textContent = `+${mille[k].toFixed(1).replace(".0", "").replace(".", ",")}k`;
        r.querySelector("s b").style.transform = `scaleX(${(mille[k] / (mille[k] + 9)).toFixed(3)})`;
      });
      conta.textContent = Math.round(mille.reduce((a, b) => a + b, 0) * 1000).toLocaleString("it-IT");
    };
    disegna();
    ciclo(el, 1500, (p) => {
      const giro = Math.floor(performance.now() / 1500);
      if (giro === ultimo || p > 0.5) return;
      ultimo = giro;
      const k = giro % righe.length;
      mille[k] += 0.3 + ((giro * 7) % 5) / 10;
      righe[k].classList.remove("mosso");
      void righe[k].offsetWidth;
      righe[k].classList.add("mosso");
      disegna();
    });
  },
};

// Da chiamare dopo aver messo la scheda nella pagina: fa partire i numeri e la scena.
// Da chiamare dopo aver messo la scheda nella pagina.
export function avviaScheda(radice) {
  if (!schede[radice.dataset.id]) return;
  const primo = radice.querySelector(".vt-primo");
  if (primo) VIVI[radice.dataset.id]?.(primo);
  // ogni pezzo compare (una volta sola) quando ci si arriva scorrendo; i numeri partono a girare in quel momento
  const guardia = new IntersectionObserver(
    (voci) => {
      for (const v of voci) {
        if (!v.isIntersecting) continue;
        v.target.classList.add("visto");
        v.target.closest(".ap-numeri")?.classList.add("partiti");
        guardia.unobserve(v.target);
      }
    },
    { root: radice.parentElement, rootMargin: "0px 0px -6% 0px", threshold: 0.1 },
  );
  radice.querySelectorAll(".ap-entra").forEach((el) => guardia.observe(el));
  if (fermo()) return;
  // i numeri rigirano quando ci si passa sopra con il mouse
  radice.querySelectorAll(".ap-numeri li").forEach((zona) =>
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
