import { getMobileMediaQuery, MOBILE_MEDIA_QUERY } from '@/packages/core/utils/device.js'

const DEFAULT_POPUP_SELECTOR = '#completion_prompt_manager_popup'
const DEFAULT_DESKTOP_HOST_SELECTOR = '#mainContentWrapper'
const DEFAULT_MOBILE_ROOT_SELECTOR = '#tabs-ai--root'
const DEFAULT_MOBILE_PANELS_SELECTOR = '#tabs-ai--panels'

function resolveTarget(target, fallback, documentRef) {
	if (typeof target === 'function') {
		try {
			const resolved = target({ document: documentRef })
			if (resolved) return resolved
		} catch {
			// no-op
		}
	}
	if (target && typeof target === 'object' && target.nodeType === 1) return target
	if (typeof target === 'string' && documentRef?.querySelector) return documentRef.querySelector(target)
	return typeof fallback === 'function' ? fallback() : null
}

/**
 * Relocate the completion prompt popup based on viewport.
 * - Desktop: append to the configured desktop host (defaults to #mainContentWrapper).
 * - Mobile: append under the configured mobile root (defaults to #tabs-ai--root, after panels when present).
 * Returns a disposable controller.
 */
export function createCompletionPopupMover({
	tabsRoot,
	popupHost,
	desktopHost,
	mobileHost,
	panelsHost,
	popupSelector = DEFAULT_POPUP_SELECTOR,
	desktopHostSelector = DEFAULT_DESKTOP_HOST_SELECTOR,
	mobileRootSelector = DEFAULT_MOBILE_ROOT_SELECTOR,
	mobilePanelsSelector = DEFAULT_MOBILE_PANELS_SELECTOR,
	mediaQueryList,
	getMediaQuery = getMobileMediaQuery,
	mobileMediaQuery = MOBILE_MEDIA_QUERY,
	documentRef = typeof document !== 'undefined' ? document : null,
} = {}) {
	const doc = documentRef ?? null
	const win = doc?.defaultView ?? (typeof window !== 'undefined' ? window : null)

	const tabsRootEl = tabsRoot ?? null
	if (tabsRootEl && !tabsRootEl.id && typeof mobileRootSelector === 'string' && mobileRootSelector.startsWith('#')) {
		tabsRootEl.id = mobileRootSelector.slice(1)
	}

	const media =
		mediaQueryList ||
		(typeof getMediaQuery === 'function' ? getMediaQuery() : null) ||
		(win?.matchMedia ? win.matchMedia(mobileMediaQuery) : null)
	let disposed = false
	let observer = null

	const getPopup = () =>
		resolveTarget(popupHost, () => doc?.querySelector(popupSelector), doc)
	const getDesktopHost = () =>
		resolveTarget(desktopHost, () => doc?.querySelector(desktopHostSelector), doc)
	const getMobileRoot = () =>
		resolveTarget(mobileHost || tabsRootEl, () => doc?.querySelector(mobileRootSelector) || tabsRootEl, doc)
	const getPanels = () =>
		resolveTarget(panelsHost, () => doc?.querySelector(mobilePanelsSelector), doc)

	const placeForDesktop = () => {
		const popup = getPopup()
		const main = getDesktopHost()
		if (!popup || !main) return
		if (popup.parentElement !== main) {
			main.appendChild(popup)
		}
	}

	const placeForMobile = () => {
		const popup = getPopup()
		const root = getMobileRoot()
		if (!popup || !root) return

		const panels = getPanels()
		if (panels && panels.parentElement === root) {
			if (panels.nextSibling) {
				if (popup !== panels.nextSibling) {
					root.insertBefore(popup, panels.nextSibling)
				}
			} else {
				root.appendChild(popup)
			}
		} else if (popup.parentElement !== root) {
			root.appendChild(popup)
		}
	}

	const reposition = () => {
		if (disposed) return
		if (media?.matches) placeForMobile()
		else placeForDesktop()
	}

	try { media?.addEventListener?.('change', reposition) } catch (_) {}
	if (win?.addEventListener) {
		win.addEventListener('orientationchange', reposition)
	}

	const watchedSelectors = [
		popupSelector,
		desktopHostSelector,
		mobileRootSelector,
		mobilePanelsSelector,
	].filter(Boolean)

	if (doc?.body && typeof MutationObserver !== 'undefined') {
		observer = new MutationObserver(mutations => {
			for (const m of mutations) {
				if (m.type !== 'childList') continue
				const added = [...m.addedNodes].filter(n => n && n.nodeType === 1)
				const relevant = added.some(node => {
					if (typeof node.matches === 'function' && watchedSelectors.some(sel => node.matches(sel))) return true
					if (typeof node.querySelector === 'function' && watchedSelectors.some(sel => node.querySelector(sel))) return true
					return false
				})
				if (relevant) {
					reposition()
					break
				}
			}
		})
		observer.observe(doc.body, { childList: true, subtree: true })
	}

	reposition()

	return {
		dispose() {
			if (disposed) return
			disposed = true
			try { media?.removeEventListener?.('change', reposition) } catch (_) {}
			if (win?.removeEventListener) {
				win.removeEventListener('orientationchange', reposition)
			}
			if (observer) observer.disconnect()
		},
	}
}
