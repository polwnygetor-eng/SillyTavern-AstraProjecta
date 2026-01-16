/**
 * Bridge for the SillyTavern Backgrounds drawer.
 * Ports the legacy drawer into a provided host element so products
 * (desktop/mobile) can choose where it lives (right sidebar, overlay, etc.).
 */
export function portBackgroundDrawer({ portDrawerInto, host, fallbackHost } = {}) {
	if (typeof portDrawerInto !== 'function') return null
	const targetHost = host ?? fallbackHost
	if (!targetHost) return null
	return portDrawerInto('Backgrounds', targetHost)
}
