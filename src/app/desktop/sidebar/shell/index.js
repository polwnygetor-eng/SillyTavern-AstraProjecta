import { getNavSectionsWithIcons, NAVIGATION_TAB_IDS } from '@/packages/features/navigation/navConfig.js'
import { createSidebarState } from '@/app/desktop/sidebar/state/sidebarState.js'
import { createSidebarNavRail } from '@/packages/features/navigation/sidebarNavRail.js'
import { bindEntityAvatar, mountQuickSwitch } from '@/packages/features/chat-management/index.js'
import { createPersonaFooter } from '@/packages/features/persona/footer.js'
import { portUserSettingsDrawer } from '@/packages/st-surfaces/user-settings/index.js'

const SIDEBAR_TOGGLE_ICON =
	'<svg  xmlns="http://www.w3.org/2000/svg"  width="24"  height="24"  viewBox="0 0 24 24"  fill="none"  stroke="currentColor"  stroke-width="1.75"  stroke-linecap="round"  stroke-linejoin="round"  class="icon icon-tabler icons-tabler-outline icon-tabler-layout-sidebar"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 4m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z" /><path d="M9 4l0 16" /></svg>'

export function createSidebarShell({
	document,
	createPersonaAvatarWatcher,
	sidebarNavStore,
	initialActiveTab,
	navItems,
	mainAreaNavigation,
	createMainAreaUpdateContext,
	updateMainForTab,
	getActiveMainAreaTab,
	setActiveMainAreaTab,
	renderHomePanel,
	renderUserSettings,
	renderCharacterManagement,
	renderPersonaManagement,
	renderChat,
	createSecondaryTabs,
	portDrawerInto,
	enforceDrawerAlwaysOpen,
	getContext,
	eventSource,
	eventTypes,
	getPastCharacterChats,
	getGroupPastChats,
	getCurrentChatId,
	openGroupChat,
	openCharacterChat,
	selectCharacterById,
	openGroupById,
	resolveCurrentEntity,
	getEntityName,
	getEntityNameLower,
	timestampToMoment,
	makeHeadingNode,
}) {
	const personaAvatarWatcher = createPersonaAvatarWatcher()

	const leftSidebar = document.createElement('aside')
	leftSidebar.id = 'leftSidebar'

	const sidebarContentPanel = document.createElement('section')
	sidebarContentPanel.id = 'sidebarContentPanel'

	const sidebarHeader = document.createElement('header')
	sidebarHeader.id = 'sidebarHeader'
	const sidebarHeaderTitleSlot = document.createElement('div')
	sidebarHeaderTitleSlot.className = 'sidebar-header-title-slot'
	const sidebarHeaderActions = document.createElement('div')
	sidebarHeaderActions.className = 'sidebar-header-actions'
	sidebarHeader.dataset.activeTab = 'chat'
	sidebarHeaderTitleSlot.dataset.activeTab = 'chat'

	const sidebarTitle = document.createElement('h2')
	sidebarTitle.id = 'sidebarTitle'

	const sidebarContent = document.createElement('div')
	sidebarContent.id = 'sidebarContent'

	const sidebarToggleButton = document.createElement('button')
	sidebarToggleButton.id = 'sidebarToggleButton'
	sidebarToggleButton.className = 'icon-button sidebar-toggle-button'
	sidebarToggleButton.title = 'Toggle Sidebar'
	sidebarToggleButton.innerHTML = SIDEBAR_TOGGLE_ICON
	// Click handler attached after sidebar state is created.

	const personaNavConfig = navItems ?? getNavSectionsWithIcons()
	const sidebarNavConfig = {
		top: personaNavConfig.top.filter(item => item.sidebar?.includeInNavRail !== false),
		middle: personaNavConfig.middle.filter(item => item.sidebar?.includeInNavRail !== false),
		bottom: personaNavConfig.bottom.filter(item => item.sidebar?.includeInNavRail !== false),
	}

	sidebarNavStore?.setSections(sidebarNavConfig)

	const allNavItems = [...personaNavConfig.top, ...personaNavConfig.middle, ...personaNavConfig.bottom]

	const sidebarQuickSwitchHost = document.createElement('div')
	sidebarQuickSwitchHost.className = 'sidebar-nav-quick-switch'

	const navRail = createSidebarNavRail({
		document,
		navStore: sidebarNavStore,
		personaAvatarWatcher,
		renderMiddleSection: false,
		middleSectionContent: sidebarQuickSwitchHost,
		createChatAvatarBinding: target => bindEntityAvatar?.(target, () => getContext?.() ?? {}),
		onSelectTab: item => handleNavSelect(item),
	})

	const sidebarNavRail = navRail.element || document.createElement('nav')

	function closeChat() {
		document.getElementById('option_close_chat')?.click()
	}

	sidebarHeaderTitleSlot.append(sidebarTitle)
	sidebarHeader.append(sidebarHeaderTitleSlot, sidebarHeaderActions)

	leftSidebar.append(sidebarNavRail, sidebarContentPanel)

	const sidebarTabContent = {}
	let aiSettingsTabsApi = null
	let userSettingsTabsApi = null
	let charManagementTabsApi = null
	let personaManagementTabsApi = null
	const ensureDrawerPanel = (tabId, drawerId) => {
		const container = sidebarTabContent[tabId]
		if (!container) return
		const drawerNode = document.getElementById(drawerId)
		if (!drawerNode) return
		const mounted = portDrawerInto(drawerNode, container)
		if (mounted) {
			mounted.style.display = ''
		}
	}

	function initializeSidebarPanels() {
		allNavItems.forEach(item => {
			const contentWrapper = document.createElement('div')
			contentWrapper.className = 'sidebar-tab-content'
			contentWrapper.dataset.tabId = item.id
			contentWrapper.style.display = 'none'
			contentWrapper.style.flexDirection = 'column'

			switch (item.id) {
				case 'ai-settings':
					break
				case 'user-settings': {
					const { tabsApi } = renderUserSettings(contentWrapper, {
						createSecondaryTabs,
						sidebarHeader: sidebarHeaderTitleSlot,
						sidebarHeaderTitleSlot,
						portDrawerInto,
					})
					userSettingsTabsApi = tabsApi
					break
				}
				case 'character-management': {
					const { tabsApi } = renderCharacterManagement(contentWrapper, {
						createSecondaryTabs,
						sidebarHeader: sidebarHeaderTitleSlot,
						sidebarHeaderTitleSlot,
						portDrawerInto,
					})
					charManagementTabsApi = tabsApi
					break
				}
				case 'persona-management': {
					const { tabsApi } = renderPersonaManagement(contentWrapper, {
						createSecondaryTabs,
						sidebarHeader: sidebarHeaderTitleSlot,
						sidebarHeaderTitleSlot,
						portDrawerInto,
					})
					personaManagementTabsApi = tabsApi
					break
				}
				case 'chat': {
					renderChat(contentWrapper, {
						getContext,
						eventSource,
						event_types: eventTypes,
						getPastCharacterChats,
						getGroupPastChats,
						getCurrentChatId,
						openGroupChat,
						openCharacterChat,
						openGroupById,
						portDrawerInto,
						enforceDrawerAlwaysOpen,
						resolveCurrentEntity,
						getEntityName,
						getEntityNameLower,
						toMoment: timestampToMoment,
						sidebarHeader,
						sidebarHeaderTitleSlot,
						sidebarHeaderActions,
						sidebarTitle,
						makeHeadingNode,
					})
					break
				}
				case 'home': {
					renderHomePanel?.(contentWrapper, {
						sidebarHeader: sidebarHeaderTitleSlot,
						sidebarHeaderTitleSlot,
						sidebarTitle,
						getContext,
						eventSource,
						eventTypes,
						makeHeadingNode,
						mainAreaNavigation,
					})
					break
				}
				case 'world-info':
				case 'extensions': {
					// Managed navigation panels intentionally left empty.
					break
				}
				default: {
					contentWrapper.innerHTML = `<div class="panel-subtitle" style="padding: 1rem;">\n                    Content for ${item.title || 'Menu'} is not yet implemented.\n                </div>`
				}
			}

			sidebarTabContent[item.id] = contentWrapper
			sidebarContent.appendChild(contentWrapper)
		})
	}

	async function switchActiveSidebarContent(tabId, { skipMainAreaUpdate = false } = {}) {
		sidebarHeader.dataset.activeTab = tabId
		sidebarHeaderTitleSlot.dataset.activeTab = tabId
		sidebarHeaderActions.replaceChildren()

		const isAiSettings = tabId === 'ai-settings'
		const isUserSettings = tabId === 'user-settings'
		const isCharManagement = tabId === 'character-management'
		const isPersonaManagement = tabId === 'persona-management'

		document.body.classList.toggle('ai-settings-active', isAiSettings)

		if (isAiSettings && aiSettingsTabsApi) {
			aiSettingsTabsApi.updateCurrentHeading()
		} else if (isUserSettings && userSettingsTabsApi) {
			userSettingsTabsApi.updateCurrentHeading()
		} else if (isCharManagement && charManagementTabsApi) {
			charManagementTabsApi.updateCurrentHeading()
		} else if (isPersonaManagement && personaManagementTabsApi) {
			personaManagementTabsApi.updateCurrentHeading()
		} else if (tabId !== 'chat') {
			const activeItem = allNavItems.find(item => item.id === tabId)
			const label = activeItem?.title || 'Menu'
			sidebarTitle.textContent = label
			const headingNode = typeof makeHeadingNode === 'function' && activeItem
				? makeHeadingNode({ icon: activeItem.iconMarkup || '', label })
				: sidebarTitle
			sidebarHeaderTitleSlot.replaceChildren(headingNode)
		}

		Object.values(sidebarTabContent).forEach(panel => {
			panel.style.display = 'none'
		})

		if (sidebarTabContent[tabId]) {
			sidebarTabContent[tabId].style.display = 'flex'
			sidebarTabContent[tabId].style.flexDirection = 'column'
		}

		switch (tabId) {
			case 'user-settings': {
				const container = sidebarTabContent['user-settings']
				if (!container.querySelector('#user-settings-block')) {
					const newContainer = container.querySelector('[data-tab-id="st-user-settings"]')
					if (newContainer) {
						portUserSettingsDrawer({
							portDrawerInto,
							host: newContainer,
						})
					}
				}
				break
			}
			case 'world-info': {
				ensureDrawerPanel('world-info', 'WorldInfo')
				break
			}
			case 'extensions': {
				ensureDrawerPanel('extensions', 'rm_extensions_block')
				break
			}
			default:
				break
		}

		if (!skipMainAreaUpdate) {
			await updateMainForTab(tabId, false, createMainAreaUpdateContext())
		}
	}

	const sidebarState = createSidebarState({
		document,
		navStore: sidebarNavStore,
		switchActiveSidebarContent,
		mainAreaNavigation,
		updateMainForTab,
		createMainAreaUpdateContext,
		getActiveMainAreaTab,
		setActiveMainAreaTab,
		initialActiveTab,
	})

	const personaFooter = createPersonaFooter({
		document,
		personaAvatarWatcher,
		navItems: allNavItems,
		getActiveSidebarTab: () => sidebarState.getActiveSidebarTab?.(),
		getActiveTopNavTab,
		onSelectTab: (target, options) => handleNavSelect(target, options),
		eventSource,
		eventTypes,
	})

	const sidebarFooter = personaFooter.footer || document.createElement('footer')
	const footerActions = personaFooter.footerActions || document.createElement('div')

	sidebarContentPanel.append(sidebarHeader, sidebarContent, sidebarFooter)

	sidebarToggleButton.addEventListener('click', () => {
		if (document.body.classList.contains('astra-mobile-layout')) return
		sidebarState.toggleSidebarFullyCollapsed()
	})

	function handleNavSelect(item, options) {
		if (!item || typeof item.id !== 'string') return
		void sidebarState.setActiveSidebarTab(item.id, options)
	}

	const quickSwitch = mountQuickSwitch({
		container: sidebarQuickSwitchHost,
		openGroupById,
	})

	quickSwitch?.setAfterNavigate(() => {
		void sidebarState.setActiveSidebarTab('chat', {
			preventToggle: true,
			skipMainAreaUpdate: true,
		})
	})

	const refreshQuickSwitch = () => {
		quickSwitch?.refresh?.()
	}

	const refreshChatNavAvatar = () => {
		navRail.refreshChatAvatar?.()
	}

	const handleChatContextChanged = () => {
		refreshQuickSwitch()
		refreshChatNavAvatar()
	}

	;[
		eventTypes?.CHAT_CHANGED,
		eventTypes?.GROUP_UPDATED,
		eventTypes?.CHARACTER_EDITED,
	].forEach(eventName => {
		if (!eventName || typeof eventSource?.on !== 'function') return
		eventSource.on(eventName, handleChatContextChanged)
	})

	function setAiSettingsTabsApi(api) {
		aiSettingsTabsApi = api || null
	}

	function getActiveTopNavTab() {
		const activeMain = typeof getActiveMainAreaTab === 'function' ? getActiveMainAreaTab() : 'chat'
		return NAVIGATION_TAB_IDS.includes(activeMain) ? activeMain : 'chat'
	}

	function createFooterActionButton(tabId, options) {
		const navItem = allNavItems.find(item => item.id === tabId)
		const button = document.createElement('button')
		button.type = 'button'
		button.className = 'sidebar-footer-bar__actionButton'
		button.title = navItem?.title || 'Open'
		button.dataset.tabId = tabId

		if (typeof navItem?.iconMarkup === 'string' && navItem.iconMarkup.length > 0) {
			const iconWrapper = document.createElement('span')
			iconWrapper.className = 'sidebar-footer-bar__actionIcon'
			iconWrapper.innerHTML = navItem.iconMarkup
			button.appendChild(iconWrapper)
		}

		button.addEventListener('click', () => {
			const activeSidebarTab = sidebarState.getActiveSidebarTab?.()
			const isSameTab = activeSidebarTab === tabId
			if (isSameTab) {
				const topNavTab = getActiveTopNavTab()
				void sidebarState.setActiveSidebarTab(topNavTab, {
					preventToggle: true,
					skipMainAreaUpdate: true,
				})
				return
			}

			handleNavSelect(navItem || { id: tabId }, options)
		})
		return button
	}

	const footerNavOptions = { preventToggle: true, skipMainAreaUpdate: true }

	const characterManagementButton = createFooterActionButton('character-management', footerNavOptions)
	const aiSettingsButton = createFooterActionButton('ai-settings', footerNavOptions)
	const userSettingsButton = createFooterActionButton('user-settings', footerNavOptions)
	footerActions.append(characterManagementButton, aiSettingsButton, userSettingsButton)

	return {
		elements: {
			leftSidebar,
			sidebarNavRail,
			sidebarContentPanel,
			sidebarHeader,
			sidebarHeaderTitleSlot,
			sidebarHeaderActions,
			sidebarTitle,
			sidebarContent,
			sidebarFooter,
			sidebarToggleButton,
		},
		nav: {
			navItems: personaNavConfig,
			sidebarNavConfig,
		},
		actions: {
			initializeSidebarPanels,
			setAiSettingsTabsApi,
			setActiveSidebarTab: sidebarState.setActiveSidebarTab,
			toggleSidebarExpansion: sidebarState.toggleSidebarExpansion,
			toggleSidebarFullyCollapsed: sidebarState.toggleSidebarFullyCollapsed,
			closeChat,
		},
		state: {
			setSidebarExpanded: sidebarState.setSidebarExpanded,
			setSidebarFullyCollapsed: sidebarState.setSidebarFullyCollapsed,
			setPersistHandler: sidebarState.setPersistHandler,
			getActiveSidebarTab: sidebarState.getActiveSidebarTab,
			getIsSidebarExpanded: sidebarState.getIsSidebarExpanded,
			getIsSidebarFullyCollapsed: sidebarState.getIsSidebarFullyCollapsed,
			getSidebarTabContent: () => sidebarTabContent,
		},
		watchers: {
			personaAvatarWatcher,
		},
	}
}
