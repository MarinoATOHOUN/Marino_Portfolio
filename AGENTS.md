# AGENTS.md — Règles du dépôt Portfolio Marino

Ce fichier s’adresse à **tout agent IA ou développeur** qui modifie ce dépôt.
Il est impératif. En cas de doute, lire aussi [`docs/I18N.md`](docs/I18N.md).

## 1. Règle absolue : le site est trilingue

Le portfolio est disponible en **français (`fr`), anglais (`en`) et espagnol (`es`)**.
Le français est la langue de référence.

> **Aucun texte visible par l’utilisateur ne doit être écrit en dur dans un composant.**
> Tout nouveau contenu doit être ajouté dans les **trois** fichiers de langue :

- `src/i18n/locales/fr.json`
- `src/i18n/locales/en.json`
- `src/i18n/locales/es.json`

Cela concerne, sans exception :

- titres, paragraphes, libellés, boutons, liens ;
- placeholders, messages d’aide, états vides, messages de chargement ;
- erreurs, toasts, confirmations, textes du chatbot ;
- attributs `alt`, `aria-label`, `title`, `placeholder`, `label` ;
- options de `<select>`, textes de `<option>` ;
- métadonnées (`<title>`, description, Open Graph) ;
- textes injectés dans un `mailto:` (objet et corps).

Les noms propres, marques, noms de projets, technologies, URL, e-mails, chiffres
et commandes techniques restent inchangés (voir §7).

## 2. Procédure obligatoire pour ajouter un texte

1. Choisir une clé stable et descriptive dans le namespace existant
   (`hero`, `about`, `projects`, `contact`, `chat`, etc.).
2. Ajouter **la même clé** dans `fr.json`, `en.json` et `es.json`.
3. Utiliser `t('namespace.cle')` dans le composant.
4. Pour les attributs : `alt={t('...')}`, `aria-label={t('...')}`, etc.
5. Vérifier avec `npm run check:i18n` : **code de sortie 0 obligatoire**.
6. Vérifier `npm run lint` et `npm run build`.

Exemple correct :

```jsx
const { t } = useTranslation()

<h2>{t('about.title')}</h2>
<img src={photo} alt={t('about.imageAlt')} />
<button aria-label={t('projects.visitProject', { title: project.title })}>
  {t('projects.details')}
</button>
```

Exemple interdit :

```jsx
<h2>À propos</h2>
<img src={photo} alt="Portrait de Marino" />
<button aria-label="Voir le projet">Détails</button>
```

## 3. Interpolation et pluriels

Utiliser les variables i18next, jamais la concaténation avec `+`.

```json
{
  "projects": {
    "moreTech_other": "+{{count}} technologies"
  }
}
```

```jsx
t('projects.moreTech', { count: extraTechCount })
t('contact.mailto.subject', { name })
```

Pour les pluriels, fournir les suffixes attendus (`_one`, `_other`, et si besoin
`_zero`, `_few`, `_many`). Le script de contrôle vérifie la cohérence.

## 4. Contenu dynamique (`src/data/*.js`)

Les fichiers `src/data/*.js` contiennent les données de secours en anglais.
Ils **ne sont pas** la source de vérité multilingue.

Toute donnée affichée doit être mappée dans `src/hooks/useLocalizedData.js` vers
une clé de traduction. Si vous ajoutez un projet, une expérience, une catégorie
de compétences ou un domaine d’expertise :

1. ajoutez l’entrée dans `src/data/...` (fallback anglais) ;
2. ajoutez l’entrée correspondante **au même index** dans les trois langues :
   - `projects.list.N.*` pour un projet ;
   - `projects.techProjects.N.*` pour un projet technique ;
   - `experience.entries.N.*` pour une expérience ;
   - `expertise.skillCategories.N.*` pour une catégorie ;
   - `expertise.depths.N.*` pour un domaine ;
3. respectez les champs attendus (`title`, `description`, `stack`, etc.) ;
4. lancez `npm run check:i18n`.

Un texte manquant ne casse pas le build, mais s’affiche en anglais : c’est un
**bug de localisation**. En développement, un avertissement explicite est émis
dans la console (`[i18n] Traduction manquante…`).

## 5. Appels API

Toujours utiliser `src/lib/apiClient.js`, jamais `axios` ou `fetch` directement
pour l’API interne.

```js
import apiClient from '@/lib/apiClient'

const { data } = await apiClient.post('/chat', payload)
```

Le client ajoute automatiquement l’en-tête `Accept-Language` et le met à jour
lorsque l’utilisateur change de langue. Ne pas contourner ce client.

Côté serveur Express (`server/index.js`), `Accept-Language` est déjà lu et
normalisé (`fr`, `en`, `es`, variantes régionales). Toute nouvelle route doit
conserver ce comportement et renvoyer le champ `language` si elle produit du
contenu localisé.

## 6. Changement de langue

- Le sélecteur est `src/components/ui/LanguageSwitcher.jsx`.
- `i18n.changeLanguage()` met à jour `<html lang>`, le titre, les métadonnées,
  `localStorage` et l’en-tête axios.
- **Ne pas recharger la page** et **ne pas refetch toutes les données** au
  changement de langue. Les composants abonnés à `useTranslation` se
  re-rendent seuls. Si un cache est introduit plus tard, invalider uniquement
  les requêtes réellement dépendantes de la langue.
- Ne pas ajouter une nouvelle bibliothèque i18n ni migrer vers des namespaces
  HTTP sans instruction explicite.

## 7. Ce qui ne se traduit pas

- Noms propres et marques : Marino ATOHOUN, BlackBenAI, AfriDataHub, Donumi,
  Storya, Évivi, Hypee, CosmoLAB Hub, Djeemm.
- Technologies : Django, DRF, React, PostgreSQL, Redis, Celery, Gemini, Groq,
  Docker, LLM, NLP.
- Chiffres, années, statistiques, identifiants techniques.
- Commandes et sorties de terminal (`python train.py`, noms de fichiers, etc.).
- URL, adresses e-mail, identifiants de réseaux sociaux.
- Le logo `MA.`.

En revanche, les **libellés qui entourent** ces éléments (titres de sections,
descriptions, boutons) doivent être traduits.

## 8. Qualité des traductions

- Traduire le sens, pas mot à mot.
- Conserver le ton du site : direct, personnel, ambitieux.
- Ne pas laisser de texte français dans `en.json` ou `es.json` (et inversement).
- Pour les slogans, CTA principaux ou formulations de marque sensibles,
  demander confirmation avant de figer une nouvelle formulation.
- Vérifier les accents, la ponctuation et les majuscules de chaque langue.

## 9. Commandes de validation

```bash
npm run check:i18n   # parité des clés + chaînes en dur + clés dynamiques
npm run lint         # 0 erreur attendue
npm run build        # le build lance check:i18n via prebuild
```

`check-i18n` doit sortir avec le code **0**. En cas d’échec :

- clé manquante → ajouter la clé dans les trois langues ;
- clé orpheline → supprimer la clé ou l’utiliser ;
- chaîne en dur → remplacer par `t('...')` ;
- clé dynamique sans correspondance → ajouter les entrées indexées attendues.

## 10. Détection automatique et CV multilingue

### 10.1 Détection de la langue

L’ordre de détection est défini dans `src/i18n/index.js` et ne doit pas être
modifié sans raison :

1. `?lang=fr|en|es` (lien partagé) ;
2. langue choisie manuellement, conservée dans `localStorage`
   (`portfolio_lng`) ;
3. langue du navigateur (`navigator.language`) ;
4. attribut `<html lang>`.

Les locales régionales sont normalisées : `en-US`, `en-GB` → `en` ;
`es-419`, `es-ES` → `es` ; `fr-FR`, `fr-CA` → `fr`. Toute langue non gérée
retombe sur `fr`. Utiliser `normalizeLanguage()` plutôt que de comparer
directement `i18n.language`, qui peut contenir une région.

### 10.2 CV dans la langue active

Trois PDF A4 sont disponibles :

```text
public/cv/cv-marino-atohoun-fr.pdf
public/cv/cv-marino-atohoun-en.pdf
public/cv/cv-marino-atohoun-es.pdf
```

Le bouton « Mon CV » du Hero ouvre dans un nouvel onglet le PDF de la langue
active (pas de téléchargement forcé). Ne jamais coder en dur un seul PDF :
utiliser `normalizeLanguage(i18n.language)`.

Dans `cv.html`, chaque carte projet (page 3) est un lien `<a>` vers le site du
projet : l’URL couvre toute la carte, le titre est suivi d’un `↗`. Les neuf
URLs doivent rester identiques dans les trois langues et se terminer par `/`.

Pour modifier le CV :

1. modifier `cv.html` (source française, design et photo) ;
2. mettre à jour les traductions `EN` et `ES` dans `scripts/build-cv.mjs` ;
3. lancer `npm run build:cv` (nécessite Google Chrome ou Chromium) ;
4. vérifier que chaque PDF fait **3 pages A4** et ne contient pas de texte
   français résiduel en EN/ES ;
5. committer les trois PDF.

Le script conserve la structure et les styles ; seules les lignes de texte sont
traduites. Pour l’espagnol, un ajustement d’impression (`zoom: 0.9`) évite un
débordement sur des pages supplémentaires.

## 11. Périmètre backend

Ce dépôt ne contient **pas** de backend Django/DRF. Le serveur est Express
(`server/index.js`, exposé via `api/index.js` sur Vercel). Le script
`backend/myapp/management/commands/check_i18n.py` n’est donc pas applicable.
Si un backend Django est ajouté un jour, créer ce script et documenter son
exécution avant de considérer la tâche terminée.

## 12. Definition of Done

Une tâche est terminée seulement si :

- [ ] aucun texte visible en dur n’a été ajouté ;
- [ ] chaque nouvelle clé existe dans `fr`, `en` et `es` ;
- [ ] les contenus dynamiques ajoutés ont leurs entrées indexées dans les trois langues ;
- [ ] `npm run check:i18n` retourne 0 ;
- [ ] `npm run lint` ne rapporte aucune erreur ;
- [ ] `npm run build` réussit ;
- [ ] la bascule FR / EN / ES a été vérifiée sur les zones modifiées ;
- [ ] si le CV a changé, les trois PDF ont été régénérés avec
  `npm run build:cv`, font 3 pages A4 et sont à jour dans `public/cv/`.

Documentation détaillée : [`docs/I18N.md`](docs/I18N.md).
Rapport de la mise en place : [`RAPPORT-I18N.md`](RAPPORT-I18N.md).
