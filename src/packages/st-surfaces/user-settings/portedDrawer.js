/**
 * Ports the SillyTavern user settings drawer into the provided host.
 */
export function portUserSettingsDrawer({ portDrawerInto, host } = {}) {
	if (typeof portDrawerInto !== 'function' || !host) return null
	return portDrawerInto('user-settings-block', host)
}
