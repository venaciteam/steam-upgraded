#!/usr/bin/env bash
# Compile Millennium pour macOS (arm64) et l'empaquette pour Steam Upgraded.
# Source : un commit figé de la branche next de Millennium (COMMIT ci-dessous), plus les correctifs de millennium/patches/ et
# notre lanceur (millennium/lanceur/). L'étiquette officielle de même version ne suffit pas : sur Mac, la 3.7.0 ne donne
# pas accès aux pièces internes de Steam (crochet « loopback » ajouté dans next le 2026-12-18).
# Usage : bash millennium/build-macos.sh
# Sortie : millennium/dist/millennium-<tag>-macos-arm64.tar.gz (+ .sha256), et l'entrée « macos » de millennium.lock.json à
#          compléter avec l'adresse du fichier joint à la publication.
# Prérequis : outils de ligne de commande de Xcode, Rust, Homebrew : cmake ninja openssl@3 zstd xz oven-sh/bun/bun.
# OpenSSL, zstd et lzma sont liés en statique (correctif 0003) : l'archive ne charge que des bibliothèques de macOS.
# Rien n'est signé ni notarisé (choix assumé) : macOS demande une autorisation au premier lancement.
set -euo pipefail
cd "$(dirname "$0")"
HERE="$PWD"
export PATH="/opt/homebrew/bin:$HOME/.cargo/bin:$PATH"

[ "$(uname)" = "Darwin" ] || { echo "À lancer sur un Mac."; exit 1; }
[ "$(uname -m)" = "arm64" ] || { echo "Mac Apple Silicon (arm64) uniquement pour l'instant."; exit 1; }
for t in git cmake ninja bun cargo brew node; do command -v "$t" >/dev/null || { echo "Outil manquant : $t"; exit 1; }; done

# Millennium next, 2026-12-18, après la fusion du support macOS (PR #841). Ne changer qu'avec de nouveaux essais dans Steam.
COMMIT="44e655b2958a080d35ace18fd1ff584a2c73fde2"
TAG=$(node -e "process.stdout.write(require('../millennium.lock.json').tag)")
NAME="millennium-$TAG-macos-arm64"
WORK="$HERE/build/Millennium-$TAG"
OUT="$HERE/dist"

echo "→ Millennium $TAG, sources officielles (next, commit ${COMMIT:0:8})"
rm -rf "$WORK"
git init --quiet "$WORK"
git -C "$WORK" fetch --quiet --depth 1 https://github.com/SteamClientHomebrew/Millennium.git "$COMMIT"
git -C "$WORK" -c advice.detachedHead=false checkout --quiet FETCH_HEAD
# Le plugin et l'installeur exigent la version exacte de millennium.lock.json : celle que ce commit annonce
ANNONCEE=$(sed -n 2p "$WORK/scripts/version" | tr -d '[:space:]')
[ "v${ANNONCEE#v}" = "$TAG" ] || { echo "Le commit $COMMIT s'annonce $ANNONCEE, millennium.lock.json demande $TAG."; exit 1; }

echo "→ Correctifs macOS"
for p in "$HERE"/patches/*.patch; do
  (cd "$WORK" && git apply --whitespace=nowarn "$p")
  echo "   $(basename "$p")"
done

echo "→ Chemins de la machine retirés des fichiers compilés"
# Les compilateurs écrivent les chemins des sources dans les binaires (__FILE__, messages d'erreur des crates Rust) : le
# dossier personnel devient /home et le dossier de compilation /build (le dernier préfixe qui correspond l'emporte).
H=$(cd "$HOME" && pwd -P)
R=$(cd "$WORK" && pwd -P)
case "$H$R" in *[[:space:]]*) echo "Chemin avec une espace ($H, $R) : impossible à passer aux compilateurs."; exit 1 ;; esac
if echo 'int x;' | "${CC:-cc}" -ffile-prefix-map=/a=/b -x c -c - -o /dev/null 2>/dev/null; then
  MAP="-ffile-prefix-map=$H=/home -ffile-prefix-map=$R=/build"
else
  MAP="-fdebug-prefix-map=$H=/home -fdebug-prefix-map=$R=/build -fmacro-prefix-map=$H=/home -fmacro-prefix-map=$R=/build"
fi
# Lus par cmake à la première configuration (le dossier de compilation est neuf), dépendances de _deps comprises
for v in CFLAGS CXXFLAGS OBJCFLAGS OBJCXXFLAGS; do export "$v=${!v:+${!v} }$MAP"; done
# Éditeur de liens : chemins des .o et des archives écrits dans la table des symboles (entrées OSO de débogage, que
# -ffile-prefix-map ne touche pas) rendus relatifs au dossier de compilation
export LDFLAGS="${LDFLAGS:+$LDFLAGS }-Wl,-oso_prefix,$R/"
# Rust (corrosion) : à la suite des options déjà présentes ; cargo ignore RUSTFLAGS quand CARGO_ENCODED_RUSTFLAGS existe
if [ -n "${CARGO_ENCODED_RUSTFLAGS:-}" ]; then
  export CARGO_ENCODED_RUSTFLAGS="$CARGO_ENCODED_RUSTFLAGS"$'\x1f'"--remap-path-prefix=$H=/home"$'\x1f'"--remap-path-prefix=$R=/build"
else
  export RUSTFLAGS="${RUSTFLAGS:+$RUSTFLAGS }--remap-path-prefix=$H=/home --remap-path-prefix=$R=/build"
fi
# Le chargeur (src/typescript/sdk/rollup.config.js) écrit l'adresse absolue de sa carte des sources
# (file:///<dossier de compilation>/…/millennium.js.map), copiée dans les fichiers livrés et dans libmillennium.dylib :
# adresse relative à la place (la carte n'est pas livrée).
node -e '
const fs = require("fs"), f = process.argv[1], s = fs.readFileSync(f, "utf8");
const avant = "sourceMappingURL=file:///${absMapPath}", apres = "sourceMappingURL=${path.basename(absMapPath)}";
if (!s.includes(avant)) { console.error("   adresse de la carte des sources introuvable dans " + f); process.exit(1); }
fs.writeFileSync(f, s.replace(avant, apres));
' "$WORK/src/typescript/sdk/rollup.config.js"
echo "   $H -> /home, $R -> /build, objets liés, carte des sources du chargeur"

# Sans cible, les compilateurs prennent la version de macOS de la machine qui compile : Millennium n'était garanti que pour
# celle-ci. 13.3 : première version dont la bibliothèque C++ a tout ce que Millennium utilise (std::format, std::to_chars).
export MACOSX_DEPLOYMENT_TARGET=13.3

echo "→ Compilation (plusieurs minutes)"
(
  cd "$WORK"
  cmake --preset=osx-arm64-release -DOPENSSL_ROOT_DIR="$(brew --prefix openssl@3)" -DMILLENNIUM_BUILD_TESTS=OFF \
    -DCMAKE_PREFIX_PATH="$(brew --prefix zstd);$(brew --prefix xz)" >"$HERE/build/configure.log" 2>&1 \
    || { tail -20 "$HERE/build/configure.log"; exit 1; }
  cmake --build build/osx-arm64-release --target macos_runtime -- -j"$(sysctl -n hw.ncpu)" >"$HERE/build/build.log" 2>&1 \
    || { grep -E "error|FAILED" "$HERE/build/build.log" | head -20; exit 1; }
)

echo "→ Archive"
B="$WORK/build/osx-arm64-release"
PKG="$HERE/build/$NAME"
rm -rf "$PKG"
mkdir -p "$PKG/runtime" "$PKG/licences"
# runtime/ va dans ~/Library/Application Support/Millennium/runtime/<étiquette>. La commande « millennium » de next n'est pas
# livrée : notre lanceur la remplace, sans autorisation de débogage.
for f in libmillennium.dylib libmillennium_bootstrap.dylib libmillennium_hhx64.dylib libmillennium_child_hook.dylib libmillennium_luavm_x86; do
  install -m 0755 "$B/$f" "$PKG/runtime/$f"
done
"${CC:-cc}" -arch arm64 -Os -Wall -Wextra -Werror -framework CoreFoundation \
  "$HERE/lanceur/lanceur.c" -o "$PKG/runtime/steam-upgraded-lanceur"
# Bibliothèques chargées : celles de macOS seulement (même contrôle que scripts/macos/package.sh de la branche next de
# Millennium). Un chemin vers Homebrew ou un autre dossier de la machine qui compile rendrait Millennium inutilisable
# ailleurs (cas des versions publiées jusqu'à la 3.6.2).
echo "→ Bibliothèques chargées : système de macOS uniquement"
for f in "$PKG"/runtime/*; do
  [ -f "$f" ] || continue
  otool -arch all -l "$f" | awk -v binary="${f##*/}" '
    $1 == "cmd" { load = $2 ~ /DYLIB$/ && $2 != "LC_ID_DYLIB" }
    load && $1 == "name" && $2 !~ /^\/(usr\/lib|System\/Library)\// { print "   " binary " charge " $2 > "/dev/stderr"; failed = 1 }
    END { exit failed }' || { echo "Bibliothèque hors système ci-dessus : archive non produite."; exit 1; }
done

for f in "$PKG"/runtime/*; do
  for v in $(otool -arch all -l "$f" | awk '$1 == "minos" { print $2 }' | sort -u); do
    case "$v" in 1[0-3].*) ;; *) echo "${f##*/} demande macOS $v (cible : $MACOSX_DEPLOYMENT_TARGET) : archive non produite."; exit 1 ;; esac
  done
done

# Licence de Millennium (MIT) : la mention de copyright accompagne obligatoirement chaque copie
install -m 0644 "$WORK/LICENSE.md" "$PKG/LICENSE.md"
# Bibliothèques liées en statique dont la licence demande d'être jointe
install -m 0644 "$(brew --prefix openssl@3)/LICENSE.txt" "$PKG/licences/OpenSSL.txt"
install -m 0644 "$(brew --prefix zstd)/LICENSE" "$PKG/licences/zstd.txt"
cat >"$PKG/NOTICE.md" <<EOF
# Millennium $TAG pour macOS (arm64)

Millennium : https://github.com/SteamClientHomebrew/Millennium
Copyright (c) 2026 Project Millennium. Licence MIT : voir LICENSE.md.

Cette compilation n'est pas une publication officielle de Millennium. Elle est faite pour Steam Upgraded
(https://github.com/venaciteam/steam-upgraded) à partir du commit $COMMIT de la
branche next de Millennium, qui contient son support macOS (PR #841 par iFleey :
https://github.com/SteamClientHomebrew/Millennium/pull/841), et des correctifs du dossier millennium/patches/ de ce
dépôt. runtime/steam-upgraded-lanceur vient de Steam Upgraded (millennium/lanceur/). OpenSSL et zstd, liés en statique :
voir licences/.

Non signée et non notarisée par Apple.
EOF

mkdir -p "$OUT"
# Propriétaire neutre (root:wheel) : sans cela, chaque en-tête tar porte le nom du compte qui a fabriqué l'archive
# (uname/gname). Options de bsdtar depuis libarchive 3.0.
( cd "$HERE/build" && COPYFILE_DISABLE=1 tar --no-xattrs --uid 0 --gid 0 --uname root --gname wheel -czf "$OUT/$NAME.tar.gz" "$NAME" )
# Contrôle anti-fuite des fichiers de l'archive, quand l'outil est présent (il n'est pas publié)
if [ -f "$HERE/../tools/verifier-fuite.mjs" ]; then
  echo "→ Contrôle anti-fuite"
  node "$HERE/../tools/verifier-fuite.mjs" "$OUT/$NAME.tar.gz" || {
    rm -f "$OUT/$NAME.tar.gz" "$OUT/$NAME.sha256"
    echo "Archive retirée : données personnelles ou chemins locaux (ci-dessus). Le contenu reste dans $PKG pour examen."
    exit 1
  }
fi
SHA=$(shasum -a 256 "$OUT/$NAME.tar.gz" | cut -d' ' -f1)
SIZE=$(stat -f %z "$OUT/$NAME.tar.gz")
echo "$SHA  $NAME.tar.gz" >"$OUT/$NAME.sha256"

echo
echo "✓ $OUT/$NAME.tar.gz ($SIZE octets)"
echo "  SHA-256 : $SHA"
echo
echo "Entrée « macos » de millennium.lock.json, une fois le fichier joint à la publication <vX.Y.Z> de Steam Upgraded :"
echo "  \"macos\": { \"url\": \"https://github.com/venaciteam/steam-upgraded/releases/download/<vX.Y.Z>/$NAME.tar.gz\", \"size\": $SIZE, \"sha256\": \"$SHA\" }"
