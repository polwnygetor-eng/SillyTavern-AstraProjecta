import { createDesktopRuntime } from '@/app/desktop/runtime.js'
import './styles/globals.css'
import './styles/astra.css'

function bootstrapAstraProjecta() {
	const runtime = createDesktopRuntime()
	if (!runtime) {
		console.error('[AstraProjecta] Failed to initialize runtime.')
	}
}

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', bootstrapAstraProjecta, { once: true })
} else {
	bootstrapAstraProjecta()
}
