import { initializeAstraRuntime } from '@/packages/core/runtime/initializeRuntime.js'

/**
 * Shared bootstrap entry used by product assemblies.
 * Desktop currently consumes the legacy Astra runtime;
 * mobile entry will layer on this once the mobile shell is ported.
 */
export function bootstrapAstraApp() {
	return initializeAstraRuntime()
}
