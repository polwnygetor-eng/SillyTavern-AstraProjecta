export function createQuickRepliesBridge({ document, onContentChanged }) {
	let host = null
	let observer = null

	const notify = () => {
		if (typeof onContentChanged === 'function') {
			onContentChanged()
		}
	}

	const tryMove = () => {
		if (!host || !document) return
		const qrBar = document.getElementById('qr--bar')
		if (!(qrBar instanceof HTMLElement)) return
		if (qrBar.parentElement === host) return
		host.append(qrBar)
		notify()
	}

	const startObserver = () => {
		if (observer || !document?.body) return
		observer = new MutationObserver(() => {
			tryMove()
		})
		observer.observe(document.body, { childList: true, subtree: true })
	}

	return {
		setHost: (nextHost) => {
			host = nextHost instanceof HTMLElement ? nextHost : null
			if (host) {
				startObserver()
				tryMove()
			} else if (observer) {
				observer.disconnect()
				observer = null
			}
		},
		refresh: tryMove,
		destroy: () => {
			if (observer) observer.disconnect()
			observer = null
			host = null
		},
	}
}
