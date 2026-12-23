<p align="center">
  <img src="assets/logo/steam-upgraded-512.png" alt="Logo de Steam Upgraded" width="112">
</p>

<h1 align="center">Steam Upgraded</h1>

<p align="center">
  <strong>Une nouvelle interface pour le client Steam, en mode bureau comme en Big Picture.</strong><br>
  Powered by <a href="https://steambrew.app/">Millennium</a> · Windows et Mac
</p>

<p align="center">
  <a href="https://upgraded.vena.city"><strong>upgraded.vena.city</strong></a><br>
  <a href="README.en.md">English</a> · <strong>Français</strong>
</p>

Steam Upgraded est un plugin pour Millennium qui remplace l'interface de Steam par une interface entièrement repensée, en français : bibliothèque, fiches de jeu, magasin, paramètres, téléchargements, contacts, Big Picture… Vos jeux, votre compte et vos réglages Steam ne changent pas : seul l'affichage change, et tout revient comme avant à la désinstallation.

> Projet indépendant, sans lien avec Valve. Steam est une marque de Valve Corporation.

![Bibliothèque](media/bureau-bibliotheque.jpg)

<!-- Liens permanents vers la dernière version : chaque publication doit joindre ces fichiers, avec ces noms exacts (Steam-Upgraded-Setup.exe, Steam-Upgraded-macOS.zip, com.venacity.steamupgraded.star, millennium-<étiquette>-macos-arm64.tar.gz). -->

## Télécharger

**Windows 10 et 11**, avec Steam installé :

- **[Télécharger l'installeur pour Windows](https://github.com/venaciteam/steam-upgraded/releases/latest/download/Steam-Upgraded-Setup.exe)** : il s'occupe de tout, Millennium compris. En cas de doute, c'est celui-ci.
- **[Télécharger le plugin seul](https://github.com/venaciteam/steam-upgraded/releases/latest/download/com.venacity.steamupgraded.star)** : si Millennium est déjà installé (voir [Installation manuelle](#installation)).

**Mac avec puce Apple** (M1 et plus récent, macOS 13.3 ou plus récent), avec Steam installé et ouvert une fois :

- **[Télécharger l'installeur pour Mac](https://github.com/venaciteam/steam-upgraded/releases/latest/download/Steam-Upgraded-macOS.zip)** : il installe Millennium, le plugin et l'app « Steam Upgraded », par laquelle vous ouvrez désormais Steam.

Le message du système au premier lancement et les étapes : voir [Installation](#installation). Toutes les versions : [publications](../../releases).

| Fiche d'un jeu | Magasin | Paramètres › Apparence |
| --- | --- | --- |
| ![Fiche d'un jeu](media/bureau-fiche.jpg) | ![Magasin](media/bureau-magasin.jpg) | ![Paramètres › Apparence](media/bureau-apparence.jpg) |

**En Big Picture**

| Accueil | Bibliothèque |
| --- | --- |
| ![Big Picture : accueil](media/bp-accueil.jpg) | ![Big Picture : bibliothèque](media/bp-bibliotheque.jpg) |
| **Fiche d'un jeu** | **Magasin** |
| ![Big Picture : fiche d'un jeu](media/bp-fiche.jpg) | ![Big Picture : magasin](media/bp-magasin.jpg) |

## Ce que fait Steam Upgraded

**En mode bureau**

- **Une seule barre en haut** : navigation, téléchargements, actualités, contacts et compte, au lieu des barres et menus empilés de Steam.
- **Bibliothèque** : vues prêtes à l'emploi (en cours, jamais lancés, installés, prêtés par la famille, plusieurs copies…), vos collections, les membres de votre Famille Steam, une rangée « Reprendre » et une grille de jaquettes qui s'agrandissent au survol.
- **Fiche de jeu** : bannière et logo, temps de jeu, succès, copies disponibles dans la famille (et choix de la copie utilisée), collections, contacts qui ont le jeu.
- **Magasin** : les promotions qui vous concernent, à commencer par celles de votre liste de souhaits, aux prix de votre pays ; toute votre liste de souhaits (filtres, tris, ajout au panier) et votre panier Steam (le paiement se fait sur la page de Steam).
- **Paramètres réunis** : ceux de Steam Upgraded et ceux de Steam dans une seule page.
- **Pages et fenêtres de Steam habillées** : téléchargements, menus, dialogues, propriétés, notifications, contacts et discussions, captures, bandes-son et lecteur de musique.
- **Transitions entre les pages** et ouverture animée, courtes, qui respectent le réglage « Animations réduites » du système.

**En Big Picture**

- Accueil, bibliothèque, fiches de jeu, magasin, page de vente, liste de souhaits et panier, succès, téléchargements, recherche, médias, bandes-son, contacts et discussions : des écrans pensés pour la manette, avec les boutons de votre manette (Xbox, PlayStation…).
- Les menus et écrans de Steam restés natifs (paramètres, propriétés, menu Steam, accès rapide, clavier virtuel) sont habillés aux mêmes couleurs.

**Personnalisation**

- Deux thèmes sombres : **Sombre** et **OLED** (noir absolu).
- Huit couleurs d'accent et six teintes de fond, toutes choisies pour rester lisibles.
- Coins en « squircle », halo lumineux sur l'accent, prise en charge du HDR.
- **Visuels SteamGridDB** : jaquette, bannière, logo, capsule large et icône au choix pour chaque jeu, avec votre propre clé SteamGridDB (gratuite).

## Quelques choix assumés

- **Rien n'est jamais posé sur une jaquette** : pas de badge ni de texte, les informations vont dessous ou dans la carte qui s'affiche au survol.
- **Thèmes sombres uniquement.**
- **Les pages web de Valve** (Communauté, profils, magasin complet) restent d'origine : les reprendre casserait à chaque mise à jour de Valve.
- **Aucun chiffre inventé** : quand une donnée n'existe pas (historique des prix, par exemple), elle n'est pas affichée.

## Installation

Il faut Steam, sur Windows 10 ou 11, ou sur un Mac avec puce Apple. L'installeur s'occupe du reste, Millennium compris.

### Windows

1. Téléchargez **[`Steam-Upgraded-Setup.exe`](https://github.com/venaciteam/steam-upgraded/releases/latest/download/Steam-Upgraded-Setup.exe)** (dernière version).
2. Lancez-le. L'installeur n'est pas signé : Windows SmartScreen peut afficher « Windows a protégé votre ordinateur ». Cliquez alors sur « Informations complémentaires », puis « Exécuter quand même ».
3. Suivez les écrans. L'installeur vérifie Steam et Millennium, installe Millennium si besoin dans la version testée avec Steam Upgraded (indiquée dans `millennium.lock.json`, téléchargée depuis ses publications officielles et vérifiée), installe le plugin, puis relance Steam. Steam doit être fermé pendant l'installation : l'installeur vous le demande s'il est ouvert.

En cas d'échec, tout ce qui a été modifié est remis en place.

### Mac

1. Téléchargez **[`Steam-Upgraded-macOS.zip`](https://github.com/venaciteam/steam-upgraded/releases/latest/download/Steam-Upgraded-macOS.zip)** (dernière version) et ouvrez-le : il contient « Installer Steam Upgraded ».
2. Ouvrez « Installer Steam Upgraded ». Il n'est pas signé par Apple : au premier lancement, macOS refuse de l'ouvrir. Allez alors dans **Réglages Système › Confidentialité et sécurité**, tout en bas, cliquez sur « Ouvrir quand même », puis confirmez. Il suffit de le faire une fois.
3. Suivez les écrans. L'installeur installe Millennium (la version testée avec Steam Upgraded, compilée pour Mac à partir de ses sources officielles et vérifiée), le plugin, et l'app **« Steam Upgraded »** dans le dossier Applications.
4. **Ouvrez désormais Steam avec l'app « Steam Upgraded »** : c'est elle qui charge Steam Upgraded (l'app Steam d'origine ouvre Steam sans). Mettez-la dans le Dock à la place de Steam. Elle ne modifie aucun fichier de Steam : les mises à jour de Steam n'y changent rien.

En cas d'échec, tout ce qui a été modifié est remis en place.

**Installation manuelle** (si Millennium est déjà installé) : copiez [`com.venacity.steamupgraded.star`](https://github.com/venaciteam/steam-upgraded/releases/latest/download/com.venacity.steamupgraded.star) (fourni dans chaque publication) dans le dossier des plugins de Millennium (`millennium\plugins` dans le dossier de Steam sous Windows), puis activez « Steam Upgraded » dans les réglages de Millennium.

## SteamGridDB (facultatif)

Pour choisir d'autres visuels pour vos jeux, il faut une clé API SteamGridDB, personnelle et gratuite :

1. Créez un compte sur [steamgriddb.com](https://www.steamgriddb.com/).
2. Dans votre profil, ouvrez **Préférences › API** et générez une clé.
3. Collez-la dans l'installeur, ou plus tard dans **Paramètres › SteamGridDB** de Steam Upgraded.

La clé reste sur votre ordinateur, dans la configuration de Millennium. Chaque personne utilise la sienne : le plugin n'en contient aucune.

## Mises à jour

Depuis la version 0.1.1, Steam Upgraded vérifie lui-même s'il existe une nouvelle version (au démarrage de Steam, puis régulièrement). Quand c'est le cas, une pastille apparaît sur l'onglet **Paramètres** : dans **Paramètres › Mises à jour**, lisez les nouveautés puis cliquez sur « Installer la mise à jour ». Le fichier est vérifié avant d'être installé, l'interface de Steam se recharge en quelques secondes, et vos réglages, votre clé SteamGridDB et vos visuels personnalisés sont conservés. Vous pouvez aussi ignorer une version, ou revenir à la précédente si une mise à jour pose problème.

**Millennium suit Steam Upgraded.** Chaque version de Steam Upgraded est testée avec une version précise de Millennium (`millennium.lock.json`), et les mises à jour automatiques de Millennium sont coupées : il ne change de version qu'avec Steam Upgraded. Quand une mise à jour demande une autre version de Millennium, elle l'installe en même temps (empreinte vérifiée), puis Steam redémarre.

Avec la version 0.1.0, ou pour réparer une installation : téléchargez le nouvel installeur et lancez-le, il propose « Mettre à jour vers » la nouvelle version.

## Désinstallation

- Depuis Steam : **Paramètres › Mises à jour › Désinstaller…** (vous pouvez garder vos réglages pour une réinstallation). Millennium reste installé.
- Ou depuis l'installeur : il propose « Désinstaller », avec l'option de retirer aussi Millennium s'il l'avait installé lui-même (sur Mac, l'app « Steam Upgraded » part avec lui).

Dans les deux cas, Steam retrouve son interface d'origine.

## Confidentialité

Steam Upgraded ne collecte rien et n'envoie rien à son auteur. Il n'a pas de serveur. Il contacte uniquement :

- **Steam** (magasin, prix, liste de souhaits, images des jeux), comme le client Steam lui-même ; l'éditeur d'un jeu peut aussi héberger ailleurs une image de ses actualités ;
- **SteamGridDB**, seulement si vous avez saisi une clé : pour la vérifier, puis quand vous cherchez des visuels ;
- **Google Fonts**, pour charger la police Manrope de l'interface ;
- **GitHub** : le plugin y cherche ses mises à jour (peu après le démarrage de Steam, toutes les six heures, et quand vous ouvrez **Paramètres › Mises à jour**) et les télécharge quand vous les installez, avec Millennium si besoin ; l'installeur y télécharge Millennium.

Vos réglages et les relevés de temps de jeu (qui servent au graphique de la fiche d'un jeu) restent sur votre ordinateur.

## Signaler un problème

Les bugs et les idées sont les bienvenus dans les [issues](../../issues) du dépôt (un compte GitHub est nécessaire, et une issue est publique). Indiquez votre système, la version de Steam Upgraded et celle de Millennium (**Paramètres › Mises à jour**), et les étapes pour reproduire le problème.

Sans compte GitHub, ou pour un message privé : contact@vena.city.

## Pour développer

Prérequis : [Millennium](https://github.com/SteamClientHomebrew/Millennium) dans la version de `millennium.lock.json`, [Bun](https://bun.sh/) ou Node.js, et Rust pour l'installeur.

```bash
bun install        # dépendances (et types de Millennium)
bun run build      # compile le plugin et l'installe dans le Steam local
```

Lancez Steam avec `-dev` pour avoir les outils de développement de l'interface sur `http://127.0.0.1:8080`. Rechargez l'interface après une compilation.

L'installeur (Tauri 2) se compile avec `bash installer/build.sh` et sort dans `installer/dist/` : `.exe` sous Windows, `Steam-Upgraded-macOS.zip` sur Mac. Millennium pour Mac se compile avec `bash millennium/build-macos.sh` (voir [`millennium/`](millennium/)). Le mode `--simulation [vierge|ancien|installe|sans-steam|erreur-reseau|steam-bloque]` travaille dans un faux dossier Steam, sans toucher au vrai.

Organisation du code :

| Dossier | Contenu |
| --- | --- |
| `frontend/core/` | réglages, thème (couleurs `--sp-*`), accès aux données de Steam, historique et redirections, transitions |
| `frontend/shell/` | barre du haut, téléchargements, contacts, lecteur de musique |
| `frontend/pages/` | pages du mode bureau |
| `frontend/bigpicture/` | écrans et habillage de Big Picture |
| `frontend/features/` | SteamGridDB, paramètres de Steam intégrés, musique, désinstallation… |
| `backend/` | backend Lua (magasin, SteamGridDB, visuels, désinstallation) |
| `installer/` | installeur Windows et Mac (Rust + HTML) |
| `millennium/` | Millennium pour Mac : correctifs et compilation |

## Licence

Steam Upgraded est un logiciel libre et gratuit, sous licence [GPL v3 ou ultérieure](LICENSE), avec une [exception](EXCEPTION.md) qui l'autorise à fonctionner dans le client Steam. © 2026 Venacity

Les versions publiées jusqu'à la 0.3.1 l'ont été sous licence MIT et le restent.

Steam Upgraded s'appuie sur [Millennium](https://github.com/SteamClientHomebrew/Millennium), Copyright (c) 2026 Project Millennium, licence MIT. Le dossier [`millennium/`](millennium/) contient la fabrication de Millennium pour Mac (son support macOS vient de la [PR #841](https://github.com/SteamClientHomebrew/Millennium/pull/841) par iFleey) et les correctifs qui s'y ajoutent, sous licence MIT eux aussi ([texte](millennium/LICENSE-Millennium.md)).
