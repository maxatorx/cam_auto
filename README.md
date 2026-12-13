# CAM AUTO

Site bilingue de CAM AUTO, avec les catalogues de vente et de location, le dépôt-vente, la recherche personnalisée et le contact. Le site public utilise React, TypeScript strict, Vite et Tailwind CSS. Les traductions sont disponibles en français et en portugais du Portugal.

Le backend PHP/MySQL fournit les catalogues, l’enregistrement des demandes et l’API d’administration. Sa mise en service et son raccordement au frontend sont indépendants du build Vite. Consulter la [documentation du backend](backend/README.md) et le [contrat OpenAPI](backend/docs/openapi.json).

## Démarrage

Utiliser Node.js 22.12+ (branche 22) ou 24+ pour installer et compiler localement.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Sous PowerShell, utiliser `npm.cmd` si la politique d’exécution bloque `npm.ps1`. Le build inclut la vérification TypeScript. `npm run preview` sert la compilation localement avec Vite. Les règles Apache s’exécutent sur Apache.

## Builds de déploiement

| Destination | Commande | Contenu à transférer |
| --- | --- | --- |
| Plesk, sous `/camauto/` | `npm run build:plesk` | `dist-plesk/` dans `httpdocs/camauto/` |
| OVH, à la racine du domaine | `npm run build` | `dist/` dans le dossier web du domaine |

Transférer le **contenu** du dossier de build, y compris le fichier caché `.htaccess`. Le build Plesk peut être vérifié localement avec `npm run preview -- --mode plesk`, puis en ouvrant l’URL affichée sous `/camauto/`.

Les deux builds servent le frontend statique. La configuration privée de PHP, les dépendances serveur, la base de données et les pièces reçues par les formulaires suivent la procédure du [backend](backend/README.md).

## Architecture

- `src/App.tsx` assemble le layout et les routes React Router. Les pages secondaires sont chargées à la demande.
- `src/routes/paths.ts` centralise les chemins, leurs équivalences linguistiques et la hiérarchie. `src/routes/metadata.ts` fournit les métadonnées utilisées par Vite et le navigateur.
- `src/components/` contient le layout, les navigations et les composants d’interface. `src/pages/` regroupe les pages par activité.
- `src/constants/vehicleCategories.ts` définit les identifiants typés des quatre catégories. Les libellés se trouvent dans `src/locales/`.
- `src/styles/global.css` centralise les variables CSS de la palette provisoire, de la typographie et des espacements. Les médias et le futur logo officiel ont leurs dossiers dans `public/assets/`.

## Design System

En développement, ouvrir `/design-system` pour voir les tokens, la typographie et les composants sur des exemples fictifs. L’entrée et ses exemples sont éliminés du build de production.

Les couleurs, tailles, espacements et transitions sont définis dans `src/styles/tokens.css`. Les couleurs sémantiques sont également exposées aux utilitaires Tailwind. `global.css` couvre la structure publique et `components.css` les primitives partagées. Instrument Sans est hébergée localement au format WOFF2 variable. Les composants de formulaires restent des contrôles natifs. Les composants de catalogue acceptent les identifiants de catégories existants.

## Médias

Les quatre pictogrammes de catégories sont des dessins vectoriels originaux dans `src/components/vehicles/categoryIcons.tsx`. Aucun fichier de marque, photographie ou pictogramme tiers n’a été repris pour ces silhouettes.

La galerie véhicules de l’accueil utilise les quatre WebP de `public/assets/images/categories/`. Préparer une photo de 1600 px de large et, si souhaité, une version de 800 px avec le suffixe `-800.webp`. Le cadrage se règle par catégorie dans `homeVehicleMedia` avec les points focaux `wide` et `compact`. Placer de préférence le véhicule vers la droite en grand écran et laisser respirer le bas pour les textes. Les descriptions alternatives sont dans les traductions sous `homepage.categories.alt`.

Les chemins sont déclarés dans `src/config/media.ts`. Déposer la vidéo d’accueil dans `public/assets/videos/hero.mp4`, l’affiche statique facultative dans `public/assets/images/hero.webp`, la photo d’activité dans `public/assets/images/cam-auto-activite.webp` et les quatre photos dans `public/assets/images/categories/`. Les logos WebP publics sont dans `public/assets/logos/` et les trois JPEG sources sont archivés dans `assets-sources/cam-auto/`, hors du dossier publié.

Vite vérifie la présence des fichiers déclarés au démarrage et à la compilation. Après un dépôt, relancer le serveur de développement ou reconstruire `dist/`. Pour l’accueil, utiliser un MP4 H.264 court et compressé, sans piste audio, avec les métadonnées en tête de fichier. Une version verticale peut être ajoutée dans `public/assets/videos/hero-mobile.mp4`. Une seule version est chargée selon la largeur. L’objet `homeHeroMedia` dans `src/config/media.ts` regroupe le cadrage, le seuil mobile et les opacités du voile. La vidéo se met en pause hors écran. Le poster WebP, ou le fond uni si le poster est absent, reste affiché par défaut avec la réduction des animations ou lorsque le navigateur signale une connexion 2G ou l’économie de données. Le bouton de lecture permet alors de lancer la vidéo à la demande. Les liens de catégories transmettent le paramètre `categorie` à la route de vente existante.

## Routes

| Français | Portugais (Portugal) |
| --- | --- |
| `/` | `/pt` |
| `/vente` | `/pt/venda` |
| `/vente/:slug` | `/pt/venda/:slug` |
| `/location` | `/pt/aluguer` |
| `/location/:slug` | `/pt/aluguer/:slug` |
| `/depot-vente` | `/pt/venda-a-consignacao` |
| `/recherche-personnalisee` | `/pt/pesquisa-personalizada` |
| `/contact` | `/pt/contacto` |
| `/mentions-legales` | `/pt/aviso-legal` |
| `/politique-de-confidentialite` | `/pt/politica-de-privacidade` |
| `/404` | `/pt/404` |

L’URL détermine la langue des pages connues, y compris après actualisation et lors d’un accès depuis un lien partagé. À l’arrivée sur la racine `/`, la préférence enregistrée s’applique, sauf indication explicite comme `/?lang=fr-FR`. Le sélecteur conserve la page, le slug, les paramètres de requête, l’ancre et le contexte de retour d’une fiche. L’attribut HTML `lang` et les variantes `hreflang` utilisent `fr-FR` et `pt-PT`.

Les drapeaux SVG sont servis depuis `public/assets/flags/`. Les fichiers 3:2 proviennent de [country-flags](https://github.com/hampusborgos/country-flags).

Les entrées HTML compilées comportent les titres et descriptions localisés. Renseigner `VITE_SITE_URL` avec l’origine HTTPS publique pour générer les liens canoniques et les variantes `hreflang`. Le corps des pages est rendu par React dans le navigateur. Les fiches provisoires et la 404 portent `noindex`.

## Catalogue d’achat-revente

Les routes publiques restent `/vente` et `/pt/venda`. Les URLs filtrées transmettent par exemple `?categorie=cars&make=Audi&priceMax=30000&sort=priceAsc&page=2`. La configuration des critères est dans `src/catalogue/filters.ts`, les véhicules sont typés dans `src/types/vehicle.ts` et la source de données est isolée dans `src/services/salesCatalogue.ts`.

Le serveur local et les builds publics utilisent `src/catalogue/inventory.ts`. Seul le mode explicite `--mode demo` charge les exemples fictifs de vente et de location.

Pour publier, compléter la fiche (description fr et pt-PT, année, specifications, prix ou priceBasis, status, publishedAt et updatedAt). Préparer les photos officielles hors de public, puis installer les WebP optimisés dans `public/assets/images/vehicles/<slug>/` à la publication. Renseigner src (grand format), preview (version légère pour cartes et miniatures) et alt bilingue. Utiliser des chemins commençant par /assets/ et placer la couverture en premier. Passer publication à published après validation. Vite exclut les brouillons et contrôle la présence des photos. Le canal consignment alimente aussi la page de dépôt-vente pour les véhicules disponibles ou réservés.

Pour l’intégration PHP, le service doit envoyer la requête normalisée et recevoir une seule page, son total, le nombre de pages, les facettes de la catégorie et les modèles par marque. L’adaptateur doit valider et mapper les réponses au contrat TypeScript. Les combinaisons filtrées reçoivent `noindex` dans React et via `X-Robots-Tag` sur Apache lorsque `mod_headers` est actif. Le catalogue racine conserve ses URLs canoniques et variantes linguistiques si `VITE_SITE_URL` est renseignée. Les annonces définitives pourront être prérendues ou servies avec leur HTML et inscrites au sitemap quand des véhicules réels seront publiés.

## Catalogue et demandes de location

Les routes `/location`, `/pt/aluguer` et leurs fiches réemploient les composants de catalogue, de détail et de contact. `VehicleProfile` porte les données physiques partagées. `SaleOffer` et `RentalOffer` isolent les informations commerciales. Les catégories de location se règlent dans `src/config/rental.ts`. Les adaptateurs dans `src/services/rentalCatalogue.ts` sont les points d’intégration de la liste paginée et du détail PHP.

Le budget et les tris de prix en location comparent les tarifs journaliers renseignés. Les tarifs hebdomadaires et mensuels restent indépendants.

Le formulaire transmet un champ `rental` avec `offerId`, `vehicleId`, `reference`, `slug`, `startDate`, `endDate`, `customerType` et `additionalInformation` selon le contexte. Les dates sont civiles, au format `YYYY-MM-DD`. La date de départ est comparée à aujourd’hui dans le fuseau Europe/Paris. Lorsqu’une durée minimale est renseignée, le nombre de jours calendaires est calculé en incluant les deux dates. Le serveur devra retrouver les modalités et revalider la demande. L’accusé d’envoi confirme la transmission du message. La disponibilité reste à confirmer par CAM AUTO.

Les règles SEO des fiches de vente s’appliquent également aux offres de location. La disponibilité n’est pas inférée du statut de publication et les offres fictives ne produisent aucune donnée structurée.

## Fiches de vente

Les fiches publiques utilisent `/vente/:slug` et `/pt/venda/:slug`. Le catalogue transmet sa recherche dans l’état de navigation afin que les liens de retour retrouvent les filtres, le tri et la page. L’adaptateur `src/services/saleVehicle.ts` devra mapper la réponse de la future API vers une fiche publique et ses suggestions. Il distingue les annonces introuvables des erreurs de récupération. Les PDF éventuels doivent provenir exclusivement d’une sélection de documents autorisés à la publication sous `/assets/documents/`. Les documents privés sont conservés hors de `public/`.

Les demandes issues d’une fiche transmettent également `vehicle: { id, reference, slug, title, intent }`. Le serveur devra vérifier l’identifiant et retrouver lui-même les données de l’annonce. Les fiches de démonstration présentent uniquement un aperçu du brouillon et n’appellent pas l’API de contact.

Le dépôt Apache actuel sert un document HTML générique pour les routes de détail. Après chargement, React met à jour le titre et la description. Les fiches fictives et introuvables portent `noindex`. Les fiches réelles disposeront de liens canoniques, d’Open Graph et de Schema.org quand `VITE_SITE_URL` sera renseignée. Pour que ces métadonnées soient accessibles aux robots qui n’exécutent pas JavaScript, et pour retourner un vrai statut HTTP 404 à une adresse inexistante, générer les entrées HTML par annonce ou les servir via PHP sur OVH. Le sitemap devra inclure uniquement les URLs d’annonces réelles à indexer.

## Envoi du formulaire de contact

Par défaut, le formulaire prépare un brouillon local dont le texte peut être copié. Le téléphone reste disponible en cas d’envoi indisponible. Pour activer l’envoi direct, renseigner `VITE_CONTACT_API_ENABLED=true` au build après avoir relié `POST /api/contact` au service PHP. Le client envoie un JSON contenant `firstName`, `lastName`, `email`, `phone`, `company`, `service`, `subject`, `message` et `language`. La réponse attendue après envoi effectif est un statut HTTP 2xx avec `{"ok":true}`. Les autres réponses conservent la saisie et signalent que l’envoi reste à confirmer.

Le futur serveur doit lire le destinataire dans une variable d’environnement serveur ou dans une configuration PHP privée hors de la racine publique. Il ne doit pas l’inclure dans les réponses API. Prévoir une limite de requêtes avec réponse 429, un champ leurre hors de la navigation clavier et des technologies d’assistance, une validation stricte des champs et une limite de taille. Utiliser une bibliothèque SMTP et garder les en-têtes sous contrôle serveur. Valider notamment l’adresse Reply-To et rejeter CR/LF dans toute valeur utilisée dans un en-tête. En cas d’abus persistant, Cloudflare Turnstile peut compléter ces mesures avec validation du jeton côté serveur.

Le footer et la page Contact utilisent les PNG transparents `public/assets/contact-email-*.png`. Le texte public de `public/assets/legal-contact.txt` est réservé aux mentions légales FR/PT. Cette publication et la lecture des PNG par OCR restent possibles.

Avant activation, valider les entrées côté serveur, limiter les soumissions et compléter la politique de confidentialité à partir du traitement effectivement mis en place.

## Demandes de dépôt-vente

Le formulaire bilingue conserve le brouillon et les pièces jointes en mémoire pendant le changement de langue. Le rechargement de la page efface le brouillon. Le visuel peut être ajouté à `public/assets/images/depot-vente.webp` avant compilation.

L’envoi reste désactivé tant que `VITE_CONSIGNMENT_API_ENABLED` est à `false`. Le futur point d’entrée `POST /api/consignment` reçoit un formulaire multipart avec un champ JSON `inquiry` (`vehicle`, `owner`, `notes` et `language`) et les fichiers `photos[]` et `documents[]`. Le champ facultatif `vehicle.equipmentType` concerne uniquement les engins de travaux publics. Le client confirme uniquement une réponse HTTP 2xx avec `{"ok":true}`.

Les limites frontend sont définies dans `src/config/consignment.ts`. À l’intégration PHP, appliquer les limites de requête et de fichiers côté serveur, vérifier le contenu et le MIME réel, renommer les fichiers et stocker les pièces hors de la racine publique avec des accès restreints et une durée de conservation définie. Les images HEIC doivent être converties en JPEG avant sélection.

## Demandes de recherche personnalisée

Les routes `/recherche-personnalisee` et `/pt/pesquisa-personalizada` acceptent un paramètre `category` pour présélectionner un univers. Le brouillon reste en mémoire pendant la navigation entre les étapes et lors d’un changement de langue.

Activer `VITE_VEHICLE_SEARCH_API_ENABLED=true` au build après avoir relié `POST /api/vehicle-search` au serveur. Le point d’entrée accepte le JSON décrit par `VehicleSearchInquiry` dans `src/types/vehicleSearch.ts`. Les montants sont transmis en euros et les références sous forme de chaînes HTTP(S), à conserver comme références textuelles. Le serveur valide les données et génère l’identifiant, la date de création et le statut initial. Une réponse HTTP 2xx avec `{"ok":true}` confirme la réception. Les erreurs 400 et 422 sont présentées comme des erreurs de validation.

Le visuel principal peut être ajouté à `public/assets/images/recherche-personnalisee.webp` avant compilation.

## Déploiement OVH

1. Créer un fichier local `.env.local` à partir de `.env.example` et définir les valeurs publiques avant compilation.
2. Exécuter `npm run build` et transférer le **contenu** de `dist/`, y compris `.htaccess`, dans le dossier OVH associé au domaine. La configuration suppose un déploiement à la racine du domaine.
3. Vérifier sur l’hébergement les accès directs aux deux langues, aux fiches et à une adresse inconnue. Apache utilise `mod_rewrite` pour servir les entrées HTML localisées et `ErrorDocument` pour les chemins inconnus.

Node.js sert uniquement à la compilation et au développement. Apache peut servir PHP sous `/api/` indépendamment du frontend. La configuration publique `VITE_API_BASE_URL` vaut `/api/` par défaut. Les variables `VITE_*` sont lisibles par les visiteurs. Les identifiants MySQL et autres secrets appartiennent à la future configuration PHP côté serveur.

L’espace `/admin/` est réservé hors du routage public. Son intégration future pourra utiliser un point d’entrée dédié et des contrôles d’accès côté serveur sur chaque opération d’administration.
