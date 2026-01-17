import {
	getHomeRoute,
	subscribeHomeRouteStore,
} from '@/packages/features/home/state/homeRouteStore.js'
import {
	createMobileLayoutState,
	MOBILE_LAYOUT_CLASS,
	MOBILE_MAIN_VISIBLE_CLASS,
} from '../state/layoutState.js'
import { isMobileLayoutActive } from '../state/index.js'
import { createMobileOverlayHosts, createMobileMainCloseButton, createMobileNavRail } from '../ui/index.js'
import { getMobileMediaQuery, isMobile } from '../utils/index.js'

const MAIN_AREA_TAB_IDS = new Set(['home'])
const POPUP_CLOSE_GUARD_CLASS = 'astra-mobile-popup-closing'
const POPUP_CLOSE_GUARD_MS = 200
const LEGACY_POPUP_CLOSE_SELECTOR = '#dialogue_popup_ok, #dialogue_popup_cancel, #character_cross'

export function createMobileShellRuntime({
	appWrapper,
	contentColumn,
	leftSidebar,
	primaryBarLeft,
	getCurrentChatId,
	sidebarNavStore,
	setActiveSidebarTab,
	personaAvatarWatcher,
	getMobileMainVisiblePreference,
	setMobileMainVisiblePreference,
	showMainArea,
	hideMainArea,
	resetMainArea,
}) {
	const { overlayHost, sidebarHost, mainHost } = createMobileOverlayHosts()
	const mobileMainCloseButton = createMobileMainCloseButton()
	const layoutState = createMobileLayoutState({
		getCurrentChatId,
		hideMainArea,
		isLayoutActive: isMobileLayoutActive,
	})
	const syncMainVisibility = layoutState.syncMainVisibility
	const documentRef = globalThis.document ?? null
	let popupCloseGuardTimeout = null
	const getActiveNavTab = () => {
		if (!sidebarNavStore || typeof sidebarNavStore.getSnapshot !== 'function') {
			return null
		}
		const snapshot = sidebarNavStore.getSnapshot()
		return snapshot?.activeTab ?? null
	}
	const getContentColumnActiveTab = () => contentColumn?.getAttribute?.('data-active-main') ?? null
	const resolveMobileMainVisiblePreference = () => {
		if (typeof getMobileMainVisiblePreference !== 'function') return null
		const value = getMobileMainVisiblePreference()
		return typeof value === 'boolean' ? value : null
	}
	const persistMobileMainVisiblePreference = visible => {
		if (!isMobileLayoutActive()) return
		if (typeof setMobileMainVisiblePreference === 'function') {
			setMobileMainVisiblePreference(visible)
		}
	}
	const applyPopupCloseGuard = () => {
		if (!documentRef?.body) return
		if (!isMobileLayoutActive()) return
		documentRef.body.classList.add(POPUP_CLOSE_GUARD_CLASS)
		if (popupCloseGuardTimeout) {
			clearTimeout(popupCloseGuardTimeout)
		}
		popupCloseGuardTimeout = setTimeout(() => {
			documentRef.body.classList.remove(POPUP_CLOSE_GUARD_CLASS)
			popupCloseGuardTimeout = null
		}, POPUP_CLOSE_GUARD_MS)
	}
	const clearPopupCloseGuard = () => {
		if (!documentRef?.body) return
		if (popupCloseGuardTimeout) {
			clearTimeout(popupCloseGuardTimeout)
			popupCloseGuardTimeout = null
		}
		documentRef.body.classList.remove(POPUP_CLOSE_GUARD_CLASS)
	}
	const shouldShowMainAreaOnMobile = () => {
		const activeChatId = typeof getCurrentChatId === 'function' ? getCurrentChatId() : null
		if (!activeChatId) return false
		if (getContentColumnActiveTab() !== 'chat') return false
		const preference = resolveMobileMainVisiblePreference()
		if (preference === false) return false
		return true
	}
	let autoShowMainAreaPending = false
	const queueAutoShowMainArea = () => {
		const preference = resolveMobileMainVisiblePreference()
		autoShowMainAreaPending = preference !== false
	}
	const maybeAutoShowMainArea = () => {
		if (!autoShowMainAreaPending) return
		if (!isMobileLayoutActive()) return
		if (!shouldShowMainAreaOnMobile()) return
		autoShowMainAreaPending = false
		showMainAreaWithPreference({ persistPreference: false })
	}
	const applyMobileEntryVisibility = () => {
		if (shouldShowMainAreaOnMobile()) {
			autoShowMainAreaPending = false
			showMainAreaWithPreference({ persistPreference: false })
		} else {
			hideMainAreaWithPreference({ persistPreference: false })
		}
	}
	const showMainAreaWithPreference = ({ persistPreference = true } = {}) => {
		showMainArea()
		if (persistPreference) {
			persistMobileMainVisiblePreference(true)
		}
	}
	const hideMainAreaWithPreference = ({ persistPreference = true } = {}) => {
		hideMainArea()
		if (persistPreference) {
			persistMobileMainVisiblePreference(false)
		}
	}
	const attachPopupCloseGuard = () => {
		if (!documentRef || typeof documentRef.addEventListener !== 'function') return () => {}
		const onDialogClose = event => {
			const target = event?.target
			const dialogCtor = globalThis.HTMLDialogElement
			if (!target || (dialogCtor && !(target instanceof dialogCtor))) return
			if (!(target instanceof Element)) return
			if (target.tagName !== 'DIALOG' || !target.classList.contains('popup')) return
			applyPopupCloseGuard()
		}
		const onLegacyPopupClick = event => {
			const target = event?.target instanceof Element ? event.target : null
			if (!target) return
			if (!target.closest(LEGACY_POPUP_CLOSE_SELECTOR)) return
			applyPopupCloseGuard()
		}
		documentRef.addEventListener('close', onDialogClose, true)
		documentRef.addEventListener('cancel', onDialogClose, true)
		documentRef.addEventListener('click', onLegacyPopupClick, true)
		return () => {
			documentRef.removeEventListener('close', onDialogClose, true)
			documentRef.removeEventListener('cancel', onDialogClose, true)
			documentRef.removeEventListener('click', onLegacyPopupClick, true)
		}
	}

	const mobileNavRail = createMobileNavRail({
		document: documentRef,
		navStore: sidebarNavStore,
		onSelectTab: tabId => {
			if (!tabId) return
			const previousActiveTab = getActiveNavTab()
			if (typeof setActiveSidebarTab === 'function') {
				void setActiveSidebarTab(tabId)
			}
			if (previousActiveTab === tabId) {
				return
			}
			if (MAIN_AREA_TAB_IDS.has(tabId)) {
				showMainAreaWithPreference()
			} else {
				hideMainAreaWithPreference()
			}
		},
		personaAvatarWatcher,
	})

	let desktopNavRail = leftSidebar?.querySelector?.('#sidebarNavRail') ?? null
	let desktopNavPlaceholder = null
	let isMobileNavMounted = false
	let homeRouteUnsubscribe = null

	const getSidebarContentPanel = () =>
		leftSidebar?.querySelector?.('#sidebarContentPanel') ?? null

	function detachDesktopNav() {
		if (!leftSidebar) return
		if (desktopNavPlaceholder) return

		if (!desktopNavRail || !desktopNavRail.isConnected) {
			desktopNavRail = leftSidebar.querySelector?.('#sidebarNavRail') ?? desktopNavRail
		}
		if (!desktopNavRail || desktopNavRail.parentNode !== leftSidebar) return

		if (documentRef && typeof documentRef.createComment === 'function') {
			desktopNavPlaceholder = documentRef.createComment('astra-mobile-desktop-nav')
			leftSidebar.replaceChild(desktopNavPlaceholder, desktopNavRail)
		} else {
			leftSidebar.removeChild(desktopNavRail)
		}
	}

	function restoreDesktopNav() {
		if (!leftSidebar || !desktopNavRail) return
		let restored = false
		if (desktopNavPlaceholder && desktopNavPlaceholder.parentNode === leftSidebar) {
			leftSidebar.replaceChild(desktopNavRail, desktopNavPlaceholder)
			desktopNavPlaceholder = null
			restored = true
		} else {
			if (!desktopNavRail.parentNode) {
				leftSidebar.insertBefore(desktopNavRail, leftSidebar.firstChild)
				restored = true
			} else {
				restored = true
			}
			desktopNavPlaceholder = null
		}
		if (restored) {
			try {
				leftSidebar.dispatchEvent(new CustomEvent('astra:desktop-nav-restored'))
			} catch {
				// no-op
			}
		}
	}

	function attachMobileNav() {
		if (!leftSidebar) return
		if (!mobileNavRail || typeof mobileNavRail.mount !== 'function') return
		if (isMobileNavMounted) return
		const beforeNode = getSidebarContentPanel()
		mobileNavRail.mount(leftSidebar, { before: beforeNode ?? null })
		isMobileNavMounted = true
	}

	function detachMobileNav() {
		if (!isMobileNavMounted) return
		if (mobileNavRail && typeof mobileNavRail.unmount === 'function') {
			mobileNavRail.unmount()
		}
		isMobileNavMounted = false
	}

	let isMobileShellDetached = false

	function mount() {
		if (appWrapper?.parentNode) {
			appWrapper.after(overlayHost)
		} else if (!overlayHost.isConnected) {
			document.body.append(overlayHost)
		}
		if (leftSidebar && leftSidebar.parentNode !== sidebarHost) {
			sidebarHost.append(leftSidebar)
		}
		detachDesktopNav()
		attachMobileNav()
		if (contentColumn && contentColumn.parentNode !== mainHost) {
			mainHost.append(contentColumn)
		}
		if (appWrapper) {
			appWrapper.style.display = 'none'
		}
		isMobileShellDetached = true
	}

	function unmount() {
		if (!isMobileShellDetached) return
		detachMobileNav()
		restoreDesktopNav()
		if (leftSidebar && appWrapper) appWrapper.append(leftSidebar)
		if (contentColumn && appWrapper) appWrapper.append(contentColumn)
		if (appWrapper) {
			appWrapper.style.display = ''
		}
		if (overlayHost.isConnected) overlayHost.remove()
		isMobileShellDetached = false
	}

	mobileMainCloseButton.addEventListener('click', () => {
		hideMainAreaWithPreference()
	})

	function addMobileMainCloseButton() {
		if (!primaryBarLeft) return
		if (!mobileMainCloseButton.isConnected) {
			primaryBarLeft.prepend(mobileMainCloseButton)
		}
	}

	function removeMobileMainCloseButton() {
		if (mobileMainCloseButton.isConnected) {
			mobileMainCloseButton.remove()
		}
	}

	const mobileMediaQuery = getMobileMediaQuery()

	function applyMobileLayout() {
		addMobileMainCloseButton()
		document.body.classList.add(MOBILE_LAYOUT_CLASS, 'sidebar-expanded')
		document.body.classList.remove('sidebar-fully-collapsed')
		queueAutoShowMainArea()
		applyMobileEntryVisibility()
		sidebarNavStore?.setIsExpanded(true)
	}

	function applyDesktopLayout() {
		removeMobileMainCloseButton()
		document.body.classList.remove(MOBILE_LAYOUT_CLASS)
		document.body.classList.remove(MOBILE_MAIN_VISIBLE_CLASS)
		autoShowMainAreaPending = false
		clearPopupCloseGuard()
		resetMainArea()
		sidebarNavStore?.setIsExpanded(!document.body.classList.contains('sidebar-fully-collapsed'))
	}

	function handleMobileChange(event) {
		if (!event) return
		if (event.matches) {
			applyMobileLayout()
			mount()
			const activeTab = getActiveNavTab()
			if (activeTab && typeof setActiveSidebarTab === 'function') {
				void setActiveSidebarTab(activeTab, { fromRestore: true })
			}
		} else {
			unmount()
			applyDesktopLayout()
			const activeTab = getActiveNavTab()
			if (activeTab && typeof setActiveSidebarTab === 'function') {
				void setActiveSidebarTab(activeTab, { fromRestore: true })
			}
		}
	}

	function initializeLayout() {
		const isMobileDevice = isMobile()
		if (isMobileDevice) {
			addMobileMainCloseButton()
			document.body.classList.add(MOBILE_LAYOUT_CLASS, 'sidebar-expanded')
			document.body.classList.remove('sidebar-fully-collapsed')
			queueAutoShowMainArea()
			applyMobileEntryVisibility()
		} else {
			removeMobileMainCloseButton()
			document.body.classList.add('sidebar-expanded')
			resetMainArea()
		}

		sidebarNavStore?.setIsExpanded(!document.body.classList.contains('sidebar-fully-collapsed'))

		if (mobileMediaQuery) {
			if (typeof mobileMediaQuery.addEventListener === 'function') {
				mobileMediaQuery.addEventListener('change', handleMobileChange)
			} else if (typeof mobileMediaQuery.addListener === 'function') {
				mobileMediaQuery.addListener(handleMobileChange)
			}
			handleMobileChange(mobileMediaQuery)
		} else if (isMobileDevice) {
			mount()
		}

		return { isMobileDevice, mobileMediaQuery }
	}

	function attachSidebarInteractions({ chatManagerNavigateEvent } = {}) {
		if (!leftSidebar) return () => {}
		const onSidebarClick = event => {
			if (!isMobileLayoutActive()) return
			const target = event.target instanceof Element ? event.target : null
			if (!target) return
			if (target.closest('.chat-manager-chat-list-item')) {
				showMainAreaWithPreference()
			}
		}

		const onNavigate = event => {
			const source = event?.detail?.source
			if (source === 'quick-switch') return
			showMainAreaWithPreference()
		}

		const onHomeEntityOpen = () => {
			if (!isMobileLayoutActive()) return
			if (typeof setActiveSidebarTab === 'function') {
				void setActiveSidebarTab('home')
			}
			showMainAreaWithPreference()
		}

		leftSidebar.addEventListener('click', onSidebarClick)
		if (chatManagerNavigateEvent) {
			leftSidebar.addEventListener(chatManagerNavigateEvent, onNavigate)
		}
		leftSidebar.addEventListener('astra:home-route:entity-open', onHomeEntityOpen)

		return () => {
			leftSidebar.removeEventListener('click', onSidebarClick)
			if (chatManagerNavigateEvent) {
				leftSidebar.removeEventListener(chatManagerNavigateEvent, onNavigate)
			}
			leftSidebar.removeEventListener('astra:home-route:entity-open', onHomeEntityOpen)
		}
	}

	function syncHomeRouteVisibility() {
		if (!isMobileLayoutActive()) return
		const route = typeof getHomeRoute === 'function' ? getHomeRoute() : null
		if (!route || route.view !== 'entity') return
		const activeTab = getActiveNavTab()
		if (activeTab !== 'home') return
		showMainAreaWithPreference()
	}

	function attachHomeRouteVisibility() {
		if (homeRouteUnsubscribe || typeof subscribeHomeRouteStore !== 'function') return () => {}
		homeRouteUnsubscribe = subscribeHomeRouteStore(syncHomeRouteVisibility)
		syncHomeRouteVisibility()
		return () => {
			homeRouteUnsubscribe?.()
			homeRouteUnsubscribe = null
		}
	}

	function attachTouchGestures() {
		// Mobile swipe-to-close gesture intentionally disabled.
		return () => {}
	}

	attachHomeRouteVisibility()
	attachPopupCloseGuard()

	return {
		mount,
		unmount,
		syncMainVisibility: () => {
			syncMainVisibility()
			maybeAutoShowMainArea()
		},
		layout: {
			classes: layoutState.classes,
			isActive: isMobileLayoutActive,
			initialize: initializeLayout,
			attachSidebarInteractions,
			attachTouchGestures,
			showMainArea: showMainAreaWithPreference,
			hideMainArea: hideMainAreaWithPreference,
			resetMainArea,
		},
	}
}
