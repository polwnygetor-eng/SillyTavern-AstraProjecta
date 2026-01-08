export function installCharacterImportDropGuard({ host }) {
	if (!host) return

	const handleDragOver = event => {
		if (event?.dataTransfer) {
			event.dataTransfer.dropEffect = 'none'
		}
		event?.preventDefault?.()
	}

	const handleDrop = event => {
		event?.preventDefault?.()
	}

	host.addEventListener('dragover', handleDragOver, { passive: false })
	host.addEventListener('drop', handleDrop, { passive: false })
}
