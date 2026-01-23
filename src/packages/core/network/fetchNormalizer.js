const FETCH_NORMALIZER_KEY = '__astra_hasPatchedFetch'
const SANITIZE_FILENAME_PATH = '/api/files/sanitize-filename'

/**
 * Normalizes problematic fetch URLs (e.g. ":7860/character_list") by attaching
 * the current location's protocol/hostname so the request becomes valid.
 * Mirrors the prior behavior but lives under packages/core.
 */
function isSanitizeFilenameRequest(inputUrl, locationOrigin) {
	if (!inputUrl || typeof inputUrl !== 'string') return false

	try {
		const resolved = new URL(inputUrl, locationOrigin)
		return resolved.pathname === SANITIZE_FILENAME_PATH
	} catch {
		return inputUrl.includes(SANITIZE_FILENAME_PATH)
	}
}

function parseSanitizeFilenameBody(body) {
	if (typeof body !== 'string' || !body.trim()) return null
	try {
		return JSON.parse(body)
	} catch {
		return null
	}
}

function shouldStubSanitizeFilename(input, init, locationOrigin) {
	const url = typeof input === 'string' ? input : input?.url
	if (!isSanitizeFilenameRequest(url, locationOrigin)) return false
	const payload = parseSanitizeFilenameBody(init?.body)
	if (!payload) return false
	const fileName = typeof payload.fileName === 'string' ? payload.fileName.trim() : ''
	return !fileName
}

function createEmptySanitizeResponse() {
	return Promise.resolve(
		new Response(JSON.stringify({ fileName: '' }), {
			status: 200,
			headers: { 'Content-Type': 'application/json' },
		}),
	)
}

export function installFetchNormalizer() {
	if (globalThis[FETCH_NORMALIZER_KEY]) return

	const root = typeof window !== 'undefined' ? window : globalThis
	if (!root || typeof root.fetch !== 'function') return

	const { fetch: originalFetch, location } = root
	if (!location) return

	const { protocol, hostname, port } = location

	const resolveBarePortUrl = inputUrl => {
		if (!inputUrl || typeof inputUrl !== 'string') return inputUrl
		const trimmed = inputUrl.trim()
		if (!trimmed) return inputUrl

		// Already absolute (includes protocol), return as-is.
		if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) return trimmed

		// Handle URLs that start with just a port, e.g. ":7860/character_list".
		const barePortMatch = /^:(\d+)(\/.*)?$/i.exec(trimmed)
		if (barePortMatch) {
			const [, barePort, path = ''] = barePortMatch
			const host = hostname || 'localhost'
			return `${protocol}//${host}:${barePort}${path}`
		}

		// Handle hosts without protocol (localhost:7860, 127.0.0.1:7860, etc.)
		const hostWithoutSchemeMatch = /^(localhost|\d{1,3}(?:\.\d{1,3}){3})(:\d+)?(\/.*)?$/i.exec(trimmed)
		if (hostWithoutSchemeMatch) {
			return `${protocol}//${trimmed}`
		}

		// Handle URLs starting with "//" (scheme-relative).
		if (trimmed.startsWith('//')) {
			return `${protocol}${trimmed}`
		}

		// For bare paths ("/api/..." or "api/..."), leave them untouched.
		return inputUrl
	}

	root.fetch = function patchedFetch(input, init) {
		let normalizedInput = input
		try {
			if (typeof input === 'string') {
				normalizedInput = resolveBarePortUrl(input)
			} else if (typeof Request !== 'undefined' && input instanceof Request) {
				const normalizedUrl = resolveBarePortUrl(input.url)
				if (normalizedUrl !== input.url) {
					normalizedInput = new Request(normalizedUrl, input)
				}
			}
		} catch (error) {
			console.warn('[AstraProjecta] Failed to normalize fetch input', error)
		}

		if (shouldStubSanitizeFilename(normalizedInput, init, location?.origin)) {
			return createEmptySanitizeResponse()
		}

		return originalFetch.call(this, normalizedInput, init)
	}

	globalThis[FETCH_NORMALIZER_KEY] = true

	// Preserve a way to restore or inspect the original fetch if needed.
	root.AstraProjecta = root.AstraProjecta || {}
	root.AstraProjecta.originalFetch = originalFetch
	root.AstraProjecta.fetchPatched = true
	root.AstraProjecta.fetchNormalizerPort = port || null
}
