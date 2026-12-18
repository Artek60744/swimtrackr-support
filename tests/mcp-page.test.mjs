/**
 * Test de la page « Connecter SwimTrackr à Claude ou ChatGPT » (`mcp.html`) et des liens qui y mènent.
 *
 * Test statique, sans dépendance ni réseau : il lit les fichiers livrés et affirme :
 *   - la page existe, avec l'en-tête commun (title, description, canonical, og:*, favicon, Inter,
 *     style.css, app.js) et le même pied de page que `faq.html` ;
 *   - elle porte l'URL exacte du serveur MCP, en texte à copier (jamais en lien ni en script) ;
 *   - elle nomme Claude et ChatGPT, chacun avec ses étapes numérotées ;
 *   - elle dit que le service est réservé aux clubs abonnés (refus pour l'offre Découverte) ;
 *   - elle liste chaque outil du serveur, et aucun outil de suppression ;
 *   - elle ne promet aucune donnée de santé : rien de santé dans « Ce qu'il peut faire », et l'ACWR, le Hooper et les statuts ne sortent pas du tout, même en moyenne de groupe ;
 *   - `mcp.html` est lié depuis `index.html`, depuis la FAQ, et dans le pied de page de chaque page ;
 *   - aucune URL absolue hors liste blanche, aucun script autre que `assets/app.js`, aucun script tiers
 *     ajouté aux pages publiques ; liens locaux existants ; titres hiérarchisés, `alt` partout.
 *
 *   node tests/mcp-page.test.mjs        (depuis la racine du dépôt du site)
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

let assertions = 0;
let echecs = 0;
function verifier(intitule, condition, detail = '') {
  if (!condition) {
    echecs += 1;
    console.error(`✗ ${intitule}${detail ? ` — ${detail}` : ''}`);
    process.exitCode = 1;
    return;
  }
  assertions += 1;
  console.log(`✓ ${intitule}`);
}
function bilan() {
  console.log(`\n${assertions} assertions, ${echecs} échec${echecs > 1 ? 's' : ''}`);
}

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = 'mcp.html';
const CHEMIN_PAGE = join(RACINE, PAGE);
const URL_MCP = 'https://nhcnczzqjohpqowaqsaw.supabase.co/functions/v1/mcp';
const BASE = 'https://artek60744.github.io/swimtrackr-support/';
const ORIGINES_AUTORISEES = new Set([
  'artek60744.github.io', // canonical, og:url, og:image
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'nhcnczzqjohpqowaqsaw.supabase.co', // l'adresse du serveur, en texte seulement
]);
const OUTILS = [
  'lister_groupes',
  'lister_seances',
  'detail_seance',
  'lister_nageurs',
  'charges_nageur',
  'resume_groupe',
  'etat_groupe',
  'creer_seance',
  'modifier_seance',
  'creer_groupe',
  'creer_nageur',
];

verifier(`la page est livrée à ${PAGE}`, existsSync(CHEMIN_PAGE));
if (!existsSync(CHEMIN_PAGE)) {
  bilan();
  process.exit(1);
}

const lire = (f) => readFileSync(join(RACINE, f), 'utf8');
const html = lire(PAGE);
const decoder = (s) =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
/** Texte visible, espaces insécables normalisés. */
const texte = (s) =>
  decoder(s.replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' '))
    .replace(/[  ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const tete = html.slice(0, html.indexOf('</head>'));
const corps = html.slice(html.indexOf('<body'));
const corpsTexte = texte(corps);

/** Le fragment entre `id="debut"` et `id="fin"` (ou la fin du `<div class="prose">`). */
function section(source, debut, fin) {
  const i = source.indexOf(`id="${debut}"`);
  if (i < 0) return '';
  const j = fin ? source.indexOf(`id="${fin}"`, i) : source.indexOf('</main>', i);
  return source.slice(i, j < 0 ? undefined : j);
}

// --- En-tête et pied de page communs ----------------------------------------------------------------

verifier('<html lang="fr">', /<html lang="fr">/.test(html));
verifier('title nomme Claude et ChatGPT', /<title>[^<]*Claude[^<]*ChatGPT[^<]*— SwimTrackr<\/title>/.test(tete));
verifier('meta description présente', /<meta name="description" content="[^"]{50,}">/.test(tete));
verifier('canonical exact', tete.includes(`<link rel="canonical" href="${BASE}mcp.html">`));
verifier('og:url exact', tete.includes(`<meta property="og:url" content="${BASE}mcp.html">`));
for (const prop of ['og:type', 'og:locale', 'og:site_name', 'og:title', 'og:description', 'og:image', 'og:image:alt']) {
  verifier(`${prop} présent`, new RegExp(`<meta property="${prop}" content="[^"]+">`).test(tete));
}
verifier('favicon', tete.includes('<link rel="icon" type="image/png" href="favicon.png">'));
verifier('police Inter', tete.includes('https://fonts.googleapis.com/css2?family=Inter:'));
verifier('feuille assets/style.css', tete.includes('<link rel="stylesheet" href="assets/style.css">'));

const piedDe = (s) => (s.match(/<footer class="site-footer">[\s\S]*?<\/footer>/) || [''])[0];
const faq = lire('faq.html');
verifier(
  'même pied de page que faq.html',
  piedDe(html).replace(' aria-current="page"', '') === piedDe(faq),
  'le pied de page de mcp.html diffère de celui de faq.html',
);
const enteteDe = (s) => (s.match(/<header class="site-header">[\s\S]*?<\/header>/) || [''])[0];
verifier('même en-tête de site que faq.html', enteteDe(html) === enteteDe(faq));

// --- Scripts et URL absolues ------------------------------------------------------------------------

const scripts = [...html.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]);
verifier(
  'un seul script : assets/app.js',
  scripts.length === 1 && scripts[0] === '<script src="assets/app.js" defer>',
  scripts.join(' '),
);
verifier('aucun script en ligne ni gestionnaire on*=', !/<script(?![^>]*\bsrc=)/.test(html) && !/\son[a-z]+\s*=/i.test(html));
verifier('aucune iframe, aucun objet embarqué', !/<(iframe|object|embed)\b/i.test(html));

const absolues = [...html.matchAll(/https?:\/\/[^\s"'<>)]+/g)].map((m) => m[0]);
for (const url of new Set(absolues)) {
  const hote = new URL(decoder(url)).hostname;
  verifier(`URL absolue autorisée : ${url}`, ORIGINES_AUTORISEES.has(hote), `origine ${hote} hors liste blanche`);
}
const attributs = [...html.matchAll(/\b(?:href|src|action)\s*=\s*"([^"]*)"/g)].map((m) => m[1]);
verifier(
  "l'adresse du serveur MCP n'est ni un lien ni une ressource chargée",
  !attributs.some((a) => a.includes('supabase.co')),
);
const mailtos = attributs.filter((a) => a.startsWith('mailto:'));
verifier(
  'les mailto vont tous au support',
  mailtos.length > 0 && mailtos.every((a) => a.startsWith('mailto:bart.lecon60@gmail.com')),
  mailtos.join(' '),
);

// Pages publiques : aucun script tiers (seule la page de consentement OAuth charge supabase-js).
const pagesRacine = readdirSync(RACINE).filter((f) => f.endsWith('.html'));
for (const p of pagesRacine) {
  const srcs = [...lire(p).matchAll(/<script\b[^>]*\bsrc\s*=\s*"([^"]+)"/g)].map((m) => m[1]);
  verifier(`${p} : aucun script tiers`, srcs.every((s) => !/^(?:[a-z]+:)?\/\//i.test(s)), srcs.join(' '));
}

// --- Liens locaux, ancres, accessibilité ------------------------------------------------------------

const locales = attributs.filter((r) => !/^(?:[a-z]+:|\/\/)/i.test(r));
for (const ref of new Set(locales)) {
  const [chemin, ancre] = ref.split('#');
  const cible = chemin ? resolve(RACINE, chemin) : CHEMIN_PAGE;
  verifier(`lien local existant : ${ref}`, existsSync(cible));
  if (ancre && existsSync(cible) && cible.endsWith('.html')) {
    verifier(`ancre existante : ${ref}`, readFileSync(cible, 'utf8').includes(`id="${ancre}"`));
  }
}
verifier('aucun lien vers la page de consentement OAuth', !/oauth\/consent/i.test(html));

const images = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
verifier('chaque image a un attribut alt', images.every((i) => /\balt="[^"]*"/.test(i)));
const niveaux = [...corps.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
verifier('un seul h1', niveaux.filter((n) => n === 1).length === 1);
verifier(
  'titres hiérarchisés (aucun niveau sauté)',
  niveaux.every((n, i) => i === 0 || n <= niveaux[i - 1] + 1),
  niveaux.join(','),
);
verifier('lien d’évitement vers #contenu', corps.includes('<a class="skip" href="#contenu">') && corps.includes('id="contenu"'));

// --- Contenu : adresse, assistants, public visé -----------------------------------------------------

verifier(`l'URL exacte du serveur MCP figure dans la page (${URL_MCP})`, corps.includes(`<code>${URL_MCP}</code>`));
verifier('nomme Claude', /\bClaude\b/.test(corpsTexte));
verifier('nomme ChatGPT', /\bChatGPT\b/.test(corpsTexte));
for (const id of ['principe', 'pour-qui', 'claude', 'chatgpt', 'outils', 'limites', 'retirer', 'depannage']) {
  verifier(`rubrique #${id}`, html.includes(`id="${id}"`) && html.includes(`href="#${id}"`));
}
const etapesClaude = section(html, 'claude', 'chatgpt');
const etapesGpt = section(html, 'chatgpt', 'outils');
verifier('Claude : étapes numérotées', /<ol class="steps">/.test(etapesClaude) && (etapesClaude.match(/<li>/g) || []).length >= 4);
verifier('ChatGPT : étapes numérotées', /<ol class="steps">/.test(etapesGpt) && (etapesGpt.match(/<li>/g) || []).length >= 3);
verifier('Claude : « Ajouter un connecteur personnalisé »', texte(etapesClaude).includes('Ajouter un connecteur personnalisé'));
verifier('ChatGPT : « Mode développeur » et « Créer un connecteur »', /Mode développeur/.test(texte(etapesGpt)) && /Créer un connecteur/.test(texte(etapesGpt)));
verifier('les deux parcours passent par « Autoriser »', /Autoriser/.test(texte(etapesClaude)) && /Autoriser/.test(texte(etapesGpt)));

const pourQui = texte(section(html, 'pour-qui', 'claude'));
verifier('réservé aux clubs abonnés', /réservé aux clubs abonnés/i.test(pourQui));
verifier("l'offre Découverte est refusée", /Découverte/.test(pourQui) && /refus/.test(pourQui));
verifier('connecteurs personnalisés requis côté assistant', /connecteurs personnalisés/.test(pourQui));
verifier(
  "au nom de l'utilisateur connecté, avec ses droits",
  /au nom de l'utilisateur connecté et avec ses droits/.test(texte(section(html, 'principe', 'pour-qui'))),
);

// --- Outils : la liste du serveur, sans suppression -------------------------------------------------

const outils = section(html, 'outils', 'limites');
for (const o of OUTILS) {
  verifier(`outil listé : ${o}`, outils.includes(`<code>${o}</code>`));
}
const codes = [...outils.matchAll(/<code>([a-z_]+)<\/code>/g)].map((m) => m[1]);
verifier('aucun outil inconnu dans la liste', codes.every((c) => OUTILS.includes(c)), codes.join(' '));
verifier('aucun outil de suppression', !/supprim|efface|delete|retir/i.test(codes.join(' ')));

// --- Données de santé : rien de promis --------------------------------------------------------------

const SANTE = /santé|questionnaire|ressenti|charge interne|sommeil|douleur|fatigue|poids|hooper|acwr|statut|bien-être|blessure/i;
const outilsTexte = texte(outils);
verifier(
  "« Ce qu'il peut faire » ne promet aucune donnée de santé",
  !SANTE.test(outilsTexte),
  (outilsTexte.match(SANTE) || [''])[0],
);
const limites = texte(section(html, 'limites', 'retirer'));
verifier('« Aucune donnée de santé, ni individuelle ni de groupe » est écrit', /Aucune donnée de santé, ni individuelle ni de groupe/.test(limites));
verifier('« Aucune suppression » est écrit', /Aucune suppression/.test(limites));
// Partout dans la page : une phrase qui nomme ACWR, Hooper ou statuts les nie, ou les borne à une moyenne
// de groupe à partir de cinq nageurs.
const phrases = corpsTexte.split(/(?<=[.!?])\s+/);
for (const ph of phrases.filter((p) => /acwr|hooper|statut/i.test(p))) {
  verifier(
    `santé bornée : « ${ph.slice(0, 60)}… »`,
    /\bni\b|aucune|pas communiquées/i.test(ph) && (/cinq/.test(ph) || !/moyen/.test(ph)),
  );
}
verifier(
  'aucune promesse de suivi de santé',
  !/(suivre|voir|lire|consulter|obtenir)[^.]{0,40}(santé|fatigue|questionnaire|forme)/i.test(
    corpsTexte.replace(/Aucune donnée de santé individuelle[^.]*\./g, ''),
  ),
);

// --- Liens vers mcp.html ----------------------------------------------------------------------------

const index = lire('index.html');
const indexMain = index.slice(index.indexOf('<main'), index.indexOf('</main>'));
verifier('index.html : lien vers mcp.html dans le contenu', indexMain.includes('href="mcp.html"'));
verifier(
  'index.html : lien dans la section support',
  section(index, 'support', 'contact').includes('href="mcp.html"'),
);

const qAssistant = (faq.match(/<details class="q" id="q-assistant">[\s\S]*?<\/details>/) || [''])[0];
verifier('FAQ : question « Puis-je préparer mes séances depuis Claude ou ChatGPT ? »', /Puis-je préparer mes séances depuis Claude ou ChatGPT/.test(texte(qAssistant)));
verifier('FAQ : la question pointe vers mcp.html', qAssistant.includes('href="mcp.html"'));
verifier('FAQ : la réponse dit qu’aucune donnée de santé individuelle ne sort', /Aucune donnée de santé individuelle/.test(texte(qAssistant)));
const nbQuestions = (faq.match(/<details class="q"/g) || []).length;
verifier(`FAQ : le compte annoncé suit le nombre de questions (${nbQuestions})`, texte(faq).includes(`${nbQuestions} réponses`) && texte(index).includes(`${nbQuestions} questions`));

const pagesAvecPied = [...pagesRacine, 'oauth/consent/index.html'];
for (const p of pagesAvecPied) {
  const pied = piedDe(lire(p));
  const prefixe = p.includes('/') ? '../'.repeat(p.split('/').length - 1) : '';
  verifier(
    `${p} : pied de page « Claude & ChatGPT » → ${prefixe}mcp.html, après FAQ`,
    pied.includes(
      `<li><a href="${prefixe}faq.html">FAQ</a></li><li><a href="${prefixe}mcp.html"${p === PAGE ? ' aria-current="page"' : ''}>Claude &amp; ChatGPT</a></li>`,
    ),
  );
}

const sitemap = lire('sitemap.xml');
verifier('mcp.html est dans le sitemap', sitemap.includes(`<loc>${BASE}mcp.html</loc>`));

bilan();
