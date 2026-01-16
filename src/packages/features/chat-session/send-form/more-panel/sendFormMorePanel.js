import {
	ensureMoreButton,
	ensureMoreSection,
	measureMoreSectionHeight,
} from './anchors.js'
import { createContentSizeWatcher } from './contentSizeWatcher.js'
import { createQuickRepliesBridge } from './quickRepliesBridge.js'
import {
	renderSendFormMoreTabsView,
	destroySendFormMoreTabsView,
} from './morePanelView.js'

const LOG_PREFIX = '[AstraProjecta]'
const OPEN_CLASS = 'is-open'

const enqueueMicrotask =
	typeof queueMicrotask === 'function' ? queueMicrotask : (cb => Promise.resolve().then(cb))
const requestNextFrame = typeof requestAnimationFrame === 'function'
	? requestAnimationFrame
	: (cb) => setTimeout(cb, 16)

function createSendFormMorePanelController({ document }) {
	let buttonRef = null
	let sectionRef = null
	let innerRef = null
	let tabsView = null
	let quickRepliesBridge = null
	let generalContentWatcher = null
	let isExpanded = false
	let isHydrating = false

	const detachButtonListener = () => {
		if (buttonRef) {
			buttonRef.removeEventListener('click', handleToggle)
		}
	}

	const teardownView = () => {
		tabsView = destroySendFormMoreTabsView(tabsView)
		if (quickRepliesBridge) {
			quickRepliesBridge.destroy()
			quickRepliesBridge = null
		}
		if (generalContentWatcher) {
			generalContentWatcher.destroy()
			generalContentWatcher = null
		}
	}

	const applyExpandedState = () => {
		if (buttonRef instanceof HTMLElement) {
			buttonRef.dataset.astraExpanded = String(isExpanded)
			buttonRef.setAttribute('aria-expanded', String(isExpanded))
		}

		if (!(sectionRef instanceof HTMLElement)) return

		const nextHeight = isExpanded ? measureMoreSectionHeight(sectionRef) : 0
		sectionRef.style.maxHeight = `${nextHeight}px`
		sectionRef.classList.toggle(OPEN_CLASS, isExpanded)
		sectionRef.setAttribute('aria-hidden', isExpanded ? 'false' : 'true')
	}

	const refreshExpandedHeight = () => {
		if (!isExpanded) return
		requestNextFrame(() => applyExpandedState())
	}

	const renderTabs = () => {
		if (!(innerRef instanceof HTMLElement)) return

		if (!quickRepliesBridge) {
			quickRepliesBridge = createQuickRepliesBridge({
				document,
				onContentChanged: refreshExpandedHeight,
			})
		}

		if (!generalContentWatcher) {
			generalContentWatcher = createContentSizeWatcher(refreshExpandedHeight)
		}

		tabsView = renderSendFormMoreTabsView({
			container: innerRef,
			onValueChange: refreshExpandedHeight,
			onQuickRepliesHost: (node) => {
				quickRepliesBridge?.setHost(node)
				refreshExpandedHeight()
			},
			onGeneralHost: (node) => {
				generalContentWatcher?.setTarget(node)
				refreshExpandedHeight()
			},
		}, tabsView)
	}

	const handleToggle = () => {
		isExpanded = !isExpanded
		if (isExpanded) {
			requestNextFrame(() => applyExpandedState())
		} else {
			applyExpandedState()
		}
	}

	const hydrate = () => {
		isHydrating = false
		let hasRendered = false

		try {
			const nextButton = ensureMoreButton(document)
			const nextSectionBits = ensureMoreSection(document)

			if (!nextButton || !nextSectionBits) {
				detachButtonListener()
				teardownView()
				buttonRef = null
				sectionRef = null
				innerRef = null
				return false
			}

			detachButtonListener()
			buttonRef = nextButton
			sectionRef = nextSectionBits.section
			innerRef = nextSectionBits.inner
			buttonRef.addEventListener('click', handleToggle)

			const datasetExpanded = buttonRef.dataset?.astraExpanded
			if (datasetExpanded !== undefined) {
				isExpanded = datasetExpanded === 'true'
			}

			renderTabs()
			applyExpandedState()
			hasRendered = true
			return true
		} catch (error) {
			console.error(LOG_PREFIX, 'Failed to hydrate More panel', error)
			return false
		} finally {
			if (!hasRendered) {
				detachButtonListener()
			}
		}
	}

	const queueHydrate = () => {
		if (isHydrating) return
		isHydrating = true
		enqueueMicrotask(() => {
			void hydrate()
		})
	}

	const destroy = () => {
		detachButtonListener()
		teardownView()
		buttonRef = null
		sectionRef = null
		innerRef = null
		tabsView = null
		isExpanded = false
		isHydrating = false
	}

	return {
		hydrate,
		queueHydrate,
		destroy,
	}
}

export function initializeSendFormMorePanel({ document }) {
	if (!document) return null

	const controller = createSendFormMorePanelController({ document })

	const observer = new MutationObserver(() => {
		controller.queueHydrate()
	})

	observer.observe(document.body, { childList: true, subtree: true })
	controller.hydrate()

	return {
		destroy: () => {
			observer.disconnect()
			controller.destroy()
		},
	}
}
