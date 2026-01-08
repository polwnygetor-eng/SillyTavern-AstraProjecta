import { power_user } from '../../../../../../../power-user.js'
import { user_avatar } from '../../../../../../../personas.js'

function resolvePersonaIdentity() {
	const personaId = typeof user_avatar === 'string' ? user_avatar : ''
	const nameRaw = power_user?.personas?.[personaId]
	const name = typeof nameRaw === 'string' && nameRaw.trim().length > 0 ? nameRaw.trim() : '[Unnamed Persona]'
	const aliasRaw = power_user?.persona_descriptions?.[personaId]?.title
	const alias = typeof aliasRaw === 'string' ? aliasRaw.trim() : ''
	return { name, alias, personaId }
}

function findNavItem(navItems = [], id) {
	if (!id) return null
	return navItems.find(item => item?.id === id) || null
}

/**
 * Builds the sidebar persona footer (avatar + identity) and keeps it in sync with persona changes.
 */
export function createPersonaFooter({
	document: documentParam,
	personaAvatarWatcher,
	navItems,
	getActiveSidebarTab,
	getActiveTopNavTab,
	onSelectTab,
	eventSource,
	eventTypes,
} = {}) {
	const documentRef = documentParam ?? globalThis.document
	if (!documentRef) {
		return {
			footer: null,
			footerActions: null,
			personaButton: null,
			syncPersonaIdentity: () => {},
			destroy: () => {},
		}
	}

	const footer = documentRef.createElement('footer')
	footer.id = 'sidebarFooter'
	const sidebarFooterBar = documentRef.createElement('div')
	sidebarFooterBar.className = 'sidebar-footer-bar'

	const sidebarFooterCover = documentRef.createElement('div')
	sidebarFooterCover.className = 'sidebar-footer-bar__cover'

	const sidebarFooterOverlay = documentRef.createElement('div')
	sidebarFooterOverlay.className = 'sidebar-footer-bar__overlay'

	const personaButton = documentRef.createElement('button')
	personaButton.type = 'button'
	personaButton.className = 'sidebar-footer-bar__personaButton'
	personaButton.title = 'Open Persona Management'

	const personaAvatar = documentRef.createElement('span')
	personaAvatar.className = 'sidebar-footer-bar__avatar'
	const footerPersonaAvatarImage = documentRef.createElement('img')
	footerPersonaAvatarImage.className = 'sidebar-footer-bar__avatarImage'
	footerPersonaAvatarImage.alt = 'Persona Avatar'
	footerPersonaAvatarImage.loading = 'lazy'
	footerPersonaAvatarImage.decoding = 'async'
	footerPersonaAvatarImage.draggable = false
	footerPersonaAvatarImage.src = '/img/ai4.png'
	personaAvatar.appendChild(footerPersonaAvatarImage)

	const personaIdentity = documentRef.createElement('div')
	personaIdentity.className = 'sidebar-footer-bar__identity'
	const personaName = documentRef.createElement('span')
	personaName.className = 'sidebar-footer-bar__name'
	personaName.textContent = 'Persona'
	const personaAlias = documentRef.createElement('span')
	personaAlias.className = 'sidebar-footer-bar__alias'
	personaAlias.dataset.empty = 'true'
	personaIdentity.append(personaName, personaAlias)

	personaButton.append(personaAvatar, personaIdentity)

	const footerActions = documentRef.createElement('div')
	footerActions.className = 'sidebar-footer-bar__actions'

	sidebarFooterOverlay.append(personaButton, footerActions)
	sidebarFooterBar.append(sidebarFooterCover, sidebarFooterOverlay)
	footer.appendChild(sidebarFooterBar)

	const footerNavOptions = { preventToggle: true, skipMainAreaUpdate: true }
	const allNavItems = Array.isArray(navItems)
		? navItems
		: [
			...(navItems?.top || []),
			...(navItems?.middle || []),
			...(navItems?.bottom || []),
		]
	const personaNavItem = findNavItem(allNavItems, 'persona-management') || { id: 'persona-management' }

	personaButton.addEventListener('click', () => {
		const activeSidebarTab = typeof getActiveSidebarTab === 'function' ? getActiveSidebarTab() : null
		const isSameTab = activeSidebarTab === 'persona-management'

		if (isSameTab) {
			const topTabId = typeof getActiveTopNavTab === 'function' ? getActiveTopNavTab() : 'chat'
			const topTabItem = findNavItem(allNavItems, topTabId) || { id: topTabId }
			onSelectTab?.(topTabItem, footerNavOptions)
			return
		}

		onSelectTab?.(personaNavItem, footerNavOptions)
	})

	if (footerPersonaAvatarImage && typeof personaAvatarWatcher?.addTarget === 'function') {
		personaAvatarWatcher.addTarget(footerPersonaAvatarImage)
	}

	const syncPersonaIdentity = () => {
		const { name, alias } = resolvePersonaIdentity()
		personaName.textContent = name
		personaAlias.textContent = alias
		personaAlias.dataset.empty = alias ? 'false' : 'true'
	}

	syncPersonaIdentity()

	const personaIdentityEvents = [eventTypes?.APP_READY, eventTypes?.SETTINGS_UPDATED, eventTypes?.CHAT_CHANGED].filter(Boolean)
	personaIdentityEvents.forEach(eventName => {
		if (!eventName || typeof eventSource?.on !== 'function') return
		eventSource.on(eventName, syncPersonaIdentity)
	})

	const destroy = () => {
		if (footerPersonaAvatarImage && typeof personaAvatarWatcher?.removeTarget === 'function') {
			personaAvatarWatcher.removeTarget(footerPersonaAvatarImage)
		}

		personaIdentityEvents.forEach(eventName => {
			if (!eventName) return
			if (typeof eventSource?.off === 'function') {
				eventSource.off(eventName, syncPersonaIdentity)
			} else if (typeof eventSource?.removeListener === 'function') {
				eventSource.removeListener(eventName, syncPersonaIdentity)
			}
		})
	}

	return {
		footer,
		footerActions,
		personaButton,
		syncPersonaIdentity,
		destroy,
	}
}
