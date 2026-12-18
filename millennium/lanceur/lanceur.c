// App « Steam Upgraded » pour Mac : ouvre Steam avec Millennium.
//
// L'amorçage de Millennium (libmillennium_bootstrap.dylib) est ajouté à Steam au moment de son ouverture, par
// DYLD_INSERT_LIBRARIES. La commande « millennium » officielle se branche, elle, sur un Steam déjà ouvert
// (task_for_pid) : macOS demande alors un mot de passe, et l'autorisation expire. Aucun fichier de Steam n'est modifié.
//
// Compilé par millennium/build-macos.sh, posé par l'installeur dans runtime/<version>/ à côté de l'amorçage ;
// l'exécutable de l'app est un lien vers ce fichier.
#include <CoreFoundation/CoreFoundation.h>
#include <errno.h>
#include <libgen.h>
#include <limits.h>
#include <mach-o/dyld.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

#define STEAM "Library/Application Support/Steam/Steam.AppBundle/Steam/Contents/MacOS"
#define AMORCAGE "libmillennium_bootstrap.dylib"
#define PORT "8080"

static int echec(const char* message)
{
    fprintf(stderr, "Steam Upgraded : %s\n", message);
    CFStringRef texte = CFStringCreateWithCString(NULL, message, kCFStringEncodingUTF8);
    CFUserNotificationDisplayAlert(0, kCFUserNotificationStopAlertLevel, NULL, NULL, NULL, CFSTR("Steam Upgraded"), texte, CFSTR("OK"), NULL, NULL, NULL);
    if (texte) CFRelease(texte);
    return 1;
}

// Dossier réel du runtime : celui de cet exécutable, lien de l'app résolu.
static int dossier_du_runtime(char sortie[PATH_MAX])
{
    char brut[PATH_MAX], reel[PATH_MAX];
    uint32_t taille = sizeof(brut);
    if (_NSGetExecutablePath(brut, &taille) != 0 || !realpath(brut, reel)) return 0;
    snprintf(sortie, PATH_MAX, "%s", dirname(reel));
    return 1;
}

// Où est l'app, pour que Steam la rouvre quand il redémarre de lui-même (lu par l'amorçage, correctif 0001). Les deux
// endroits où l'installeur la pose ; ailleurs, l'amorçage la cherche par son identifiant.
static void noter_app(const char* home)
{
    char app[PATH_MAX];
    snprintf(app, sizeof(app), "/Applications/Steam Upgraded.app");
    if (access(app, F_OK) != 0) snprintf(app, sizeof(app), "%s/Applications/Steam Upgraded.app", home ? home : "");
    if (access(app, F_OK) == 0) setenv("STEAM_UPGRADED_APP", app, 1);
    else unsetenv("STEAM_UPGRADED_APP");
}

int main(int argc, char** argv)
{
    const char* home = getenv("HOME");
    char steam[PATH_MAX], temoin[PATH_MAX], runtime[PATH_MAX], amorcage[PATH_MAX];
    snprintf(steam, sizeof(steam), "%s/" STEAM "/steam_osx", home ? home : "");
    snprintf(temoin, sizeof(temoin), "%s/" STEAM "/.cef-enable-remote-debugging", home ? home : "");
    if (access(steam, X_OK) != 0) {
        return echec("Steam est introuvable. Installez Steam et ouvrez-le une première fois, puis relancez Steam Upgraded.");
    }
    if (!dossier_du_runtime(runtime)) return echec("Millennium est introuvable. Relancez l'installeur de Steam Upgraded.");
    snprintf(amorcage, sizeof(amorcage), "%s/" AMORCAGE, runtime);
    if (access(amorcage, R_OK) != 0) return echec("Millennium est incomplet. Relancez l'installeur de Steam Upgraded.");

    // Le lanceur des versions 0.3.0 et antérieures laissait ce témoin, qui ouvre un port de débogage dans Steam.
    unlink(temoin);

    // « -dev » (développement) : outils de débogage de Steam sur le port 8080, sauf port donné.
    char** arguments = calloc((size_t)argc + 4, sizeof(char*));
    if (!arguments) return echec("Mémoire insuffisante.");
    int n = 0, dev = 0, port = 0;
    arguments[n++] = steam;
    for (int i = 1; i < argc; i++) {
        if (strncmp(argv[i], "-psn_", 5) == 0) continue;  // ajouté par d'anciens Finder
        if (strcmp(argv[i], "-dev") == 0) dev = 1;
        if (strcmp(argv[i], "-devtools-port") == 0) port = 1;
        arguments[n++] = argv[i];
    }
    if (dev) {
        arguments[n++] = "-cef-enable-debugging";
        if (!port) {
            arguments[n++] = "-devtools-port";
            arguments[n++] = PORT;
        }
    }

    noter_app(home);

    // Une bibliothèque déjà demandée par la personne est gardée, après la nôtre.
    const char* deja = getenv("DYLD_INSERT_LIBRARIES");
    if (deja && *deja) {
        size_t taille = strlen(amorcage) + strlen(deja) + 2;
        char* liste = malloc(taille);
        if (!liste) return echec("Mémoire insuffisante.");
        snprintf(liste, taille, "%s:%s", amorcage, deja);
        setenv("DYLD_INSERT_LIBRARIES", liste, 1);
    } else {
        setenv("DYLD_INSERT_LIBRARIES", amorcage, 1);
    }

    execv(steam, arguments);
    char message[512];
    snprintf(message, sizeof(message), "Steam n'a pas pu être ouvert (%s).", strerror(errno));
    return echec(message);
}
