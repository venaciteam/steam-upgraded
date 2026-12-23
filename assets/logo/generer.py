"""Logo de Steam Upgraded : une seule description, et tous ses fichiers.

    python assets/logo/generer.py                                 fichiers du logo choisi
    python assets/logo/generer.py --apercu PLANCHE.png [voisins]  planche des essais, avec les autres logiciels
    python assets/logo/generer.py --vitrine ../steam-upgraded-landing   icônes de la vitrine

Python 3 et Pillow 10.1 ou plus. Même recette que Polyptyque, Rotulus, Vitrum et Akhet : carré arrondi plein cadre (22 %),
dégradé vertical d'une seule teinte, symbole blanc avec un seul élément plein, le reste pâle ou en creux,
dessin simplifié en 32 pixels et moins.

Le logo (choisi le 2026-12-23) : la nouvelle interface, pleine, passe devant l'ancienne, qui s'efface.
Le chevron qui monte, en creux, vient du premier logo.
"""

import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ICI = Path(__file__).resolve().parent
NOM = "steam-upgraded"

# ---------------------------------------------------------------- Propre à ce logo : teintes, symboles, choix

# Haut (clair) et bas (soutenu) du dégradé, dans la même teinte. L'orange vient de la page d'accueil.
TEINTES = {
    "orange": ((255, 160, 84), (230, 82, 26)),
}


def interface(d, petit):
    """La nouvelle fenêtre devant l'ancienne, avec le chevron en creux."""
    if petit:
        d.couche(0.5)
        d.boite(236, 150, 788, 400, 84)
        d.boite(96, 248, 928, 900, 100, creux=True)
        d.couche()
        d.boite(140, 292, 884, 866, 120)
        d.trait([(342, 673), (512, 507), (682, 673)], 118, creux=True)
        return
    d.couche(0.42)
    d.boite(252, 206, 772, 420, 60)
    d.boite(140, 282, 884, 860, 90, creux=True)
    d.couche()
    d.boite(168, 310, 856, 832, 76)
    for x in (236, 292, 348):
        d.rond(x, 376, 19, creux=True)
    d.trait([(362, 674), (512, 530), (662, 674)], 78, creux=True)


SYMBOLES = {
    "interface": ("La nouvelle interface", interface),
}

CHOIX = ("interface", "orange")


def ailleurs():
    """Icônes de l'installeur Windows et du lanceur macOS."""
    icones = ICI.parent.parent / "installer" / "src-tauri" / "icons"
    for source, cible in ((f"{NOM}.ico", "icon.ico"), (f"{NOM}.icns", "icon.icns"), (f"{NOM}-256.png", "icon.png")):
        (icones / cible).write_bytes((ICI / source).read_bytes())

# ---------------------------------------------------------------- Commun à tous les logiciels : ne rien changer

RAYON = 0.22              # arrondi du carré, en part du côté
SEUIL_PETIT = 32          # en dessous ou égal : dessin simplifié
MARGE_MAC = 100 / 1024    # grille des icônes du Dock ; aucune marge ailleurs
FINESSE = 8               # dessiné huit fois plus grand, puis réduit
TAILLES_ICO = [16, 20, 24, 32, 40, 48, 64, 128, 256]


class Dessin:
    """Le symbole, en blanc, sur une grille de 1024. Une couche regroupe des formes de même opacité ;
    `creux=True` retire la forme de sa couche et laisse voir le fond."""

    def __init__(self):
        self.couches = []

    def couche(self, opacite=1.0):
        self.couches.append((opacite, []))

    def boite(self, x0, y0, x1, y1, rayon=0, creux=False):
        self.couches[-1][1].append(("boite", (x0, y0, x1, y1, rayon), creux))

    def rond(self, x, y, rayon, creux=False):
        self.boite(x - rayon, y - rayon, x + rayon, y + rayon, rayon, creux)

    def forme(self, points, creux=False):
        self.couches[-1][1].append(("forme", points, creux))

    def trait(self, points, largeur, creux=False):
        """Trait à bouts et angles ronds."""
        self.couches[-1][1].append(("trait", (points, largeur), creux))

    def arc(self, x, y, rayon, debut, fin, largeur, creux=False):
        """Angles en degrés : 0 à droite, puis dans le sens des aiguilles d'une montre."""
        n = max(2, math.ceil(abs(fin - debut) / 3))
        angles = [math.radians(debut + (fin - debut) * i / n) for i in range(n + 1)]
        self.trait([(x + rayon * math.cos(a), y + rayon * math.sin(a)) for a in angles], largeur, creux)

    def masques(self, cote):
        u = cote / 1024
        for opacite, formes in self.couches:
            masque = Image.new("L", (cote, cote), 0)
            d = ImageDraw.Draw(masque)
            for genre, g, creux in formes:
                v = 0 if creux else round(255 * opacite)
                if genre == "boite":
                    d.rounded_rectangle([c * u for c in g[:4]], radius=g[4] * u, fill=v)
                elif genre == "forme":
                    d.polygon([(x * u, y * u) for x, y in g], fill=v)
                else:
                    points, r = [(x * u, y * u) for x, y in g[0]], g[1] * u / 2
                    d.line(points, fill=v, width=round(2 * r))
                    for x, y in points:
                        d.ellipse([x - r, y - r, x + r, y + r], fill=v)
            yield masque

    def svg(self):
        sortie = []
        for i, (opacite, formes) in enumerate(self.couches):
            traces = []
            for genre, g, creux in formes:
                c = "#000" if creux else "#fff"
                if genre == "boite":
                    x0, y0, x1, y1, r = g
                    traces.append(f'<rect x="{x0:g}" y="{y0:g}" width="{x1 - x0:g}" height="{y1 - y0:g}" rx="{r:g}" fill="{c}"/>')
                elif genre == "forme":
                    traces.append(f'<path d="M{"L".join(f"{x:.4g} {y:.4g}" for x, y in g)}Z" fill="{c}"/>')
                else:
                    chemin = "L".join(f"{x:.4g} {y:.4g}" for x, y in g[0])
                    traces.append(f'<path d="M{chemin}" fill="none" stroke="{c}" stroke-width="{g[1]:g}" stroke-linecap="round" stroke-linejoin="round"/>')
            sortie.append(f'<mask id="c{i}">{"".join(traces)}</mask><rect width="1024" height="1024" fill="#fff" opacity="{opacite:g}" mask="url(#c{i})"/>')
        return "".join(sortie)


def degrade(cote, teinte):
    haut, bas = TEINTES[teinte]
    image = Image.new("RGBA", (cote, cote))
    trace = ImageDraw.Draw(image)
    for y in range(cote):
        trace.line([(0, y), (cote, y)], fill=tuple(round(a + (b - a) * y / cote) for a, b in zip(haut, bas)) + (255,))
    return image


def icone(taille, symbole=None, teinte=None, petit=None):
    symbole, teinte = symbole or CHOIX[0], teinte or CHOIX[1]
    g = taille * FINESSE
    masque = Image.new("L", (g, g), 0)
    ImageDraw.Draw(masque).rounded_rectangle([0, 0, g - 1, g - 1], radius=round(g * RAYON), fill=255)
    image = Image.new("RGBA", (g, g), (0, 0, 0, 0))
    image.paste(degrade(g, teinte), (0, 0), masque)
    dessin = Dessin()
    SYMBOLES[symbole][1](dessin, taille <= SEUIL_PETIT if petit is None else petit)
    for m in dessin.masques(g):
        calque = Image.new("RGBA", (g, g), (255, 255, 255, 0))
        calque.putalpha(m)
        image = Image.alpha_composite(image, calque)
    return image.resize((taille, taille), Image.LANCZOS)


def avec_marge(taille):
    marge = round(taille * MARGE_MAC)
    image = Image.new("RGBA", (taille, taille), (0, 0, 0, 0))
    image.alpha_composite(icone(taille - 2 * marge, petit=taille <= SEUIL_PETIT), (marge, marge))
    return image


def ico(chemin, tailles):
    images = [icone(t) for t in tailles]
    images[-1].save(chemin, sizes=[(t, t) for t in tailles], append_images=images[:-1])


def svg():
    dessin = Dessin()
    SYMBOLES[CHOIX[0]][1](dessin, False)
    haut, bas = ("#%02x%02x%02x" % c for c in TEINTES[CHOIX[1]])
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs><linearGradient id="fond" x2="0" y2="1">'
            f'<stop stop-color="{haut}"/><stop offset="1" stop-color="{bas}"/></linearGradient></defs>'
            f'<rect width="1024" height="1024" rx="{round(1024 * RAYON)}" fill="url(#fond)"/>{dessin.svg()}</svg>\n')


def fichiers():
    for t in (256, 512):
        icone(t).save(ICI / f"{NOM}-{t}.png", optimize=True)
    ico(ICI / f"{NOM}.ico", TAILLES_ICO)
    avec_marge(1024).save(ICI / f"{NOM}.icns", append_images=[avec_marge(t) for t in (32, 64, 128, 256, 512)])
    (ICI / f"{NOM}.svg").write_text(svg(), encoding="utf-8", newline="\n")
    ailleurs()
    print("Fichiers écrits dans", ICI)


def vitrine(dossier):
    dist = Path(dossier) / "dist"
    if not dist.is_dir():
        sys.exit(f"Pas de vitrine dans {dossier}")
    icones = dist / "assets" / "icons"
    icones.mkdir(parents=True, exist_ok=True)
    for t in (48, 96, 192, 512):
        icone(t).save(icones / f"icon-{t}.png", optimize=True)
    ico(dist / "favicon.ico", [16, 32, 48])
    # iPhone : pleine page, sans transparence, il arrondit lui-même.
    page = degrade(180, CHOIX[1])
    page.alpha_composite(icone(180))
    page.convert("RGB").save(icones / "apple-touch-icon.png", optimize=True)
    (icones / "icone.svg").write_text(svg(), encoding="utf-8", newline="\n")
    print("Icônes écrites dans", dist)


def police(corps):
    for nom in ("segoeui.ttf", "Arial.ttf"):
        try:
            return ImageFont.truetype(nom, corps)
        except OSError:
            pass
    return ImageFont.load_default(corps)


def apercu(chemin, voisins):
    """Chaque symbole dans chaque teinte, en grand et aux petites tailles, puis à côté des autres logiciels."""
    marge, gauche, colonne, ligne = 40, 190, 400, 190
    essais = [(s, t) for s in SYMBOLES for t in TEINTES]
    par_rang = (gauche + colonne * len(TEINTES) - marge) // 104
    rangs = math.ceil((len(essais) + len(voisins)) / par_rang)
    planche = Image.new("RGBA", (gauche + colonne * len(TEINTES) + marge, 90 + ligne * len(SYMBOLES) + 60 + 104 * rangs + marge), (24, 25, 30, 255))
    d = ImageDraw.Draw(planche)
    for j, teinte in enumerate(TEINTES):
        d.text((gauche + j * colonne, 40), f"{j + 1}. {teinte}", font=police(22), fill=(235, 235, 240))
    for i, (cle, (nom, _)) in enumerate(SYMBOLES.items()):
        y = 90 + i * ligne
        d.text((marge, y + 40), f"{cle}\n{nom}", font=police(20), fill=(235, 235, 240))
        for j, teinte in enumerate(TEINTES):
            x = gauche + j * colonne
            planche.alpha_composite(icone(144, cle, teinte), (x, y))
            # Petites tailles sur fond sombre puis clair, comme deux barres des tâches.
            d.rounded_rectangle([x + 160, y + 76, x + 340, y + 144], radius=10, fill=(243, 243, 246))
            for k, y0 in enumerate((y + 34, y + 110)):
                x0 = x + 172
                for t in (48, 32, 24, 16):
                    planche.alpha_composite(icone(t, cle, teinte), (x0, y0 - t // 2))
                    x0 += t + 14
    y = 90 + ligne * len(SYMBOLES)
    d.text((marge, y), "À côté des autres logiciels", font=police(20), fill=(170, 172, 182))
    images = [Image.open(v).convert("RGBA").resize((88, 88), Image.LANCZOS) for v in voisins] + [icone(88, s, t) for s, t in essais]
    for k, image in enumerate(images):
        planche.alpha_composite(image, (marge + k % par_rang * 104, y + 44 + k // par_rang * 104))
    planche.convert("RGB").save(chemin)
    print("Planche écrite :", chemin)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    demande = sys.argv[1:]
    if demande[:1] == ["--apercu"] and len(demande) > 1:
        apercu(demande[1], demande[2:])
    elif CHOIX is None:
        sys.exit("Aucun logo choisi : montrer d'abord une planche (--apercu), puis remplir CHOIX.")
    elif demande[:1] == ["--vitrine"] and len(demande) == 2:
        vitrine(demande[1])
    elif not demande:
        fichiers()
    else:
        sys.exit(__doc__)
