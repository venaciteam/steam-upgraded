// Paramètres natifs de Steam intégrés à notre page Paramètres.
// On réutilise les composants de Steam (mêmes réglages, même comportement) et on les habille (theme.ts, .sp-steamset).
// L'ouverture de la fenêtre native (menu Steam › Paramètres, steam://settings, boutons « Paramètres » de Steam)
// est interceptée pour ouvrir notre page sur la bonne section.
import { useEffect, useRef, useState } from 'react';
import { findModuleExport } from 'millennium';
import { mainWindow, navigate, ROUTES } from '../core/steam';
import { captureInstance, runInRender, src } from '../core/internals';

const w = window as any;

type Mods = { Dialog: any; usePages: () => any[]; store: any };
let mods: Mods | null | undefined;

/** Magasin de la fenêtre native des Paramètres (`SetVisibleAndNavigate`, `sTargetPage`, `m_fnNavigateToPage`). */
function findSettingsStore(): any {
	// Ancienne interface (webpack) : l'instance était exportée
	const exported = findModuleExport((e: any) => e && typeof e === 'object' && typeof e.SetVisibleAndNavigate === 'function' && 'sTargetPage' in e);
	if (exported) return exported;
	// Modules ES : instance non exportée. Le hook exporté de Steam « return[K(()=>t3.bVisible),t3.SetVisibleAndNavigate] » la lit.
	const Cls = findModuleExport(
		(e: any) => typeof e === 'function' && !!e.prototype && !!Object.getOwnPropertyDescriptor(e.prototype, 'SetVisibleAndNavigate') && !!Object.getOwnPropertyDescriptor(e.prototype, 'bVisible'),
	);
	const hook = findModuleExport((e: any) => typeof e === 'function' && /\.bVisible\),[\w$]+\.SetVisibleAndNavigate\]\}$/.test(src(e)));
	if (!Cls || !hook) return null;
	return captureInstance(Cls, 'bVisible', () => runInRender(hook));
}

/** Pièces de Steam utilisées (null si une mise à jour de Steam les a changées : on garde alors la fenêtre native). */
export function steamSettingsModules(): Mods | null {
	if (mods !== undefined) return mods;
	try {
		const Dialog = findModuleExport((e: any) => typeof e === 'function' && ((s) => s.includes('initialRoute') && s.includes('hideTopBar') && s.includes('fnSetNavigateToPage'))(src(e)));
		const usePages = findModuleExport((e: any) => typeof e === 'function' && ((s) => s.includes('#Settings_Page_Account') && s.includes('#Settings_Page_InGame') && s.length < 40000)(src(e)));
		const store = findSettingsStore();
		mods = Dialog && usePages && store ? { Dialog, usePages, store } : null;
	} catch {
		mods = null;
	}
	if (!mods) console.error('[steam-upgraded] paramètres de Steam introuvables');
	return mods;
}

export type SteamPage = { title: string; route: string } | 'separator';

/** Pages natives visibles, dans l'ordre de Steam (hook de Steam : à appeler à chaque rendu). */
export function useSteamPages(): SteamPage[] {
	const m = steamSettingsModules();
	const pages: any[] = m ? m.usePages() || [] : [];
	const out: SteamPage[] = [];
	for (const p of pages) {
		if (p === 'separator') {
			if (out.length && out[out.length - 1] !== 'separator') out.push('separator');
		} else if (p && p.visible !== false && p.route && p.title) out.push({ title: String(p.title), route: String(p.route) });
	}
	if (out[out.length - 1] === 'separator') out.pop();
	return out;
}

// Page native demandée de l'extérieur (fenêtre native interceptée), lue par la page Paramètres
let requested: string | null = null;
const listeners = new Set<(r: string) => void>();

export function takeRequestedSteamPage(): string | null {
	const r = requested;
	requested = null;
	return r;
}

export function onSteamPageRequested(fn: (r: string) => void): () => void {
	listeners.add(fn);
	return () => {
		listeners.delete(fn);
	};
}

function showRequested(route: string | null) {
	requested = route;
	if (requested) listeners.forEach((fn) => fn(requested!));
	navigate(ROUTES.settings);
	try {
		(mainWindow() as any)?.SteamClient?.Window?.BringToFront?.();
	} catch {}
}

let uiMode = 7;
let redirecting = false;

/** Ouvre notre page Paramètres sur une page native (clé de Steam : 'Downloads', 'Account'…). La route est calculée par
 *  Steam lui-même (voir initSteamSettingsRedirect) : on lui demande d'ouvrir sa fenêtre, que l'on intercepte. */
export function openSteamSettings(key = 'Account') {
	const m = steamSettingsModules();
	if (m && redirecting && uiMode === 7) {
		try {
			m.store.SetVisibleAndNavigate(true, key);
			return;
		} catch {}
	}
	showRequested(null);
}

/**
 * Remplace la fenêtre native des Paramètres par notre page (mode bureau seulement).
 * `SetVisibleAndNavigate(visible, page, ...args)` de Steam passe `m_bVisible` à vrai (annulé ici par une interception
 * mobx, avant que la fenêtre soit créée), note la page, puis calcule sa route (`Routes.Settings[page](...args)`) et la
 * donne à `m_fnNavigateToPage`, simple propriété du magasin, que l'on remplace le temps de l'appel : on reçoit ainsi la
 * route exacte sans connaître la table des routes de Steam (plus exportée depuis les modules ES).
 */
export function initSteamSettingsRedirect() {
	const m = steamSettingsModules();
	if (!m) return;
	w.SteamClient?.UI?.GetUIMode?.().then((v: number) => (uiMode = v)).catch(() => {});
	w.SteamClient?.UI?.RegisterForUIModeChanged?.((v: number) => (uiMode = v));
	const sym = Object.getOwnPropertySymbols(m.store).find((s) => m.store[s]?.values_ instanceof Map);
	const visible = sym ? m.store[sym].values_.get('m_bVisible') : null;
	if (!visible?.intercept_) return;
	let route: string | null = null;
	let retried = false;
	const capture = (r: any) => {
		if (typeof r === 'string') route = r;
	};
	visible.intercept_((change: any) => {
		if (!change.newValue || uiMode !== 7) return change;
		route = null;
		const previous = m.store.m_fnNavigateToPage;
		m.store.m_fnNavigateToPage = capture;
		setTimeout(() => {
			if (m.store.m_fnNavigateToPage === capture) m.store.m_fnNavigateToPage = previous;
			if (route || retried) {
				retried = false;
				showRequested(route);
				return;
			}
			// Ouverte sans page : la dernière page demandée, sinon le compte
			retried = true;
			try {
				m.store.SetVisibleAndNavigate(true, m.store.sTargetPage || 'Account');
			} catch {
				retried = false;
				showRequested(null);
			}
		}, 0);
		return null;
	});
	redirecting = true;
}

/** Contenu d'une page native, rendu par le composant de Steam (sa liste de pages est masquée : c'est notre colonne qui navigue). */
export function SteamSettingsPanel({ route }: { route: string }) {
	const m = steamSettingsModules();
	const nav = useRef<((r: string) => void) | null>(null);
	const [mounted, setMounted] = useState(route);
	const shown = useRef(route);
	useEffect(() => {
		if (route === shown.current) return;
		shown.current = route;
		if (nav.current) nav.current(route);
		else setMounted(route);
	}, [route]);
	if (!m) return null;
	const Dialog = m.Dialog;
	return (
		<div className="sp-steamset">
			<Dialog key={mounted} initialRoute={mounted} hideTopBar closeModal={() => {}} fnSetNavigateToPage={(fn: any) => (nav.current = fn)} />
		</div>
	);
}
