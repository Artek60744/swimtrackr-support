/**
 * Test de la page de consentement OAuth 2.1 de SwimTrackr (`oauth/consent/index.html`).
 *
 * Supabase Auth (serveur OAuth 2.1) envoie le navigateur sur `SITE_URL + /oauth/consent?authorization_id=…`.
 * Sur GitHub Pages, ce chemin sans extension sert `oauth/consent/index.html`. La page exige une session,
 * montre la demande (client, redirect_uri, scopes), puis approuve ou refuse — et suit le `redirect_url`
 * **rendu par l'API**, jamais une URL recousue.
 *
 * Test statique, sans dépendance ni réseau : il lit le fichier livré (et les scripts locaux qu'il
 * charge) et affirme :
 *   - `authorization_id` vient de l'URL et la variable qui le porte va à getAuthorizationDetails,
 *     approveAuthorization et denyAuthorization ;
 *   - chaque navigation (`window.location.href = …`, `location.assign/replace(…)`) suit un
 *     `<réponse>.redirect_url`, et les réponses de getAuthorizationDetails / approve / deny sont suivies ;
 *   - connexion par `signInWithPassword` et par `signInWithOAuth({ provider: 'google' … })` ;
 *   - aucune clé secrète (`sb_secret_`, `service_role`, JWT `eyJ…`), une seule clé : la publiable ;
 *   - supabase-js chargé du CDN en version exacte 2.112.4 ;
 *   - toute URL absolue appartient à la liste blanche d'origines ci-dessous (l'échec nomme l'URL) ;
 *   - `robots` = `noindex`, liens locaux relatifs et existants, page absente du sitemap et des autres pages ;
 *   - aucune injection HTML (`innerHTML`…), aucun `console.*`, aucune adresse fédérale.
 *
 *   node tests/oauth-consent.test.mjs        (depuis la racine du dépôt du site)
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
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
const PAGE = 'oauth/consent/index.html';
const CHEMIN_PAGE = join(RACINE, PAGE);
const ORIGINES_AUTORISEES = new Set([
  'cdn.jsdelivr.net',
  'nhcnczzqjohpqowaqsaw.supabase.co',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
]);
const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.112.4/+esm';

verifier(`la page est livrée à ${PAGE}`, existsSync(CHEMIN_PAGE));
if (!existsSync(CHEMIN_PAGE)) {
  bilan();
  process.exit(1);
}

const html = readFileSync(CHEMIN_PAGE, 'utf8');

// Références locales de la page (src/href relatifs), et scripts locaux à éprouver avec elle.
const references = [...html.matchAll(/\b(?:src|href)\s*=\s*"([^"]*)"/g)].map((m) => m[1]);
const locales = references.filter((r) => !/^(?:[a-z]+:|#|\/\/)/i.test(r));
const scriptsLocaux = [...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*"([^"]+)"/g)]
  .map((m) => m[1])
  .filter((r) => !/^(?:[a-z]+:|\/\/)/i.test(r))
  .map((r) => resolve(dirname(CHEMIN_PAGE), r.split(/[?#]/)[0]))
  .filter((c) => c.endsWith('.js') && existsSync(c) && !c.endsWith(join('assets', 'app.js')));
const source = [html, ...scriptsLocaux.map((c) => readFileSync(c, 'utf8'))].join('\n');
const feuillesLocales = locales
  .filter((r) => r.split(/[?#]/)[0].endsWith('.css'))
  .map((r) => resolve(dirname(CHEMIN_PAGE), r.split(/[?#]/)[0]))
  .filter((c) => existsSync(c));
const toutLivre = [source, ...feuillesLocales.map((c) => readFileSync(c, 'utf8'))].join('\n');

// --- Page de flux, hors index ------------------------------------------------------------------------

verifier(
  'robots = noindex',
  /<meta\s+(?=[^>]*name\s*=\s*"robots")(?=[^>]*content\s*=\s*"[^"]*noindex)[^>]*>/i.test(html),
);
verifier('la page est en français (lang="fr")', /<html\b[^>]*\blang\s*=\s*"fr"/i.test(html));
verifier('aucune balise <base> (liens relatifs au chemin réel)', !/<base\b/i.test(html));
const absolusSurSite = locales.filter((r) => r.startsWith('/'));
verifier('liens locaux relatifs (aucun « /… » absolu)', absolusSurSite.length === 0, absolusSurSite.join(', '));
const introuvables = locales
  .map((r) => r.split(/[?#]/)[0])
  .filter((r) => r && !existsSync(resolve(dirname(CHEMIN_PAGE), r)));
verifier('chaque lien local pointe vers un fichier du site', introuvables.length === 0, introuvables.join(', '));
verifier(
  'feuille du site chargée (../../assets/style.css)',
  locales.includes('../../assets/style.css'),
);
const sitemap = readFileSync(join(RACINE, 'sitemap.xml'), 'utf8');
verifier('absente du sitemap.xml', !/oauth/i.test(sitemap));
const autresPages = readdirSync(RACINE).filter((f) => f.endsWith('.html'));
const quiLaCitent = autresPages.filter((f) => /oauth\/consent/.test(readFileSync(join(RACINE, f), 'utf8')));
verifier('aucune autre page ne la cite (ni menu ni lien)', quiLaCitent.length === 0, quiLaCitent.join(', '));

// --- Clés et origines --------------------------------------------------------------------------------

verifier('aucun motif sb_secret_', !/sb_secret_/.test(toutLivre));
verifier('aucun motif service_role', !/service_role/.test(toutLivre));
const jwt = toutLivre.match(/eyJ[A-Za-z0-9_-]{8,}/);
verifier('aucun JWT eyJ…', !jwt, jwt?.[0].slice(0, 12));
const cles = [...new Set(toutLivre.match(/\bsb_[a-z]+_[A-Za-z0-9_-]+/g) ?? [])];
verifier(
  'une seule clé embarquée, et c\'est la clé publiable (sb_publishable_)',
  cles.length === 1 && cles[0].startsWith('sb_publishable_'),
  cles.join(', ') || 'aucune clé',
);
verifier(
  'constante SUPABASE_URL simple, sur le projet hébergé',
  /^\s*const SUPABASE_URL = 'https:\/\/nhcnczzqjohpqowaqsaw\.supabase\.co';\s*$/m.test(source),
);
verifier(
  'clé publiable portée par une constante simple',
  /^\s*const [A-Z_]+ = 'sb_publishable_[A-Za-z0-9_-]+';\s*$/m.test(source),
);

const urls = [...new Set(toutLivre.match(/\bhttps?:\/\/[^\s'"`)<>]+/g) ?? [])];
for (const url of urls) {
  let hote = null;
  try {
    const u = new URL(url);
    hote = u.protocol === 'https:' ? u.hostname : null;
  } catch {
    hote = null;
  }
  verifier(`origine autorisée : ${url}`, hote !== null && ORIGINES_AUTORISEES.has(hote), `hors liste blanche : ${url}`);
}
verifier(
  `supabase-js importé en ESM depuis ${SUPABASE_JS}`,
  /<script\b[^>]*type\s*=\s*"module"/.test(html) &&
    new RegExp(`import\\s*\\{[^}]*\\bcreateClient\\b[^}]*\\}\\s*from\\s*'${SUPABASE_JS.replace(/[.+/@]/g, '\\$&')}'`).test(source),
);
const versions = [...new Set(toutLivre.match(/supabase-js@[^/'"\s]*/g) ?? [])];
verifier('une seule version de supabase-js, exacte : 2.112.4', versions.length === 1 && versions[0] === 'supabase-js@2.112.4', versions.join(', '));
verifier(
  'client PKCE, session détectée dans l\'URL et persistée',
  /createClient\(\s*SUPABASE_URL\s*,\s*[A-Z_]+\s*,\s*\{\s*auth:\s*\{(?=[^}]*flowType:\s*'pkce')(?=[^}]*detectSessionInUrl:\s*true)(?=[^}]*persistSession:\s*true)[^}]*\}/.test(source),
);

// --- Le flux ------------------------------------------------------------------------------------------

const lecture = /\b(?:const|let)\s+(\w+)\s*=\s*new URLSearchParams\(\s*window\.location\.search\s*\)\.get\(\s*['"]authorization_id['"]\s*\)/.exec(source);
verifier("authorization_id lu dans l'URL (URLSearchParams + get('authorization_id'))", Boolean(lecture));
const idVar = lecture?.[1] ?? '\u0000';

/** Le corps de la fonction qui contient l'index donné : jusqu'à la prochaine fonction de premier niveau. */
function corpsApres(index) {
  const suite = source.slice(index);
  const fin = suite.slice(1).search(/\n\s*(?:async\s+)?function\s+\w+\s*\(/);
  return fin < 0 ? suite : suite.slice(0, fin + 1);
}

/**
 * Trouve `const { data: X, error: E } = await <…>.<methode>(<arg>…)` et rend l'alias de `data`,
 * l'argument passé et le corps qui suit (pour y chercher la navigation).
 */
function appel(methode) {
  const re = new RegExp(
    `const\\s*\\{\\s*data(?:\\s*:\\s*(\\w+))?\\s*,\\s*error(?:\\s*:\\s*\\w+)?\\s*\\}\\s*=\\s*await\\s+[\\w.]+\\.${methode}\\(\\s*(\\w+)([^)]*)\\)`,
  );
  const m = re.exec(source);
  if (!m) return null;
  return { donnees: m[1] ?? 'data', argument: m[2], options: m[3], corps: corpsApres(m.index + m[0].length) };
}
const suit = (corps, donnees) =>
  new RegExp(`window\\.location\\.href\\s*=\\s*${donnees}\\.redirect_url\\s*;`).test(corps);

const details = appel('getAuthorizationDetails');
verifier('getAuthorizationDetails est appelé (réponse { data, error } lue)', Boolean(details));
verifier(
  'getAuthorizationDetails reçoit la variable qui porte authorization_id',
  details?.argument === idVar,
  `passé : ${details?.argument} ; attendu : ${lecture?.[1]}`,
);
verifier(
  'déjà consenti : la redirect_url rendue par getAuthorizationDetails est suivie',
  details ? suit(details.corps, details.donnees) : false,
);

for (const [methode, chemin] of [
  ['approveAuthorization', 'Autoriser'],
  ['denyAuthorization', 'Refuser'],
]) {
  const a = appel(methode);
  verifier(`${chemin} : ${methode} est appelé`, Boolean(a));
  verifier(
    `${chemin} : ${methode} reçoit la variable qui porte authorization_id`,
    a?.argument === idVar,
    `passé : ${a?.argument} ; attendu : ${lecture?.[1]}`,
  );
  verifier(
    `${chemin} : ${methode} sans redirection implicite de la bibliothèque (skipBrowserRedirect: true)`,
    /skipBrowserRedirect:\s*true/.test(a?.options ?? ''),
  );
  verifier(
    `${chemin} : la redirect_url rendue par ${methode} est affectée à window.location.href`,
    a ? suit(a.corps, a.donnees) : false,
  );
}

// Toute navigation suit un `<réponse>.redirect_url` tel quel : jamais d'URL recousue.
const navigations = [
  ...[...source.matchAll(/\b(?:window\.)?location\.href\s*=\s*([^;\n]+)/g)].map((m) => m[1].trim()),
  ...[...source.matchAll(/\b(?:window\.)?location\.(?:assign|replace)\(\s*([^;\n]+)\)/g)].map((m) => m[1].trim()),
];
verifier('la page navigue (au moins une affectation de window.location.href)', navigations.length > 0);
const recousues = navigations.filter((n) => !/^\w+\.redirect_url$/.test(n));
verifier(
  'chaque navigation suit un <réponse>.redirect_url, sans concaténation',
  recousues.length === 0,
  recousues.join(' | '),
);
verifier('aucune URL de retour recousue avec code= / state=', !/[?&](?:code|state)=/.test(source.replace(/<!--[\s\S]*?-->/g, '')));

verifier('connexion par e-mail : signInWithPassword', /\.signInWithPassword\(/.test(source));
verifier(
  "connexion Google : signInWithOAuth({ provider: 'google' … })",
  /\.signInWithOAuth\(\s*\{[^}]*provider:\s*['"]google['"]/.test(source),
);
verifier('« Continuer avec Google » présent', /Continuer avec Google/.test(source));
verifier('déconnexion proposée : signOut', /\.signOut\(/.test(source));
verifier('« Lien incomplet ou expiré » prévu', /Lien incomplet ou expiré/.test(source));
verifier('« Demande expirée ou déjà traitée » prévu', /Demande expirée ou déjà traitée/.test(source));
for (const scope of ['openid', 'profile', 'email', 'phone', 'offline_access']) {
  verifier(`scope ${scope} traduit`, new RegExp(`\\b${scope}\\s*:\\s*'[^']+'`).test(source));
}
verifier('le nom du client vient de data.client.name', /\.client\??\.name\b/.test(source));
verifier('le logo du client est optionnel (logo_uri)', /\.client\??\.logo_uri\b/.test(source));
verifier('le compte connecté est affiché (user.email)', /\.user\??\.email\b/.test(source));

// --- Hygiène ------------------------------------------------------------------------------------------

const injections = source.match(/\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write)\b/g);
verifier('aucune injection HTML (innerHTML, outerHTML, insertAdjacentHTML, document.write)', !injections, injections?.join(', '));
verifier('aucun console.* (ni jeton ni secret en console)', !/\bconsole\./.test(source));
const federal = toutLivre.match(/ffn\.extranat\.fr|ffnatation\.fr|\bffn\.fr\b|extranat/i);
verifier('aucune adresse fédérale', !federal, federal?.[0]);

if (scriptsLocaux.length) console.log(`(scripts éprouvés avec la page : ${scriptsLocaux.map((c) => relative(RACINE, c)).join(', ')})`);
bilan();
