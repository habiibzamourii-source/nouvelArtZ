## Nouveautés de la version 13

- Photo de profil : l'artisan la cadre dans un cercle (glisser, zoomer) avant de l'enregistrer.
- Avis des clients réservés au pack Pro : le gratuit ne peut ni demander ni recevoir d'avis, et ses étoiles ne s'affichent plus.
- Plus de « Supporter du CAB ». Le bloc sur le club reste sur l'accueil.
- Plus de section Produits : seulement les métiers. Les 13 produits de la version 12 sont retirés de la base, sauf ceux déjà utilisés.
- Téléphone : barre du bas avec le bouton Urgence au centre, bouton retour, menu de l'espace artisan en tuiles, fenêtres qui montent du bas, transitions entre les pages, bouton « Installer l'application ».
- Tableaux de bord : chiffres animés, ligne « prochaine chose à faire », vues des 30 derniers jours pour les Pro.
- Après la mise à jour du site, relancez `supabase/installation.sql` une fois dans le SQL Editor.

## Nouveautés de la version 12

- Accueil : une seule carte par prestataire Pro. Le service affiché est tiré au hasard, puis il change tout seul toutes les 4 secondes.
- Produits : la table `metiers` reçoit une colonne `genre` (`metier` ou `produit`) et 13 premiers produits. Modifiez-les ou supprimez-les dans Supabase > Table Editor.
- Un seul bouton « Publier une urgence ». Les anciennes pages « J’ai une urgence » et « Publier ma demande » n’existent plus dans le menu.
- Connexion plus simple, et nouveaux tableaux de bord pour le client, l’artisan Gratuit et l’artisan Pro.
- Après la mise à jour du site, relancez `supabase/installation.sql` une fois dans le SQL Editor.

# ArtizPro.tn, Bizerte

## Installer ou mettre à jour

1. Remplacez les fichiers du site par ceux de ce dossier.
2. Supabase > SQL Editor : collez et exécutez `supabase/installation.sql`. Les comptes et les projets existants sont conservés.

## Activer les notifications

1. Supabase > Edge Functions > créez une fonction depuis l'éditeur, nommée exactement `alerter`.
2. Effacez le code proposé, collez tout `supabase/functions/alerter/index.ts`, puis déployez.
3. SQL Editor : exécutez `supabase/alertes-automatiques.sql` (envoi chaque minute, pour les artisans gratuits après 30 minutes).
4. Chaque artisan ouvre « Mon espace » et touche « Activer les alertes ».

Le site doit être en https (ou sur localhost pour vos essais). Sur iPhone, il faut d'abord ajouter le site à l'écran d'accueil.

## Gérer le site (SQL Editor)

    select creer_ids_payes(5);                               -- 5 nouveaux ID Payé
    select activer_pro('25123456', 2);                       -- Pro pour 2 mois, sans ID
    select changer_mot_de_passe('25123456', 'nouveau-mdp');  -- mot de passe oublié
    select suspendre('25123456', 'Faux avis');               -- cacher un compte, avec le motif
    select retablir('25123456');                             -- le remettre en ligne

Dans Table Editor :

- `signalements` : les problèmes signalés. Cochez `traite` quand c'est réglé.
- `avis` : cochez `masque` pour retirer un faux avis.
- `besoins` : cochez `masque` pour retirer une demande abusive.

## Qui peut faire quoi

- Sans compte : chercher et appeler un artisan, donner un avis avec le lien reçu.
- Client : publie des urgences et des demandes, et les suit dans son espace (table `clients`).
- Un artisan répond aux demandes, il n'en publie pas. Un client peut devenir artisan : ses demandes en cours sont alors supprimées.
- Artisan Gratuit : 3 services. Voit les demandes normales après 24 h et les urgentes après 30 minutes.
- Artisan Pro (29 DT par mois) : services illimités, demandes tout de suite, en tête de la recherche et sur l'accueil.

Le tableau complet est sur la page `aide.html`. Les délais sont dans `installation.sql` (fonction `ouverture`).

## Vie d'une demande

1. Publiée par un client, avec un délai, un budget et jusqu'à 3 photos.
2. Jusqu'à 5 artisans du métier répondent avec un prix et un moment (table `reponses`).
3. Le client choisit un artisan. Les autres ne voient plus la demande ni le numéro.
4. Le travail est fini : le client laisse un avis. Les photos sont effacées et l'artisan ne voit plus le numéro.

## Bon à savoir

- Le site couvre seulement la ville de Bizerte (fonction `ville_valide` dans `installation.sql`).
- Photo de l'accueil : remplacez `images/bizerte.jpg`, idéalement 2000 pixels de large.
- Traductions arabes : `js/langue.js`.
- Le parrain gagne un mois quand son filleul utilise son premier ID Payé, pas à l'inscription. Sinon de faux comptes donneraient du Pro gratuit.
- « Disponible maintenant » s'éteint après 8 heures.
- Les demandes publiées avant les comptes clients n'ont pas de propriétaire : supprimez-les dans la table `besoins` (colonne `compte_id` vide).
- Une demande de client reste en ligne 30 jours, puis elle est effacée après 60 jours.
- Les numéros ne sont pas vérifiés.
