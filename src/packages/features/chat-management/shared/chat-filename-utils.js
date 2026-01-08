const HUMANIZED_TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}@\d{2}h\d{2}m\d{2}s\d{3}ms$/i

/**
 * Formats a chat file name for display, collapsing the default prefix
 * (`<character> - <timestamp>`) that SillyTavern generates.
 * @param {string} rawName - Chat file name (without extension)
 * @param {object} options
 * @param {string} [options.entityName] - Current character/group name
 * @returns {{ displayName: string, title: string }}
 */
export function formatChatFileNameDisplay(rawName, { entityName } = {}) {
	const name = typeof rawName === 'string' ? rawName.trim() : ''
	const entityLabel = typeof entityName === 'string' ? entityName.trim() : ''

	if (name && entityLabel) {
		const prefix = `${entityLabel} - `
		if (name.startsWith(prefix)) {
			const timestamp = name.slice(prefix.length)
			if (HUMANIZED_TIMESTAMP_PATTERN.test(timestamp)) {
				return { displayName: timestamp, title: name }
			}
		}
	}

	return { displayName: name, title: name }
}
