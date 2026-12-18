// « Enregistrements et captures d'écran » : en mode bureau, Steam ouvre une fenêtre à part (adresses steam://open/screenshots
// et steam://open/media, menu Afficher, notifications de capture). On remplace son gestionnaire par l'ouverture de notre page.
// Les extraits et enregistrements (open/clip, open/recording) restent à Steam.
import { findModuleExport } from 'millennium';
import { mainWindow, navigate, ROUTES } from '../core/steam';
import { captureInstance, runInRender, src } from '../core/internals';

const w = window as any;
const DESKTOP = 7;
const URLS = ['open/screenshots', 'open/media'];

function openCaptures() {
	navigate(ROUTES.captures);
	try {
		(mainWindow() as any)?.SteamClient?.Window?.BringToFront?.();
	} catch {}
}

/** Registre des adresses steam:// de l'interface (un gestionnaire par adresse et par mode). */
function urlRegistry(): any {
	try {
		// Ancienne interface (webpack) : l'instance était exportée
		const exported = findModuleExport((e: any) => e && typeof e === 'object' && typeof e.RegisterForRunSteamURL === 'function' && e.m_mapModeToCallbacks instanceof Map);
		if (exported) return exported;
		// Modules ES : instance non exportée (« var MA = new WWt »). Le hook exporté de Steam qui inscrit une adresse
		// (« wR(mode, adresse, rappel) ») appelle sa méthode RegisterForRunSteamURL dans un effet : on le fait tourner
		// avec une adresse factice, la méthode remplacée par une version qui ne fait que noter l'instance (rien n'est inscrit).
		const Cls = findModuleExport(
			(e: any) => typeof e === 'function' && !!e.prototype && !!Object.getOwnPropertyDescriptor(e.prototype, 'RegisterForRunSteamURL') && !!Object.getOwnPropertyDescriptor(e.prototype, 'RegisteredCallbackKey'),
		);
		const hook = findModuleExport((e: any) => typeof e === 'function' && ((s) => s.includes('.RegisterForRunSteamURL(') && s.includes('.unregister},[') && s.includes('BringToFront()'))(src(e)));
		if (!Cls || !hook) return null;
		const reg = captureInstance(Cls, 'RegisterForRunSteamURL', () => runInRender(() => hook(DESKTOP, 'steamupgraded/sonde', null, false)), () => ({ unregister() {} }));
		return reg?.m_mapModeToCallbacks instanceof Map ? reg : null;
	} catch {
		return null;
	}
}

export function initMediaRedirect() {
	const reg = urlRegistry();
	if (!reg) {
		console.error('[steam-upgraded] registre des adresses steam:// introuvable : captures ouvertes par Steam');
		return;
	}
	const apply = () => {
		const callbacks: Map<string, any> | undefined = reg.m_mapModeToCallbacks.get(DESKTOP);
		if (!callbacks) return;
		for (const url of URLS) {
			if (callbacks.get(url) === openCaptures) continue;
			callbacks.set(url, openCaptures);
			if (reg.m_uiMode !== DESKTOP) continue;
			// déjà inscrit chez Steam : on remplace l'inscription
			const key = reg.RegisteredCallbackKey(url, DESKTOP);
			reg.m_mapRegisteredCallbacks.get(key)?.unregister?.();
			reg.m_mapRegisteredCallbacks.set(key, w.SteamClient.URL.RegisterForRunSteamURL(url, openCaptures));
		}
	};
	apply();
	// Steam réinscrit ses gestionnaires en changeant de mode (bureau ↔ Big Picture)
	w.SteamClient?.UI?.RegisterForUIModeChanged?.(() => setTimeout(apply, 500));
	setInterval(apply, 10000);
}
