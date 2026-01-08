export function installStreamingAbortGuard({ getContext }) {
	if (typeof getContext !== 'function') return

	const ctx = getContext()
	if (!ctx?.eventSource || !ctx?.event_types) return

	const { eventSource, event_types } = ctx

	if (typeof eventSource?.once === 'function') {
		eventSource.once(event_types?.APP_READY, () => {
			if (typeof ctx?.abort === 'function') {
				ctx.abort()
			}
		})
	}
}
