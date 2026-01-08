const LOG_PREFIX = '[AstraProjecta]'

function resolveContextGetter() {
	const getter = globalThis?.SillyTavern?.getContext
	return typeof getter === 'function' ? getter.bind(globalThis.SillyTavern) : null
}

function resolveContextInstance(getContext) {
	if (typeof getContext !== 'function') {
		return { context: null, error: null }
	}
	try {
		return { context: getContext(), error: null }
	} catch (error) {
		return { context: null, error }
	}
}

/**
 * Resolves the SillyTavern context and key DOM anchors.
 * Kept in core so product assemblies can share a single adapter surface.
 */
export function getBootstrapContext() {
	const getContext = resolveContextGetter()
	const { context, error: contextError } = resolveContextInstance(getContext)

	const dom = {
		sheld: /** @type {HTMLDivElement|null} */ (document.getElementById('sheld')),
		chat: /** @type {HTMLDivElement|null} */ (document.getElementById('chat')),
	}

	const helpers = {
		getContext,
		hasContext: Boolean(getContext),
		logMissingContext: () => {
			const message = `${LOG_PREFIX} SillyTavern context unavailable.`
			if (contextError) {
				console.error(message, contextError)
			} else {
				console.error(message)
			}
		},
	}

	return { context, dom, helpers }
}
