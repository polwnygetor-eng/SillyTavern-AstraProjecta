/**
 * Ports Character Management drawers into provided hosts.
 */
export function portCharacterManageDrawer({ portDrawerInto, host } = {}) {
	if (typeof portDrawerInto !== 'function' || !host) return null
	return portDrawerInto('right-nav-panel', host)
}

export function portCharacterAdvancedDrawer({ portDrawerInto, host } = {}) {
	if (typeof portDrawerInto !== 'function' || !host) return null
	const drawer = portDrawerInto('character_popup', host)
	if (drawer) {
		// Mirror legacy inline styles to ensure visibility.
		drawer.style.cssText += 'display: flex !important; opacity: 1 !important;'
	}
	return drawer
}
