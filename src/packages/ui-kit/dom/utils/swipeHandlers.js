const MOBILE_MEDIA_QUERY = '(max-width: 600px)'
let mediaQueryList = null

function getMobileMediaQuery() {
	if (!mediaQueryList && typeof window !== 'undefined') {
		mediaQueryList = window.matchMedia(MOBILE_MEDIA_QUERY)
	}
	return mediaQueryList
}

function isMobile() {
	const mql = getMobileMediaQuery()
	return mql ? mql.matches : false
}

/**
 * Attaches swipe and wheel handlers to an element for horizontal navigation, optimized for mobile.
 * @param {HTMLElement} el
 * @param {{ onLeft?: function, onRight?: function, shouldStart?: function(Event): boolean }} param1
 */
function attachSwipeHandlers(el, { onLeft, onRight, shouldStart } = {}) {
	let startX = 0
	let startY = 0
	let dragging = false
	const threshold = 30
	const wheelDeltaX = 25
	const canStart = shouldStart ?? defaultShouldStart

	el.addEventListener(
		'touchstart',
		e => {
			if (!isMobile()) return
			if (!canStart(e)) return
			const t = e.touches[0]
			startX = t.clientX
			startY = t.clientY
			dragging = true
		},
		{ passive: true },
	)

	el.addEventListener(
		'touchmove',
		e => {
			if (!dragging || !isMobile()) return
			const t = e.touches[0]
			const dx = t.clientX - startX
			const dy = t.clientY - startY
			if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > threshold) {
				dragging = false
				dx < 0 ? onLeft?.() : onRight?.()
			}
		},
		{ passive: true },
	)

	el.addEventListener('touchend', () => {
		dragging = false
	})

	el.addEventListener('mousedown', e => {
		if (e.button !== 0 || !isMobile()) return
		if (!canStart(e)) return
		startX = e.clientX
		startY = e.clientY
		dragging = true
	})

	window.addEventListener('mousemove', e => {
		if (!dragging || !isMobile()) return
		const dx = e.clientX - startX
		const dy = e.clientY - startY
		if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > threshold) {
			dragging = false
			dx < 0 ? onLeft?.() : onRight?.()
		}
	})

	window.addEventListener('mouseup', () => {
		dragging = false
	})

	el.addEventListener(
		'wheel',
		e => {
			if (!isMobile()) return
			if (!canStart(e)) return
			if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > wheelDeltaX) {
				e.deltaX > 0 ? onLeft?.() : onRight?.()
			}
		},
		{ passive: true },
	)
}

function defaultShouldStart(e) {
	const path = typeof e?.composedPath === 'function' ? e.composedPath() : [e?.target]
	for (const node of path) {
		const el = node && node.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement
		if (!el) continue
		if (el.closest('[data-swipe-exempt]')) return false
		if (isInteractive(el)) return false
	}
	return true
}

function isInteractive(el) {
	if (!(el instanceof HTMLElement)) return false
	if (el.matches('input, textarea, select, option, button, label, a')) return true
	if (el.matches('[role="slider"], [role="button"], [role="option"], [role="tab"], [role="textbox"]')) return true
	if (el.matches('[contenteditable], [contenteditable="true"], [contenteditable="plaintext-only"]')) return true
	if (el.matches('details, summary')) return true
	return false
}

export { attachSwipeHandlers, isMobile, getMobileMediaQuery }
