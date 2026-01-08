import { getSidebarNavRailItems } from '@/packages/features/navigation/navConfig.js'

const SECTION_CLASSES = {
	top: 'sidebar-nav-top',
	middle: 'sidebar-nav-middle',
	bottom: 'sidebar-nav-bottom',
}

function normalizeSections(sections) {
	const safe = sections ?? {}
	return {
		top: Array.isArray(safe.top) ? [...safe.top] : [],
		middle: Array.isArray(safe.middle) ? [...safe.middle] : [],
		bottom: Array.isArray(safe.bottom) ? [...safe.bottom] : [],
	}
}

function sectionsSignature(sections) {
	if (!sections) return ''
	return JSON.stringify({
		top: Array.isArray(sections.top) ? sections.top.map(item => item.id) : [],
		middle: Array.isArray(sections.middle) ? sections.middle.map(item => item.id) : [],
		bottom: Array.isArray(sections.bottom) ? sections.bottom.map(item => item.id) : [],
	})
}

export function createSidebarNavRail({
	document: documentParam,
	navStore,
	onSelectTab,
	personaAvatarWatcher,
	createChatAvatarBinding,
	renderMiddleSection = false,
	middleSectionContent = null,
} = {}) {
	const documentRef = documentParam ?? globalThis.document
	if (!documentRef) {
		return {
			element: null,
			sections: { top: null, middle: null, bottom: null },
			syncFromStore: () => {},
			updateActiveTab: () => {},
			destroy: () => {},
		}
	}

	const navElement = documentRef.createElement('nav')
	navElement.id = 'sidebarNavRail'

	const sidebarNavTop = documentRef.createElement('div')
	sidebarNavTop.className = SECTION_CLASSES.top

	const sidebarNavDivider = documentRef.createElement('div')
	sidebarNavDivider.className = 'sidebar-nav-divider'

	const sidebarNavMiddle = documentRef.createElement('div')
	sidebarNavMiddle.className = SECTION_CLASSES.middle

	const sidebarNavBottom = documentRef.createElement('div')
	sidebarNavBottom.className = SECTION_CLASSES.bottom

	navElement.append(sidebarNavTop, sidebarNavDivider, sidebarNavMiddle, sidebarNavBottom)

	const fallbackSections = normalizeSections(getSidebarNavRailItems())

	/** @type {Map<string, HTMLButtonElement>} */
	const navButtons = new Map()
	/** @type {Map<string, { update?: () => void, dispose?: () => void }>} */
	const navAvatarBindings = new Map()

	let personaNavAvatarImage = null
	let unsubscribe = null
	let lastSectionsSignature = ''

	const cleanupNavAvatarBindings = () => {
		navAvatarBindings.forEach(binding => {
			binding?.dispose?.()
		})
		navAvatarBindings.clear()
	}

	const cleanupPersonaWatcher = () => {
		if (personaNavAvatarImage && typeof personaAvatarWatcher?.removeTarget === 'function') {
			personaAvatarWatcher.removeTarget(personaNavAvatarImage)
		}
		personaNavAvatarImage = null
	}

	const handleNavSelect = item => {
		if (!item || typeof item.id !== 'string') return
		onSelectTab?.(item)
	}

	const createNavButton = item => {
		const button = documentRef.createElement('button')
		button.type = 'button'
		button.className = 'sidebar-nav-button'
		button.title = item.title || ''
		button.dataset.tabId = item.id
		button.setAttribute('aria-pressed', 'false')

		if (item.id === 'chat') {
			const avatarImg = documentRef.createElement('img')
			avatarImg.className = 'sidebar-nav-chat-avatar'
			avatarImg.alt = 'Current chat avatar'
			avatarImg.referrerPolicy = 'no-referrer'
			avatarImg.loading = 'lazy'
			avatarImg.decoding = 'async'
			avatarImg.draggable = false
			button.append(avatarImg)
			const avatarBinding = typeof createChatAvatarBinding === 'function'
				? createChatAvatarBinding(avatarImg)
				: null
			if (avatarBinding) {
				navAvatarBindings.set('chat', avatarBinding)
			}
		} else if (typeof item.iconMarkup === 'string' && item.iconMarkup.length > 0) {
			const iconWrapper = documentRef.createElement('span')
			iconWrapper.className = 'nav-icon-fallback'
			iconWrapper.innerHTML = item.iconMarkup
			button.append(iconWrapper)
		}

		button.addEventListener('click', () => handleNavSelect(item))
		return button
	}

	const renderNavSections = sections => {
		const safeSections = normalizeSections(sections)

		cleanupPersonaWatcher()
		cleanupNavAvatarBindings()
		navButtons.clear()

		sidebarNavTop.replaceChildren()
		sidebarNavMiddle.replaceChildren()
		sidebarNavBottom.replaceChildren()

		if (middleSectionContent) {
			sidebarNavMiddle.append(middleSectionContent)
		}

		const appendSection = (container, items) => {
			const shouldAttach = renderMiddleSection || container !== sidebarNavMiddle
			items.forEach(item => {
				if (!item?.id) return
				const button = createNavButton(item)
				navButtons.set(item.id, button)
				if (!shouldAttach) return
				container.append(button)

				if (item.id === 'persona-management') {
					const avatar = button.querySelector('#personaManagementNavAvatar')
					if (avatar instanceof HTMLImageElement) {
						personaNavAvatarImage = avatar
					}
				}
			})
		}

		appendSection(sidebarNavTop, safeSections.top)
		appendSection(sidebarNavMiddle, safeSections.middle)
		appendSection(sidebarNavBottom, safeSections.bottom)

		if (personaNavAvatarImage && typeof personaAvatarWatcher?.addTarget === 'function') {
			personaAvatarWatcher.addTarget(personaNavAvatarImage)
		}

		lastSectionsSignature = sectionsSignature(safeSections)
	}

	const updateActiveTab = activeTab => {
		navButtons.forEach((button, tabId) => {
			const isActive = tabId === activeTab
			button.classList.toggle('active', isActive)
			button.setAttribute('aria-pressed', String(isActive))
		})
	}

	const refreshChatAvatar = () => {
		navAvatarBindings.get('chat')?.update?.()
	}

	const syncFromStore = () => {
		if (!navStore || typeof navStore.getSnapshot !== 'function') {
			renderNavSections(fallbackSections)
			updateActiveTab('chat')
			return
		}

		const snapshot = navStore.getSnapshot()
		if (!snapshot) {
			renderNavSections(fallbackSections)
			updateActiveTab('chat')
			return
		}

		const signature = sectionsSignature(snapshot.sections)
		if (signature !== lastSectionsSignature) {
			renderNavSections(snapshot.sections)
		}

		const hasActiveTab = navButtons.has(snapshot.activeTab)
		const safeActiveTab = hasActiveTab ? snapshot.activeTab : 'chat'
		if (!hasActiveTab && typeof navStore.setActiveTab === 'function') {
			navStore.setActiveTab(safeActiveTab)
		}
		updateActiveTab(safeActiveTab)
	}

	syncFromStore()
	if (navStore && typeof navStore.subscribe === 'function') {
		unsubscribe = navStore.subscribe(syncFromStore)
	}

	const destroy = () => {
		if (typeof unsubscribe === 'function') {
			unsubscribe()
			unsubscribe = null
		}
		cleanupPersonaWatcher()
		cleanupNavAvatarBindings()
		if (navElement?.parentNode) {
			navElement.parentNode.removeChild(navElement)
		}
	}

	return {
		element: navElement,
		sections: {
			top: sidebarNavTop,
			middle: sidebarNavMiddle,
			bottom: sidebarNavBottom,
		},
		syncFromStore,
		updateActiveTab,
		refreshChatAvatar,
		destroy,
	}
}
