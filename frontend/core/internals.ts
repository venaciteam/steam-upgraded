// Instances internes de Steam devenues inaccessibles.
// Depuis la version 1797451042 (décembre 2026), Steam livre son interface en modules ES. Millennium 3.7 exporte les
// fonctions et classes de haut niveau de chaque morceau, mais pas les variables : l'instance unique d'un magasin
// (« var t3 = new e3 ») reste enfermée dans son morceau. On retrouve sa classe, puis on note `this` au passage d'une
// lecture provoquée par une fonction exportée qui lit cette instance.
import { findModuleExport } from 'millennium';

/** Exécute une fois un hook de Steam (ou toute fonction qui doit tourner pendant un rendu React), dans une racine React
 *  détachée de l'affichage, effets compris, puis la démonte. Renvoie false si le rendu a échoué. */
export function runInRender(fn: () => void): boolean {
	const w = window as any;
	const React = w.SP_REACT;
	const ReactDOM = w.SP_REACTDOM;
	if (!React?.createElement || !ReactDOM?.createRoot || !ReactDOM?.flushSync) return false;
	let ok = false;
	function Probe(): null {
		try {
			fn();
			ok = true;
		} catch {}
		return null;
	}
	try {
		const root = ReactDOM.createRoot(document.createElement('div'));
		ReactDOM.flushSync(() => root.render(React.createElement(Probe)));
		// fait passer les effets (useEffect) en attente avant le démontage
		ReactDOM.flushSync(() => {});
		root.unmount();
	} catch {}
	return ok;
}

/**
 * Instance de `Cls` gardée dans une variable non exportée de Steam : le membre `prop` de son prototype est remplacé le
 * temps de `trigger`, qui doit provoquer un accès à `instance.prop`, puis toujours remis.
 * - accesseur (`get`) : lu normalement, on note `this` au passage ;
 * - méthode : si `stub` est donné, l'appel est remplacé par `stub()` (aucun effet chez Steam), sinon la méthode d'origine
 *   est appelée après avoir noté `this`.
 * `prop` doit être sur le prototype (pas une propriété ou une action liée de mobx, posées sur l'instance).
 */
export function captureInstance(Cls: any, prop: string, trigger: () => void, stub?: () => any): any {
	const proto = Cls?.prototype;
	const desc = proto && Object.getOwnPropertyDescriptor(proto, prop);
	if (!desc?.configurable || !(desc.get || typeof desc.value === 'function')) return null;
	let found: any = null;
	try {
		if (desc.get) {
			Object.defineProperty(proto, prop, {
				...desc,
				get() {
					found ||= this;
					return desc.get!.call(this);
				},
			});
		} else {
			Object.defineProperty(proto, prop, {
				...desc,
				value(...args: any[]) {
					found ||= this;
					return stub ? stub() : desc.value.apply(this, args);
				},
			});
		}
		trigger();
	} catch {
	} finally {
		Object.defineProperty(proto, prop, desc);
	}
	return found;
}

/** Source d'une fonction (chaîne vide sinon), pour reconnaître une fonction de Steam à son code. */
export function src(e: any): string {
	if (typeof e !== 'function') return '';
	try {
		return Function.prototype.toString.call(e);
	} catch {
		return '';
	}
}

// ---------- Messages des services de Steam ----------

let initMessage: any;

/** Fabrique de Steam qui construit un message de service à partir d'un objet (`InitFromObject(Classe, objet)`). */
export function steamMessageInit(): any {
	initMessage ||= findModuleExport((e: any) => typeof e === 'function' && /InitFromObject\(/.test(String(e)) && /strDebugSource/.test(String(e))) || null;
	return initMessage;
}

const protoClasses = new Map<string, any>();

/** Classe d'un message protobuf de Steam, par son nom (`CWishlist_AddToWishlist_Request`…). */
export function protoClass(name: string): any {
	if (protoClasses.has(name)) return protoClasses.get(name);
	const found =
		findModuleExport((e: any) => {
			const get = typeof e === 'function' ? e.prototype?.getClassName : null;
			if (typeof get !== 'function') return false;
			try {
				return get.call(e.prototype) === name;
			} catch {
				return false;
			}
		}) || null;
	if (found) protoClasses.set(name, found);
	return found;
}
