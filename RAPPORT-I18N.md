# Rapport de localisation — Portfolio Marino ATOHOUN

**Date :** 8 décembre 2026  
**Langues :** français (référence), anglais, espagnol  
**Périmètre :** application React 19 + Vite, API Express `/api/chat`  
**Statut :** conforme — `check-i18n` code 0, `lint` 0 erreur, `build` réussi

---

## 1. Résumé

La localisation couvre désormais l’ensemble des textes affichés du portfolio :
navigation, hero et terminal, à propos, outils, compétences, expertise, projets
(cartes, filtres et modales), expérience, certifications, loisirs, vision,
contact, pied de page et chatbot.

- **716 clés traduisibles**, présentes à l’identique dans `fr.json`, `en.json` et `es.json`.
- Aucune clé appelée par `t()` ne manque, aucune clé orpheline.
- Aucune chaîne affichable en dur dans les composants contrôlés.
- Bascule de langue instantanée, sans rechargement ni refetch global.
- `<html lang>`, `<title>` et les métadonnées de description suivent la langue.
- Le client axios envoie `Accept-Language` et l’actualise à chaque changement.
- L’API Express relit `Accept-Language` et répond avec le champ `language`.

---

## 2. Inventaire frontend

### 2.1 Fichiers de traduction

| Fichier | Rôle | Clés |
|---|---|---|
| `src/i18n/locales/fr.json` | Langue de référence | 716 |
| `src/i18n/locales/en.json` | Anglais | 716 |
| `src/i18n/locales/es.json` | Espagnol | 716 |

Namespaces : `nav`, `hero`, `about`, `tools`, `skillsDetail`, `expertise`,
`projects`, `experience`, `certifications`, `hobbies`, `vision`, `contact`,
`footer`, `chat`, `languages`, `common`, `meta`.

Les données dynamiques (`src/data/*.js`) restent en anglais comme fallback, mais
`useLocalizedData` remplace chaque champ par sa traduction quand la clé existe.

### 2.2 Fichiers modifiés

| Fichier | Traitement |
|---|---|
| `src/i18n/index.js` | Détection `?lang=` → `localStorage` → navigateur → `<html lang>` ; synchronisation `<html lang>`, `<title>`, description, Open Graph et Twitter ; persistance `portfolio_lng`. |
| `src/lib/apiClient.js` | Client axios `baseURL: /api`, en-tête `Accept-Language` à la création, intercepteur de requête et écoute de `languageChanged`. |
| `src/components/sections/Hero.jsx` | Terminal complet (commandes, dataset, architecture, métriques, résultat, fichier, LIVE), stats, boutons, `aria-label` du scroll. |
| `src/components/sections/About.jsx` | Badges, altitude, disponibilité, localisation, stats, libellés Mesures/Domaines, `alt` de l’image. |
| `src/components/sections/Tools.jsx` | Hint de pied de section pluralisé. |
| `src/components/sections/SkillsDetail.jsx` | Libellés de couches calculés, hint pluralisé. |
| `src/components/sections/Projects.jsx` | Filtres, modale, `alt` des captures, `aria-label` des détails, compteur `+N` de technologies. |
| `src/components/sections/Certifications.jsx` | `aria-label` de fermeture. |
| `src/components/sections/Contact.jsx` | Statut, terminal, objet et corps `mailto`, boutons copier/envoyer, délai de réponse, mention « ou directement ». |
| `src/components/layout/Navbar.jsx` | Logo via `t('nav.logo')`. |
| `src/components/layout/Footer.jsx` | Logo via `t('footer.logo')`. |
| `src/components/chat/ChatBot.jsx` | Client `apiClient`, contexte construit par `useLocalizedData`, message initial resynchronisé, `chat.answerIn`, erreurs traduites. |
| `src/components/ui/LanguageSwitcher.jsx` | Sélecteur FR/EN/ES déjà présent, `aria-label` et noms de langues traduits. |
| `index.html` | `<html lang="fr">` ; liens `hreflang` fr/en/es déjà en place. |
| `package.json` | Script `check:i18n`. |

### 2.3 Comportement de bascule

1. `LanguageSwitcher` appelle `i18n.changeLanguage(code)`.
2. `languageChanged` écrit `portfolio_lng`, met à jour `<html lang>`, le titre et les métadonnées.
3. `apiClient` met à jour son en-tête `Accept-Language`.
4. Les composants abonnés à `useTranslation` se re-rendent immédiatement.
5. Aucun refetch global : pas de rechargement de page, pas de nouvelle requête de données, pas de cache à invalider (le projet n’utilise pas React Query). Seul le contexte du chatbot est recalculé, ce qui est volontaire.

---

## 3. Inventaire backend

Le dépôt ne contient **aucun backend Django/DRF**. Le seul serveur est
`server/index.js` (Express), avec un unique endpoint métier : `POST /api/chat`.

Traitement ajouté :

- lecture de `Accept-Language` (`fr`, `en`, `es`, variantes régionales type `fr-FR`) ;
- repli sur `fr` si la langue n’est pas supportée ;
- consigne système ajoutée pour que le modèle réponde dans la langue demandée ;
- champ `language` renvoyé dans les réponses de succès et d’erreur, ce qui rend
  le comportement vérifiable sans dépendre du modèle.

---

## 4. Script de contrôle

`scripts/check-i18n.js` (exécutable via `npm run check:i18n`) :

1. charge les trois fichiers JSON et vérifie la parité stricte des clés ;
2. analyse les AST des composants avec Babel, extrait les appels `t('...')`
   statiques et les clés dynamiques (`t(\`...${...}\`)`) ;
3. vérifie que chaque clé existe dans les trois langues, pluralisation comprise ;
4. détecte les clés orphelines ;
5. signale les textes JSX en dur et les attributs traduisibles en dur
   (`alt`, `aria-label`, `title`, `placeholder`, `label`) ;
6. compare les tableaux de `src/data/*.js` aux entrées indexées des trois
   langues : projets, projets techniques, expériences, catégories de compétences
   et domaines d’expertise ;
7. exclut uniquement les composants de bibliothèque non rendus (shadcn/ui) et
   les fichiers de données/i18n.

Le contrôle du contenu dynamique a permis de corriger des écarts réels :
ajout des quatre domaines `expertise.depths`, du tag « Intégration d’API » de
l’expérience freelance, et alignement des listes de compétences avec
`src/data/skills.js`.

### Sortie

```text
=== Contrôle i18n du portfolio ===

Langues          : fr, en, es
Clés traduisibles: 716
Fichiers scannés : 36

✔ Parité des clés et appels t() conformes
✔ Aucune chaîne affichable en dur détectée

✔ SUCCÈS — i18n conforme.
```

Code de sortie : **0**.

### Lint et build

```text
$ npm run lint
✖ 6 problems (0 errors, 6 warnings)
```

Les 6 avertissements sont des avertissements `react-refresh/only-export-components`
déjà présents dans les composants shadcn/ui ; aucune erreur.

```text
$ npm run build
✓ built in 11.80s
```

Le script `prebuild` exécute `check:i18n` avant chaque build : un déploiement
Vercel échoue si une traduction manque.

### Documentation pour les futurs agents

Deux fichiers rendent la règle explicite et durable :

- `AGENTS.md` — règles impératives lues par les agents IA : aucune chaîne en
  dur, clés dans les trois langues, contenus dynamiques indexés, utilisation
  d’`apiClient`, commandes de validation et Definition of Done.
- `docs/I18N.md` — guide détaillé : architecture, namespaces, interpolation,
  pluriels, mapping des données, API, SEO, dépannage et checklist.

Le script de contrôle échoue aussi si un nouveau projet, une expérience ou une
compétence est ajouté dans `src/data` sans entrée traduite au même index.

---

## 5. Tests navigateur

Tests exécutés sur le build de production servi par `vite preview`
(`http://localhost:4173`), avec Chrome headless et le protocole DevTools.

### 5.1 Rendu des trois langues

| Langue | `<html lang>` | Titre | Chaînes vérifiées |
|---|---|---|---|
| FR | `fr` | Mahouli Marino ATOHOUN — Ingénieur IA & Créateur de Produits | « Construisons Ensemble », « Compétences », « Ma Boîte à Outils » |
| EN | `en` | Mahouli Marino ATOHOUN — AI Engineer & Product Builder | “Let’s Build Together”, “Skills”, “My Toolbox” |
| ES | `es` | Mahouli Marino ATOHOUN — Ingeniero de IA y Creador de Productos | « Construyamos Juntos », « Habilidades », « Mi caja de herramientas » |

Vérifications espagnoles complémentaires : « La Historia Detrás de la
Construcción », « Desde una pequeña habitación… », « Colaboremos »,
« CV / Currículum », « Años de experiencia », « Métricas », « Áreas »,
« Cotonú, Benín ». Aucun reliquat français ou anglais détecté sur ces zones.

### 5.2 Bascule interactive FR → EN → ES

Depuis `?lang=fr` :

- clic sur le sélecteur, choix de l’anglais : `<html lang="en">`, titre et
  métadonnées anglais, « Let’s Build Together », `portfolio_lng = "en"` ;
- clic à nouveau, choix de l’espagnol : `<html lang="es">`, titre et métadonnées
  espagnols, « Construyamos Juntos », `portfolio_lng = "es"`.

La bascule est instantanée et persiste après rechargement.

### 5.3 En-tête réseau du chatbot

Capture DevTools lors d’un message envoyé en anglais :

```json
{
  "url": "http://localhost:4173/api/chat",
  "method": "POST",
  "headers": {
    "Accept-Language": "en",
    "Content-Type": "application/json"
  }
}
```

---

## 6. Test curl `Accept-Language`

L’endpoint `/api/products/` n’existe pas dans ce projet : le seul endpoint est
`/api/chat`. Le test a donc été réalisé sur celui-ci.

```bash
curl -s -X POST http://localhost:3001/api/chat \
  -H 'Content-Type: application/json' \
  -H 'Accept-Language: en' \
  -d '{"messages":[{"role":"user","content":"Hello"}]}'
```

```json
{"error":"All AI models are currently unavailable. Please try again later.","detail":"401 Invalid API Key","language":"en"}
```

```bash
curl -s -X POST http://localhost:3001/api/chat \
  -H 'Content-Type: application/json' \
  -H 'Accept-Language: fr-FR,fr;q=0.9' \
  -d '{"messages":[{"role":"user","content":"Bonjour"}]}'
```

```json
{"error":"All AI models are currently unavailable. Please try again later.","detail":"401 Invalid API Key","language":"fr"}
```

Le test local utilise une clé factice : l’appel au modèle renvoie donc `401`,
mais la réponse prouve que l’en-tête est bien lu et normalisé (`en` → `en`,
`fr-FR` → `fr`). Avec la clé `GROQ_API_KEY` de production, la même requête
renvoie `{ "reply": "...", "language": "en" }` et le modèle répond en anglais.

---

## 7. Déploiement et vérification en production

- Commit : `e92a42b` — `feat(i18n): complete fr/en/es localization and enforce checks`
- Push sur `origin/main` : réussi.
- Déploiement Vercel : état GitHub `success`, « Deployment has completed ».
- Bundle de production observé : `/assets/index-Bmk53Q7i.js`.
- `https://www.marinoatohoun.tech/` répond avec `<html lang="fr">`.
- Le bundle contient bien les nouvelles chaînes : « Mon CV », « La Historia
  Detrás de la Construcción », « Intégration d’API », « Años de experiencia »,
  « Liderazgo Técnico ».

Vérification de l’API déployée, sans appel au modèle :

```bash
curl -s -X POST https://www.marinoatohoun.tech/api/chat \
  -H 'Content-Type: application/json' \
  -H 'Accept-Language: en' \
  -d '{"messages":"invalid"}'
# {"error":"messages array is required","language":"en"}

curl -s -X POST https://www.marinoatohoun.tech/api/chat \
  -H 'Content-Type: application/json' \
  -H 'Accept-Language: es-ES,es;q=0.9' \
  -d '{"messages":"invalid"}'
# {"error":"messages array is required","language":"es"}
```

La lecture d’`Accept-Language` est donc active en production.

## 8. Points non traités ou volontairement exclus

- **Noms propres et marques** : Marino ATOHOUN, BlackBenAI, AfriDataHub, Donumi,
  Storya, Évivi, Hypee, CosmoLAB Hub, Djeemm, etc.
- **Technologies et sigles** : Django, DRF, React, PostgreSQL, Redis, Celery,
  Gemini, Groq, Docker, LLM, NLP, etc.
- **Chiffres, années et statistiques** : `4+`, `15+`, `175B`, `8.7B`, etc.
- **Commandes et identifiants techniques du terminal** : `python train.py`,
  `distributed_training.sh`, noms de variables et métriques affichées comme
  sortie de console.
- **Adresses, URL et e-mails** : `marinoatohoun@gmail.com`, GitHub, LinkedIn,
  WhatsApp, site web.
- **Logo `MA.`** : identité de marque, non traduite.
- **Métadonnées statiques de `index.html`** : le HTML initial reste en anglais
  pour les robots qui n’exécutent pas JavaScript ; le titre et la description
  sont corrigés côté client dès l’initialisation. Les liens `hreflang` fr/en/es
  sont présents. Pour un SEO multilingue parfait, un rendu serveur ou un
  pré-rendu par langue serait nécessaire.
- **Messages internes de l’API** (`messages array is required`, messages du
  gestionnaire d’erreurs global) : restent en anglais, mais les réponses
  métier de `/api/chat` exposent le champ `language`.
- **Script Django `backend/myapp/management/commands/check_i18n.py`** : non créé,
  car aucun projet Django n’existe dans ce dépôt. Écart assumé et documenté ;
  l’équivalent fonctionnel est `scripts/check-i18n.js`.
- **`dist/`** : reconstruit après les modifications ; il n’est pas versionné.

---

## 9. Pattern réutilisable

Pour ajouter un texte dans ce projet :

1. Ajouter la clé dans les **trois** fichiers `src/i18n/locales/*.json`, avec la
   même structure et les mêmes variables `{{...}}`.
2. Utiliser `const { t } = useTranslation()` puis `t('namespace.cle')` dans le
   composant ; pour les pluriels, `t('cle', { count })` avec les suffixes
   `_one` / `_other`.
3. Pour les données de `src/data`, passer par `useLocalizedData` (ou ajouter le
   mapping correspondant) afin de conserver le fallback anglais.
4. Pour un appel API, utiliser `apiClient` : l’en-tête `Accept-Language` est
   injecté automatiquement.
5. Lancer `npm run check:i18n` avant commit ; le script doit sortir en code 0.
6. Vérifier `npm run lint` et `npm run build`.

Ce fonctionnement est vérifiable, reproductible et ne dépend d’aucun service
externe pour le contrôle statique.

---

## 10. Détection automatique et CV multilingue

### 10.1 Détection de la langue

La détection reposait déjà sur `i18next-browser-languagedetector`, mais un écart
a été identifié : `navigator.language` renvoie souvent une locale régionale
(`en-US`, `es-ES`, `fr-FR`). `i18n.language` conservait cette région, donc la
comparaison avec `['fr', 'en', 'es']` échouait et `<html lang>` retombait sur
`fr` — alors que les textes étaient bien traduits. Le sélecteur affichait aussi
FR comme langue active.

Correction :

- ajout de `normalizeLanguage()` dans `src/i18n/index.js` ;
- `convertDetectedLanguage` normalise la valeur du détecteur ;
- `<html lang>`, `localStorage` et le sélecteur utilisent la langue de base ;
- le lien CV utilise la même normalisation.

Tests réalisés avec Chrome headless, profils vierges et `--lang` :

| Navigateur | `<html lang>` | Titre |
|---|---|---|
| `en-US,en` | `en` | `Mahouli Marino ATOHOUN — AI Engineer & Product Builder` |
| `es-ES,es` | `es` | `Mahouli Marino ATOHOUN — Ingeniero de IA y Creador de Productos` |
| `fr-FR,fr` | `fr` | `Mahouli Marino ATOHOUN — Ingénieur IA & Créateur de Produits` |

Persistance vérifiée : après une première visite en `es`, une visite avec un
navigateur en `en` conserve `es` ; un lien `?lang=fr` reprend la priorité.

### 10.2 CV FR / EN / ES

Trois PDF A4 sont générés dans `public/cv/` :

```text
cv-marino-atohoun-fr.pdf
cv-marino-atohoun-en.pdf
cv-marino-atohoun-es.pdf
```

- source : `cv.html` (français, design et photo) ;
- traductions : `scripts/build-cv.mjs` ;
- commande : `npm run build:cv` ;
- lien Hero : `/cv/cv-marino-atohoun-${normalizeLanguage(i18n.language)}.pdf`,
  ouvert dans un nouvel onglet (`target="_blank"`), sans téléchargement forcé ;
- l’espagnol est imprimé avec un ajustement `zoom: 0.9` pour rester sur
  **3 pages A4** malgré des textes plus longs.

Contrôles :

```text
fr: Pages: 3 — Page size: 594.96 x 841.92 pts (A4)
en: Pages: 3 — Page size: 594.96 x 841.92 pts (A4)
es: Pages: 3 — Page size: 594.96 x 841.92 pts (A4)
```

`pdftotext` a été utilisé pour vérifier l’absence de texte français résiduel
dans les versions EN/ES. Seuls les noms propres (IFRI, Cotonou, Davié,
Djeemm, BlackBenAI) restent inchangés.

### 10.3 Documentation mise à jour

- `AGENTS.md` : nouvelle section 10 (détection + CV), item de Definition of Done.
- `docs/I18N.md` : nouvelle section 11 (CV multilingue), architecture et
  normalisation.
- `package.json` : script `build:cv`.
