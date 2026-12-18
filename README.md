# Site public SwimTrackr — présentation et support

Site statique public : présentation de l'application, **URL de support** et **URL de politique de
confidentialité** pour la fiche App Store de l'application SwimTrackr (`fr.nageclub.app`).

Publié par GitHub Pages : https://artek60744.github.io/swimtrackr-support/

| Page | Rôle |
|---|---|
| `index.html` | Présentation, offres et support (URL de support à déclarer dans App Store Connect ; ancre `#contact`) |
| `faq.html` | 19 questions fréquentes |
| `mcp.html` | Tutoriel : connecter SwimTrackr (serveur MCP) à Claude ou ChatGPT — test : `node tests/mcp-page.test.mjs` |
| `confidentialite.html` | Politique de confidentialité (URL à déclarer dans App Store Connect) |
| `cgu.html` | Conditions générales d'utilisation |
| `supprimer-compte.html` | Procédure de suppression de compte (exigence Apple 5.1.1(v)) |
| `mentions-legales.html` | Éditeur, hébergement, cookies |
| `oauth/consent/index.html` | Page de consentement OAuth 2.1 (flux Supabase Auth, `noindex`, hors menu et sitemap) — test : `node tests/oauth-consent.test.mjs` |

Aucune dépendance, aucun build : les fichiers HTML/CSS sont servis tels quels. Tous les liens sont
relatifs, le site fonctionne sous son sous-chemin GitHub Pages.

Les captures de `assets/captures/` sont des copies d'écran réelles de l'application, avec des données de
démonstration. La grille d'offres n'est publiée qu'ici, jamais dans l'application.

Contenu juridique dérivé de `docs/legal/` du dépôt de l'application (version 2026-11) : ne pas le réécrire ici.
Éditeur : Charles Andrade, éditeur individuel — contact : bart.lecon60@gmail.com.
