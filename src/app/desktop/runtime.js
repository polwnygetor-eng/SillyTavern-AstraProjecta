import { bootstrapAstraApp } from '@/app/shared/runtime.js'

/**
 * Desktop product entry.
 * Currently forwards to the legacy Astra runtime while we
 * migrate layout/router into the new app assembly.
 */
export function createDesktopRuntime() {
	return bootstrapAstraApp()
}
