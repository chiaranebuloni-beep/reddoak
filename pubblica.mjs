// Pubblica il sito su Vercel (https://reddoak3.vercel.app) così com'è su questo Mac.  Uso: npm run pubblica
// Usa lo strumento di Vercel già presente sul Mac (le copie che npx tiene in ~/.npm/_npx), scegliendo la più
// recente; se non ce n'è nessuna lo fa scaricare a npx. Lanciare direttamente `npx vercel` non basta: quando esce
// una versione nuova npx si ferma a chiedere se scaricarla.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const base = path.join(os.homedir(), ".npm", "_npx");
const copie = (fs.existsSync(base) ? fs.readdirSync(base) : [])
  .map((d) => path.join(base, d, "node_modules"))
  .filter((d) => fs.existsSync(path.join(d, ".bin", "vercel")) && fs.existsSync(path.join(d, "vercel", "package.json")))
  .map((d) => ({ comando: path.join(d, ".bin", "vercel"), versione: JSON.parse(fs.readFileSync(path.join(d, "vercel", "package.json"), "utf8")).version }))
  .sort((a, b) => b.versione.localeCompare(a.versione, undefined, { numeric: true }));

const argomenti = ["deploy", "--prod", "--yes"];
if (copie.length) {
  console.log(`Pubblico con Vercel ${copie[0].versione}…`);
  execFileSync(copie[0].comando, argomenti, { stdio: "inherit" });
} else {
  const r = spawnSync("npx", ["--yes", "vercel", ...argomenti], { stdio: "inherit" });
  process.exit(r.status ?? 1);
}
