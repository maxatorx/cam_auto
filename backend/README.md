# Backend CAM AUTO

API REST native PHP avec PDO et MySQL. Le frontend reste autonome et aucune donnée de démonstration n’est injectée par les migrations. PHP natif suffit ici pour les routes et transactions nécessaires. PHPMailer prend en charge le protocole SMTP et les en-têtes.

## Points relevés dans le frontend

| Zone | Contrat à préserver |
|---|---|
| Catalogue et fiches | `VehicleProfile` est commun aux deux modes. Les catalogues utilisent une projection commerciale distincte, des slugs et des paramètres `categorie`, `sort`, `page`. Les listes locales publient aussi des facettes et les modèles par marque. |
| Vente | La projection historique fusionne les identifiants du véhicule et de la vente. L’API sépare ces identifiants. Le contexte d’achat doit transmettre l’identifiant d’offre lors du raccordement. |
| Location | Les tarifs portent leur unité et le budget du catalogue porte sur le tarif journalier. Les dates correspondent uniquement aux souhaits de la personne. |
| Contact | Le formulaire actuel peut joindre un contexte de vente ou de location. L’API accepte ces deux contextes et range automatiquement une demande de location dans la file correspondante. |
| Dépôt et recherche | Le dépôt utilise des fichiers multipart et des champs dépendants de la catégorie. La recherche envoie du JSON structuré avec critères, budget et liens facultatifs. |
| Médias et langues | Les données locales supposent des chemins statiques `/assets/`. Les photos administrées passent par l’API. Adapter le type de chemin du frontend lors du raccordement. L’API utilise les codes de contenu `fr` et `pt-PT` et normalise la langue des demandes en `fr-FR` ou `pt-PT`. |

## Installation locale

1. Prévoir PHP 8.3 ou ultérieur avec PDO MySQL, Fileinfo, sessions, et OpenSSL pour SMTP. GD avec JPEG, PNG et WebP est requis pour ajouter ou remplacer une photo publique. En production, choisir une version de PHP maintenue et proposée par l’offre retenue, de préférence PHP 8.5 si disponible.
2. Créer une base vierge dédiée avec MySQL 8+, en utf8mb4. Pour les essais locaux, MariaDB 11.4 a également été utilisé.
3. Copier backend/.env.example vers backend/.env, ou injecter les mêmes variables dans l’environnement serveur. Mettre les valeurs contenant des points-virgules entre guillemets dans le fichier INI. Générer APP_KEY avec une source cryptographique, par exemple `php -r "echo bin2hex(random_bytes(32)), PHP_EOL;"`. Régler APP_ORIGIN sur l’origine exacte, sans slash final.
4. Exécuter `composer install --working-dir=backend --no-dev` et `php backend/bin/console.php migrate`.
5. Exécuter `php backend/bin/console.php admin:create adresse@example.test` et fournir le mot de passe sur l’entrée standard. Le terminal peut afficher la saisie. Utiliser une source protégée pour l'entrée standard en production. Aucun compte n’est créé par les migrations.
6. Lancer `php -S 127.0.0.1:8080 -t backend/public backend/public/index.php` pour le développement local. Ouvrir `/api/v1/categories` pour vérifier la réécriture locale.

Le contrat complet des chemins est dans [OpenAPI](docs/openapi.json). Le backend fournit les alias de formulaires `/contact`, `/consignment` et `/vehicle-search` sous `/api/v1`. À l’étape d’intégration, utiliser `VITE_API_BASE_URL=/api/v1` et activer les formulaires après essais sur l’origine finale. Le frontend de cette étape conserve ses réglages et ses données temporaires.

## Données et contrat

- `vehicles` contient les caractéristiques intrinsèques et les dates d’archivage ou de vente. `vehicle_categories` fournit quatre codes stables. `vehicle_translations` associe des textes, groupes d’équipements et métadonnées éditoriales à une langue. L’API renvoie les traductions disponibles par code. Le frontend peut utiliser la version demandée, puis le français, puis le portugais si nécessaire.
- `sale_offers` et `rental_offers` sont indépendantes. Les montants utilisent DECIMAL et les unités de location figurent dans `rental_rates`. Les identifiants sont retournés sous forme de chaînes. Le prix sur demande a une valeur nulle. L’absence de grille de location équivaut à un tarif sur demande.
- Les mêmes véhicules peuvent être proposés en vente et en location simultanément. Une seule offre active par véhicule et par mode est admise. La mise en vente est possible depuis le brouillon. Une vente met en pause la location et interdit toute nouvelle publication pour ce véhicule, même après archivage de l’offre vendue. L’archivage du véhicule masque toutes ses offres publiques et leurs images.
- `vehicle_media` contient les métadonnées des images. L’ordre croissant détermine la photo principale. Le contenu binaire reste hors du répertoire web, même pour les images publiées. Un GET public n’est autorisé que si une offre consultable référence le véhicule. L’administration interne peut ajouter, lister via la fiche, réordonner, remplacer et supprimer les photos.
- `requests` conserve les coordonnées, le type, les dates, les montants recherchés et les liens commerciaux. Les données secondaires sont validées par formulaire puis encodées séparément. `request_files` associe les fichiers privés. Une demande ne crée jamais de véhicule, de commande ou de réservation.
- Une réponse JSON comprend `ok`, `data` et `requestId`. Les listes ajoutent `meta`. Les erreurs comprennent `error.code` et `error.fields`. Exemple de validation : `{"ok":false,"error":{"code":"validation_failed","fields":{"email":"invalid_value"}},"requestId":"…"}`. Les messages d’erreur doivent être traduits côté client à partir de ces codes stables.
- Les résultats publics renvoient `{vehicle, offer}` afin que le frontend puisse adapter séparément ses modèles de vente et location. Les filtres acceptent `categorie`, `q`, les valeurs métier du catalogue et un tri validé en liste blanche. Comme dans le catalogue React, le budget de location s’applique au tarif journalier renseigné. Les autres unités restent affichables dans la fiche. `meta.total`, les facettes de catégorie, les modèles par marque et l’indicateur de présence de tarifs proviennent de la base.
- Les pages administratives utilisent un cookie de session et renvoient un jeton CSRF par `auth/login` ou `auth/me`. Envoyer ce dernier dans `X-CSRF-Token` lors des modifications. L’administrateur actif est revérifié côté serveur. Les terminaisons GET de fichiers renvoient un binaire, les suppressions réussies une réponse 204.
- Les formulaires acceptent un champ facultatif `website` à laisser vide. La preuve facultative de lecture n’est conservée que si `privacyAcknowledged=true` et qu’une version de notice est configurée. Elle ne sert pas de consentement marketing.

### Champs conditionnels

Le dépôt-vente reçoit `inquiry` sous forme de JSON multipart, et les champs fichiers `photos[]` et `documents[]`. Le modèle de dépôt reprend le kilométrage pour les véhicules routiers, les heures pour les engins et les coordonnées de l’entreprise pour les professionnels. Le serveur limite les photos à 8 × 8 Mio, les PDF à 3 × 5 Mio et le total à 32 Mio.

La recherche personnalisée accepte `make` et `model` partout. Les automobiles acceptent `yearMin, yearMax, distance, trim, body, fuel, engine, gearbox, power, color, equipment`. Les utilitaires acceptent `yearMin, yearMax, distance, engine, volume, payload, dimensions, seats`. Les poids lourds acceptent `yearMin, yearMax, distance, axles, grossWeight, euro, power, body, equipment`. Les engins acceptent `yearMin, yearMax, hours, weight, power, lifting, accessories, equipment`. Les liens de référence sont de simples URL HTTP(S), sans récupération automatique.

## Stockage, notifications et exploitation

Régler STORAGE_DIR vers un emplacement privé accessible en écriture. Les photos de véhicules et, si GD est disponible, les photos de prospects sont réencodées en WebP sans leurs métadonnées d’origine et réduites à PHOTO_OUTPUT_EDGE au maximum. Les PDF et photos de prospects sont conservés comme pièces privées, les PDF sont servis en téléchargement forcé. La vérification MIME ne prouve pas qu’un document est inoffensif ou approprié au traitement. Il reste à définir les pièces utiles et, si nécessaire, la politique d’analyse antivirus.

L’enregistrement de la demande et de l’entrée de file SMTP est atomique. `php backend/bin/console.php notifications:send` traite un lot et espace les nouvelles tentatives en cas d’erreur. Les identifiants SMTP et l’adresse du destinataire restent exclusivement côté serveur. Après dix échecs, l’entrée reste consultable en SQL pour diagnostic. Le processus n’offre pas une garantie d’envoi exactement une fois en cas d’interruption entre l’envoi SMTP et sa confirmation SQL.

Programmer `php backend/bin/console.php cleanup` pour purger les compteurs expirés et les fichiers orphelins âgés de plus d’un jour. `RETENTION_DAYS=0` désactive la suppression automatique jusqu’à validation de la durée. L’API permet de retrouver une demande par e-mail ou identifiant et de la supprimer, pièces incluses. Confirmer les finalités, bases légales, destinataires, durées et modalités d’exercice des droits avant mise en production.

Les migrations versionnées sont contrôlées par somme SHA-256 et protégées par un verrou MySQL. Sauvegarder la base et le stockage privé avant toute migration. MySQL valide implicitement les DDL. Si une migration échoue au milieu, inspecter les opérations déjà appliquées sur une copie de la base avant reprise. Restaurer ensemble l’export SQL, les pièces, les photos et la configuration adaptée. Ne pas réutiliser les anciennes sessions après restauration.

## Déploiement OVH à vérifier

Construire Vite en fichiers statiques. Configurer Apache pour router `/api/v1/*` vers `backend/public/index.php` avant la réécriture SPA. Le répertoire `backend/src`, Composer, l’environnement et le stockage privé doivent être hors du document root. Une disposition possible place le front controller dans le répertoire web sous `/api` et charge un bootstrap privé via un chemin absolu adapté à l’hôte. Vérifier la réécriture, la version exacte du moteur de base, les extensions, la mémoire pour la conversion d’images, les limites PHP et Apache, SSH ou Composer, les tâches planifiées et les connexions SMTP sortantes. Configurer TLS et HSTS au niveau de l’hôte après validation de HTTPS. Aucune configuration de production n’a été appliquée ici.

## Tests

`php backend/tests/validation.php` teste les règles sans connexion à une base. `node backend/tests/http.mjs` utilise une API locale et exige `TEST_API_ORIGIN`, `TEST_ADMIN_PASSWORD` ainsi qu’un administrateur de test. Utiliser une base et un stockage jetables, jamais les données de CAM AUTO. `TEST_SESSION_EXPIRY_SECONDS` et `TEST_LOGIN_RATE_LIMIT` activent les scénarios correspondants avec les mêmes valeurs côté serveur.

Les essais locaux ne remplacent pas une validation sur la version MySQL d’OVH et avec la configuration HTTP réelle. Les variantes d’image, la publication de documents techniques publics, les intégrations externes et la connexion complète de React restent des étapes distinctes.
