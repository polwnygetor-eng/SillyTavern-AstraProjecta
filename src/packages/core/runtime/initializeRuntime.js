import { installFetchNormalizer } from '@/packages/core/network/fetchNormalizer.js'
import { createBootstrapRuntime } from './bootstrapRuntime.js'

let hasBootstrapped = false
let bootstrapRuntime = null

/**
 * Initializes the Astra runtime once and returns the live instance.
 * Kept thin so we can later swap in product-specific bootstraps
 * without touching the extension entrypoint.
 */
export function initializeAstraRuntime() {
	if (hasBootstrapped) return bootstrapRuntime
	hasBootstrapped = true

	installFetchNormalizer()

	bootstrapRuntime = createBootstrapRuntime()
	return bootstrapRuntime
}
