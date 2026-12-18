// Noms de classes lisibles de Steam (.TopBar, .TitleBarControls, .BottomBar…), dont dépendent notre thème et nos sélecteurs.
// Steam ne livre que des noms hachés (« _3cykd-VfN_xBxf3Qxriccm », ou « d6lC1DgobB8- » depuis la version 1797451042).
// Avec l'ancienne interface de Steam (un seul paquet webpack), Millennium réécrit sous Windows et Linux les modules CSS
// pour y ajouter le nom lisible (« _3cykd… TitleBarControls ») ; sur macOS, et sous Windows depuis que Steam livre son
// interface en modules ES (décembre 2026), ce mécanisme n'agit plus.
// Ici, l'équivalent côté page : on lit la correspondance haché → lisible dans les modules déjà chargés de Steam, et on ajoute
// le nom lisible aux éléments de chaque fenêtre. Ne fait rien si Millennium a déjà ajouté les noms.
const w = window as any;

/** Nom haché de Steam : règle de Millennium (loopback/src/css_classes.rs) pour l'ancien format, plus le format court
 *  des modules ES (11 ou 12 caractères suivis d'un tiret : « d6lC1DgobB8- », « _1vRnipgcEJM- »). */
function isCssHash(s: string): boolean {
	if (!/^[A-Za-z0-9_-]+$/.test(s)) return false;
	if (s.length >= 12 && s.length <= 13 && s.endsWith('-')) return true;
	if (s.length < 18 || s.length > 30) return false;
	const digit = /[0-9]/.test(s);
	const upper = /[A-Z]/.test(s);
	return digit || /[A-Z]{2}/.test(s) || (s.includes('-') && (digit || upper));
}

let req: any = null; // ancienne interface : fonction require de webpack
let esm = false; // interface en modules ES
let ready = false;
const map = new Map<string, string[]>();
const seen = new Set<string>();
const misses = new Set<string>();
let native = false;
const docs = new Set<Document>();

/** Ajoute les correspondances d'un module CSS (objet nom lisible → nom haché). Renvoie true si une est nouvelle. */
function addModule(m: any): boolean {
	if (!m || typeof m !== 'object' || Array.isArray(m)) return false;
	let keys: string[];
	try {
		keys = Object.keys(m);
	} catch {
		return false;
	}
	let added = false;
	for (const k of keys) {
		let v: any;
		try {
			v = Object.getOwnPropertyDescriptor(m, k)?.value;
		} catch {
			continue;
		}
		if (typeof v !== 'string') continue;
		const parts = v.split(' ');
		// Millennium est passé par là (« haché lisible ») : rien à faire sur cette plateforme
		if (parts.length > 1 && parts[1] === k && isCssHash(parts[0])) native = true;
		const h = parts[0];
		if (!isCssHash(h) || h === k) continue;
		const list = map.get(h);
		if (!list) map.set(h, [k]);
		else if (!list.includes(k)) list.push(k);
		else continue;
		added = true;
	}
	return added;
}

/** Ancienne interface : chaque module est demandé à webpack, qui renvoie celui déjà évalué (comme le SDK de Millennium).
 *  Les identifiants nouveaux viennent des morceaux chargés plus tard. */
function refreshWebpack(): boolean {
	if (!req?.m) return false;
	let added = false;
	for (const id of Object.keys(req.m)) {
		if (seen.has(id)) continue;
		seen.add(id);
		let m: any;
		try {
			m = req(id);
		} catch {
			continue;
		}
		if (addModule(m)) added = true;
	}
	return added;
}

/** Interface en modules ES : les modules CSS n'existent plus dans les fichiers de Steam (classes compilées en dur). Le SDK de
 *  Millennium 3.7 reconstruit la table nom lisible → nom haché (sa table embarquée, recoupée avec les feuilles de style
 *  chargées) et l'expose en `classMapList`. Table fixée au démarrage : une seule lecture. */
let esmRead = false;
function refreshEsm(): boolean {
	if (esmRead) return false;
	const list = w.MILLENNIUM_API?.classMapList;
	if (!Array.isArray(list)) return false;
	esmRead = true;
	let added = false;
	for (const m of list) if (addModule(m)) added = true;
	return added;
}

/** Table brute embarquée dans le SDK de Millennium 3.7 (`CLASS_MAP_MODULES`, générée sur cette interface de Steam).
 *  Pour `classMapList`, Millennium remplace un nom par sa forme littérale dès qu'une feuille de style l'emploie quelque part
 *  (`.TitleBar` des discussions) : on y perd le nom haché de la barre du haut (`TitleBar` = `oLRWSnXHl10-`), dont dépendent
 *  le thème et la barre de navigation. La table brute n'étant pas exportée, on la relit dans le fichier du SDK, servi en local
 *  par Millennium (`https://millennium.ftp/<jeton>/chunks/…`), au format minifié `{n:"Noms",v:{Nom:"haché","nom-x":"haché"}}`. */
async function readMillenniumTable(): Promise<void> {
	const urls = performance
		.getEntriesByType('resource')
		.map((e) => e.name)
		.filter((u) => /^https:\/\/millennium\.ftp\/(?!star\/)[^?]+\.js(\?|$)/.test(u));
	for (const u of urls) {
		let text: string;
		try {
			text = await (await fetch(u)).text();
		} catch {
			continue;
		}
		if (!text.includes('{n:"')) continue;
		const block = /\{n:"[^"]*",v:[{]([^{}]*)[}][}]/g;
		let b: RegExpExecArray | null;
		while ((b = block.exec(text))) {
			const mod: Record<string, string> = {};
			const pair = /(?:"([^"]+)"|([A-Za-z_$][\w$]*)):"([^"]*)"/g;
			let p: RegExpExecArray | null;
			while ((p = pair.exec(b[1]))) mod[p[1] ?? p[2]] = p[3];
			addModule(mod);
		}
		return;
	}
}

/** Lit les modules CSS chargés depuis la dernière lecture. Renvoie true si de nouvelles correspondances sont apparues. */
function refreshMap(): boolean {
	return esm ? refreshEsm() : refreshWebpack();
}

let refreshTimer: any = null;
function scheduleRefresh() {
	if (refreshTimer) return;
	refreshTimer = setTimeout(() => {
		refreshTimer = null;
		if (!refreshMap()) return;
		misses.clear();
		for (const d of docs) aliasTree(d.documentElement);
	}, 300);
}

function aliasEl(el: Element) {
	const cl = el.classList;
	if (!cl || !cl.length) return;
	let add: string[] | null = null;
	for (let i = 0; i < cl.length; i++) {
		const c = cl[i];
		const keys = map.get(c);
		if (keys) {
			for (const k of keys) if (!cl.contains(k)) (add ||= []).push(k);
		} else if (!misses.has(c) && isCssHash(c)) {
			// Module chargé après la dernière lecture (fenêtre ou page ouverte plus tard)
			misses.add(c);
			scheduleRefresh();
		}
	}
	if (add) cl.add(...add);
}

function aliasTree(root: Element | null | undefined) {
	if (!root) return;
	aliasEl(root);
	root.querySelectorAll?.('[class]').forEach(aliasEl);
}

function watch(doc: Document | null | undefined) {
	if (!doc?.documentElement || docs.has(doc)) return;
	const MO = (doc.defaultView as any)?.MutationObserver;
	if (!MO) return;
	docs.add(doc);
	aliasTree(doc.documentElement);
	const observer = new MO((records: MutationRecord[]) => {
		for (const r of records) {
			if (r.type === 'attributes') aliasEl(r.target as Element);
			else r.addedNodes.forEach((n) => n.nodeType === 1 && aliasTree(n as Element));
		}
	});
	observer.observe(doc.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
	doc.defaultView?.addEventListener('unload', () => {
		observer.disconnect();
		docs.delete(doc);
	});
}

/** À appeler tôt : avant le thème et la barre du haut, qui cherchent ces noms. */
export async function initClassAliases() {
	if (w.webpackChunksteamui) {
		try {
			w.webpackChunksteamui.push([[Symbol('steamupgraded-aliases')], {}, (r: any) => (req = r)]);
		} catch {
			return;
		}
	} else {
		esm = true;
		await readMillenniumTable().catch(() => {});
	}
	refreshMap();
	if (native || !map.size) return;
	ready = true;
	for (const p of w.g_PopupManager?.GetPopups?.() || []) watch(p.window?.document);
	w.g_PopupManager?.AddPopupCreatedCallback?.((p: any) => setTimeout(() => watch(p.window?.document), 0));
}

/**
 * Fenêtre absente de g_PopupManager (menu Steam, accès rapide, notifications de Big Picture) : y poser aussi les noms
 * lisibles. Sans effet quand Millennium les pose lui-même (ancienne interface sous Windows et Linux) ou avant initClassAliases.
 */
export function watchClassAliases(doc: Document | null | undefined) {
	if (native || !ready) return;
	watch(doc);
}

/** Pour le diagnostic : vrai si nos alias tournent (macOS, modules ES), faux si Millennium s'en charge. */
export function classAliasesActive(): boolean {
	return !native && docs.size > 0;
}
