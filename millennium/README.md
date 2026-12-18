# Millennium pour macOS

[Millennium](https://github.com/SteamClientHomebrew/Millennium) ne publie pas encore de version pour Mac. Ce dossier permet de compiler celle qu'utilise Steam Upgraded sur macOS (Apple Silicon, macOS 13.3 ou plus récent), à partir des sources officielles.

- **Source** : le commit [`44e655b2`](https://github.com/SteamClientHomebrew/Millennium/commit/44e655b2958a080d35ace18fd1ff584a2c73fde2) de la branche `next` de Millennium (18 décembre 2026), figé dans `build-macos.sh`. Il contient le support macOS proposé par iFleey ([PR #841](https://github.com/SteamClientHomebrew/Millennium/pull/841)) et s'annonce en `v3.7.0`, la version de `../millennium.lock.json` (le script le vérifie). L'étiquette officielle `v3.7.0` ne suffit pas : sur Mac, elle ne donne pas accès aux pièces internes de Steam depuis que Steam livre son interface en modules ES.
- `patches/` : nos correctifs. `0001` : Millennium est ajouté à Steam au moment de son ouverture, et non dans un Steam déjà ouvert, ce qui demanderait une autorisation de macOS avec mot de passe. Quand Steam redémarre de lui-même, il se rouvre par l'app « Steam Upgraded » (sinon il confie son dossier au Finder et ne revient pas). `0002` : dépendances inutiles désactivées.
- `lanceur/` : le programme de l'app « Steam Upgraded », qui ouvre Steam avec Millennium. Aucun fichier de Steam n'est modifié.
- `build-macos.sh` : récupère la source, applique les correctifs, compile et produit `dist/millennium-<étiquette>-macos-arm64.tar.gz` et son empreinte SHA-256. Les chemins de la machine qui compile (dossier personnel, dossier de compilation) sont retirés des fichiers compilés : ils deviennent `/home` et `/build`. L'archive n'est produite que si ses fichiers ne chargent aucune bibliothèque hors de macOS (OpenSSL, zstd et lzma sont liés en statique) et ne demandent pas un macOS plus récent que la cible. Elle est jointe aux publications de Steam Upgraded ; elle n'est jamais ajoutée au dépôt.

```bash
brew install cmake ninja openssl@3 zstd xz oven-sh/bun/bun
bash millennium/build-macos.sh
```

Il faut aussi les outils de ligne de commande de Xcode et Rust.

La compilation n'est ni signée ni notarisée par Apple : macOS demande une autorisation au premier lancement.

## Licence

Millennium : Copyright (c) 2026 Project Millennium, licence MIT ([texte complet](LICENSE-Millennium.md)). Les correctifs de `patches/` sont distribués sous la même licence. Chaque archive produite contient `LICENSE.md` (licence de Millennium), `NOTICE.md` (origine de la compilation) et `licences/` (OpenSSL et zstd).
