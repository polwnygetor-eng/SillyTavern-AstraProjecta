const HUMANIZED_TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}@\d{2}h\d{2}m\d{2}s(?:\d{3}ms)?$/i
const DEFAULT_NAME_WITH_TIMESTAMP_PATTERN = /^(.*?)(?:\s*-\s*)?(\d{4}-\d{2}-\d{2}@\d{2}h\d{2}m\d{2}s(?:\d{3}ms)?)(?:\.jsonl)?$/i
const CHECKPOINT_TOKEN = 'checkpoint #'
const BRANCH_TOKEN = 'branch #'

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

	if (name) {
		const normalized = name.toLowerCase().replace(/\.jsonl$/i, '')
		if (normalized.startsWith(CHECKPOINT_TOKEN) || normalized.startsWith(BRANCH_TOKEN)) {
			return { displayName: name, title: name }
		}

		const match = DEFAULT_NAME_WITH_TIMESTAMP_PATTERN.exec(name)
		if (match && HUMANIZED_TIMESTAMP_PATTERN.test(match[2])) {
			return { displayName: match[2], title: name }
		}
	}

	return { displayName: name, title: name }
}
