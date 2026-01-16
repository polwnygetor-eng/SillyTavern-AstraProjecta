/**
 * Ports the SillyTavern Persona Management drawer into the provided host.
 */
export function portPersonaManagementDrawer({ portDrawerInto, host } = {}) {
	if (typeof portDrawerInto !== 'function' || !host) return null
	return portDrawerInto('PersonaManagement', host)
}
