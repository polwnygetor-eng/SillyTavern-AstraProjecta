import { MOBILE_MAIN_CLOSE_BUTTON_ID } from '../styles/classes.js'
import { createMobileSendFormLayout } from './sendFormLayout.js'
import { getNavSectionsWithIcons } from '@/packages/features/navigation/navConfig.js'
import { SEND_FORM_MORE_GENERAL_HOST_ID } from '@/packages/features/chat-session/send-form/more-panel/constants.js'

const noop = () => {}
const MOBILE_FORM_SHELL_WRAPPER_ID = 'mobileFormShellWrapper'
const NodeCtor = globalThis?.Node ?? null

function getCloseButton(documentRef) {
	return documentRef?.getElementById?.(MOBILE_MAIN_CLOSE_BUTTON_ID) ?? null
}

function applyActionLabel(button, label, documentRef) {
	const doc = documentRef ?? globalThis.document
	if (!(button instanceof HTMLElement) || !doc || !label) return
	button.dataset.label = label
	let labelNode = button.querySelector('.mobile-chat-header__action-label')
	if (!(labelNode instanceof HTMLElement)) {
		labelNode = doc.createElement('span')
		labelNode.className = 'mobile-chat-header__action-label'
		button.append(labelNode)
	}
	labelNode.textContent = label
}

function ensureActionIconWrapper(button, { iconMarkup = '', document: documentRef } = {}) {
	const doc = documentRef ?? globalThis.document
	if (!(button instanceof HTMLElement) || !doc) return null

	let iconWrapper = button.querySelector('.mobile-chat-header__action-icon')
	if (!(iconWrapper instanceof HTMLElement)) {
		iconWrapper = doc.createElement('div')
		iconWrapper.className = 'mobile-chat-header__action-icon'
		const existingIcon = button.querySelector('svg')
		if (existingIcon) {
			iconWrapper.append(existingIcon)
		} else if (iconMarkup) {
			iconWrapper.innerHTML = iconMarkup
		}
		button.prepend(iconWrapper)
	} else {
		if (iconMarkup && iconWrapper.childElementCount === 0) {
			iconWrapper.innerHTML = iconMarkup
		}
		if (button.firstChild !== iconWrapper) {
			button.insertBefore(iconWrapper, button.firstChild)
		}
	}
	return iconWrapper
}

function cloneButton({ document: documentRef, template, id, fallbackLabel }) {
	const doc = documentRef ?? globalThis.document
	if (!doc) return null

	let button = null
	if (template instanceof HTMLElement) {
		button = template.cloneNode(true)
	} else {
		button = doc.createElement('button')
		button.type = 'button'
		button.textContent = fallbackLabel
	}

	button.id = id
	button.type = 'button'
	button.classList.add('icon-button', 'mobile-chat-header__action')
	const templateLabel =
		template instanceof HTMLElement
			? template.getAttribute('aria-label') || template.title
			: ''
	const label = templateLabel || fallbackLabel || ''
	if (label) {
		button.title = label
		button.setAttribute('aria-label', label)
		applyActionLabel(button, label, doc)
	}
	ensureActionIconWrapper(button, { document: doc })
	return button
}

function isDomNode(value) {
	if (!value || !NodeCtor) return false
	return value instanceof NodeCtor
}

function mirrorActiveState(source, target) {
	if (!(source instanceof HTMLElement) || !(target instanceof HTMLElement)) return noop
	const sync = () => {
		target.classList.toggle('active', source.classList.contains('active'))
	}
	sync()
	const observer = new MutationObserver(sync)
	observer.observe(source, { attributes: true, attributeFilter: ['class'] })
	return () => observer.disconnect()
}

function mirrorBadge(source, target) {
	if (!(source instanceof HTMLElement) || !(target instanceof HTMLElement)) return noop
	const sync = () => {
		target.textContent = source.textContent
		target.style.display = source.style.display
	}
	sync()
	const observer = new MutationObserver(sync)
	observer.observe(source, {
		characterData: true,
		subtree: true,
		attributes: true,
		attributeFilter: ['style', 'class'],
	})
	return () => observer.disconnect()
}

export function createMobileChatUiController({
	document: documentRef,
	primaryBarLeft,
	rightSidebar,
	subscribeCharacterDisplay,
	sidebarPanels,
} = {}) {
	const doc = documentRef ?? globalThis.document
	if (!doc) {
		return {
			enterMobileLayout: noop,
			exitMobileLayout: noop,
		}
	}

	const header = doc.createElement('div')
	header.id = 'mobileChatHeader'
	header.className = 'mobile-chat-header'
	const formShellWrapper = doc.createElement('div')
	formShellWrapper.id = MOBILE_FORM_SHELL_WRAPPER_ID
	formShellWrapper.className = 'mobile-form-shell-wrapper'
	const sendFormLayout = createMobileSendFormLayout({ document: doc })

	const identityButton = doc.createElement('button')
	identityButton.id = 'mobileCharacterIdentity'
	identityButton.type = 'button'
	identityButton.className = 'mobile-chat-header__identity'
	identityButton.setAttribute('aria-haspopup', 'true')

	const avatarWrapper = doc.createElement('div')
	avatarWrapper.className = 'mobile-chat-header__avatar'

	const avatar = doc.createElement('img')
	avatar.id = 'mobileCharacterAvatar'
	avatar.alt = 'Character Avatar'
	avatarWrapper.append(avatar)

	const identityText = doc.createElement('div')
	identityText.className = 'mobile-chat-header__identity-text'

	const identityName = doc.createElement('span')
	identityName.className = 'mobile-chat-header__identity-name'

	const groupCount = doc.createElement('span')
	groupCount.className = 'mobile-chat-header__group-count'
	groupCount.setAttribute('aria-label', 'Group members')
	groupCount.style.display = 'none'

	const identityChevron = doc.createElement('span')
	identityChevron.className = 'mobile-chat-header__identity-chevron'
	identityChevron.setAttribute('aria-hidden', 'true')
	identityChevron.innerHTML =
		'<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-right-icon lucide-chevron-right"><path d="m9 18 6-6-6-6"/></svg>'

	const identityMetaRow = doc.createElement('div')
	identityMetaRow.className = 'mobile-chat-file-name__meta'
	identityMetaRow.append(identityName, groupCount, identityChevron)

	identityText.append(identityMetaRow)
	identityButton.append(avatarWrapper, identityText)

	const actionsContainer = doc.createElement('div')
	actionsContainer.className = 'mobile-chat-header__actions'
	const navActionsContainer = doc.createElement('div')
	navActionsContainer.className = 'mobile-chat-header__actions-nav'
	actionsContainer.append(navActionsContainer)

	const navIconMap = (() => {
		const sections = getNavSectionsWithIcons()
		const map = new Map()
		;['top', 'middle', 'bottom'].forEach(key => {
			;(sections?.[key] || []).forEach(item => {
				if (item?.id && typeof item.iconMarkup === 'string') {
					map.set(item.id, item.iconMarkup)
				}
			})
		})
		return map
	})()

	const findNavButtonTemplate = tabId =>
		doc?.querySelector?.(`#sidebarNavRail [data-tab-id="${tabId}"]`) ?? null

	const createNavActionButton = (tabId, label) => {
		const template = findNavButtonTemplate(tabId)
		const iconMarkup = navIconMap.get(tabId)
		if (template) {
			const button = cloneButton({
				document: doc,
				template,
				id: `mobile${tabId.replace(/(^|[-_])(\w)/g, (_, _sep, c) => c.toUpperCase())}Button`,
				fallbackLabel: label,
			})
			ensureActionIconWrapper(button, { document: doc })
			if (label) {
				button.title = label
				button.setAttribute('aria-label', label)
				applyActionLabel(button, label, doc)
			}
			return button
		}

		if (!iconMarkup) {
			const button = cloneButton({
				document: doc,
				template: null,
				id: `mobile${tabId.replace(/(^|[-_])(\w)/g, (_, _sep, c) => c.toUpperCase())}Button`,
				fallbackLabel: label,
			})
			ensureActionIconWrapper(button, { document: doc })
			if (label) {
				button.title = label
				button.setAttribute('aria-label', label)
				applyActionLabel(button, label, doc)
			}
			return button
		}

		const button = doc.createElement('button')
		button.type = 'button'
		button.id = `mobile${tabId.replace(/(^|[-_])(\w)/g, (_, _sep, c) => c.toUpperCase())}Button`
		button.classList.add('icon-button', 'mobile-chat-header__action')
		if (label) {
			button.title = label
			button.setAttribute('aria-label', label)
			applyActionLabel(button, label, doc)
		}
		ensureActionIconWrapper(button, { iconMarkup, document: doc })
		return button
	}

	const mobileWorldInfoButton = sidebarPanels?.hasPanel?.('world-info')
		? createNavActionButton('world-info', 'Lorebook')
		: null

	const mobileAiSettingsButton = sidebarPanels?.hasPanel?.('ai-settings')
		? createNavActionButton('ai-settings', 'AI Settings')
		: null

	const mobileCharacterManageButton = sidebarPanels?.hasPanel?.('character-management')
		? createNavActionButton('character-management', 'Character')
		: null

	const refreshButton = (() => {
		const button = doc.createElement('button')
		button.type = 'button'
		button.id = 'mobileRefreshButton'
		button.classList.add('icon-button', 'mobile-chat-header__action')
		const label = 'Refresh'
		button.title = label
		button.setAttribute('aria-label', label)
		applyActionLabel(button, label, doc)
		const iconMarkup =
			'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-refresh-ccw-icon lucide-refresh-ccw"><path d="M3 2v6h6"/><path d="M21 12a9 9 0 0 0-9-9 9.74 9.74 0 0 0-6.21 2.24L3 8"/><path d="M21 22v-6h-6"/><path d="M3 12a9 9 0 0 0 9 9 9.74 9.74 0 0 0 6.21-2.24L21 16"/></svg>'
		ensureActionIconWrapper(button, { iconMarkup, document: doc })
		button.addEventListener('click', event => {
			event.preventDefault()
			const reload = globalThis?.location?.reload
			if (typeof reload === 'function') {
				reload.call(globalThis.location)
			}
		})
		return button
	})()

	const mobileChatInfoButton = cloneButton({
		document: doc,
		template: rightSidebar?.chatInfoButton,
		id: 'mobileChatInfoButton',
		fallbackLabel: 'Chat Info',
	})
	const mobilePortraitButton = cloneButton({
		document: doc,
		template: rightSidebar?.portraitButton,
		id: 'mobilePortraitButton',
		fallbackLabel: 'Portrait',
	})
	const mobileLoreButton = cloneButton({
		document: doc,
		template: rightSidebar?.loreButton,
		id: 'mobileLoreButton',
		fallbackLabel: 'Lore Info',
	})
	const mobileBackgroundButton = cloneButton({
		document: doc,
		template: rightSidebar?.backgroundButton,
		id: 'mobileBackgroundButton',
		fallbackLabel: 'Backgrounds',
	})
	ensureActionIconWrapper(mobileChatInfoButton, { document: doc })
	ensureActionIconWrapper(mobilePortraitButton, { document: doc })
	ensureActionIconWrapper(mobileLoreButton, { document: doc })
	ensureActionIconWrapper(mobileBackgroundButton, { document: doc })

	const mobileLoreBadge = mobileLoreButton?.querySelector('.lore-badge') ?? null
	const applyMobileActionLabel = (button, label) => {
		if (!(button instanceof HTMLElement) || !label) return
		button.title = label
		button.setAttribute('aria-label', label)
		applyActionLabel(button, label, doc)
	}
	const handleMobileActionClick = (event, handler) => {
		event.preventDefault()
		event.stopPropagation()
		if (typeof event.stopImmediatePropagation === 'function') {
			event.stopImmediatePropagation()
		}
		handler?.()
	}

	if (mobileWorldInfoButton) {
		mobileWorldInfoButton.addEventListener('click', event => {
			event.preventDefault()
			sidebarPanels?.open?.('world-info')
		})
		navActionsContainer.append(mobileWorldInfoButton)
	}

	if (mobileAiSettingsButton) {
		mobileAiSettingsButton.addEventListener('click', event => {
			event.preventDefault()
			sidebarPanels?.open?.('ai-settings')
		})
		navActionsContainer.append(mobileAiSettingsButton)
	}

	if (mobileCharacterManageButton) {
		mobileCharacterManageButton.addEventListener('click', event => {
			event.preventDefault()
			sidebarPanels?.open?.('character-management')
		})
		navActionsContainer.append(mobileCharacterManageButton)
	}

	if (refreshButton) {
		navActionsContainer.append(refreshButton)
	}

	if (mobileChatInfoButton) {
		applyMobileActionLabel(mobileChatInfoButton, 'Chat Info')
		mobileChatInfoButton.addEventListener('click', event => {
			handleMobileActionClick(event, () => rightSidebar?.toggleRightSidebar?.('chatInfo'))
		})
		navActionsContainer.append(mobileChatInfoButton)
	}

	if (mobilePortraitButton) {
		applyMobileActionLabel(mobilePortraitButton, 'Portrait')
		mobilePortraitButton.addEventListener('click', event => {
			handleMobileActionClick(event, () => rightSidebar?.toggleRightSidebar?.('portrait'))
		})
		navActionsContainer.append(mobilePortraitButton)
	}

	if (mobileLoreButton) {
		applyMobileActionLabel(mobileLoreButton, 'Lore Info')
		mobileLoreButton.addEventListener('click', event => {
			handleMobileActionClick(event, () => rightSidebar?.toggleRightSidebar?.('lore'))
		})
		navActionsContainer.append(mobileLoreButton)
	}

	if (mobileBackgroundButton) {
		applyMobileActionLabel(mobileBackgroundButton, 'Backgrounds')
		mobileBackgroundButton.addEventListener('click', event => {
			handleMobileActionClick(event, () => rightSidebar?.toggleRightSidebar?.('backgrounds'))
		})
		navActionsContainer.append(mobileBackgroundButton)
	}

	header.append(actionsContainer)

	if (typeof rightSidebar?.registerEntityInfoTrigger === 'function') {
		rightSidebar.registerEntityInfoTrigger(identityButton)
	}

	if (rightSidebar?.loreButton && mobileLoreButton) {
		mirrorActiveState(rightSidebar.loreButton, mobileLoreButton)
	}
	if (rightSidebar?.chatInfoButton && mobileChatInfoButton) {
		mirrorActiveState(rightSidebar.chatInfoButton, mobileChatInfoButton)
	}
	if (rightSidebar?.portraitButton && mobilePortraitButton) {
		mirrorActiveState(rightSidebar.portraitButton, mobilePortraitButton)
	}
	if (rightSidebar?.backgroundButton && mobileBackgroundButton) {
		mirrorActiveState(rightSidebar.backgroundButton, mobileBackgroundButton)
	}
	if (rightSidebar?.loreBadge && mobileLoreBadge) {
		mirrorBadge(rightSidebar.loreBadge, mobileLoreBadge)
	}

	let mobileChatFileName = null
	let mobileChatFileNameLabel = null
	const chatFileNameTemplate = doc.getElementById('chatFileName')
	if (chatFileNameTemplate instanceof HTMLElement) {
		mobileChatFileName = chatFileNameTemplate.cloneNode(true)
		mobileChatFileName.id = 'mobileChatFileName'
		mobileChatFileName.classList.add('mobile-chat-file-name')
		const templateLabel =
			mobileChatFileName.querySelector('#chatFileNameLabel') ??
			mobileChatFileName.querySelector('.chat-header-role__name')
		if (templateLabel instanceof HTMLElement) {
			templateLabel.id = 'mobileChatFileNameLabel'
			templateLabel.classList.add('mobile-chat-file-name__label')
			templateLabel.textContent = ''
			mobileChatFileNameLabel = templateLabel
		}
	} else {
		mobileChatFileName = doc.createElement('div')
		mobileChatFileName.id = 'mobileChatFileName'
		mobileChatFileName.className = 'mobile-chat-file-name'

		mobileChatFileNameLabel = doc.createElement('span')
		mobileChatFileNameLabel.id = 'mobileChatFileNameLabel'
		mobileChatFileNameLabel.className = 'mobile-chat-file-name__label'
	}

	if (!(mobileChatFileNameLabel instanceof HTMLElement)) {
		mobileChatFileNameLabel = doc.createElement('span')
		mobileChatFileNameLabel.id = 'mobileChatFileNameLabel'
		mobileChatFileNameLabel.className = 'mobile-chat-file-name__label'
	}

	if (mobileChatFileNameLabel) {
		mobileChatFileNameLabel.textContent = ''
		identityText.append(mobileChatFileNameLabel)
	}

	if (mobileChatFileName instanceof HTMLElement) {
		mobileChatFileName.replaceChildren(identityButton)
	}

	let latestDisplayState = null
	let isMobileLayoutActive = false
	let navActionsHostObserver = null
	let originalFormParent = null
	let originalFormNextSibling = null
	let headerHost = null
	let isFileNameVisible = true

	const resolveNavActionsHost = () => {
		const host = doc.getElementById(SEND_FORM_MORE_GENERAL_HOST_ID)
		return host instanceof HTMLElement ? host : null
	}

	const attachNavActionsTo = target => {
		const hasNavActions = navActionsContainer.childElementCount > 0
		const destination = target instanceof HTMLElement && hasNavActions ? target : actionsContainer

		if (destination === actionsContainer) {
			if (navActionsContainer.parentNode !== actionsContainer || actionsContainer.firstChild !== navActionsContainer) {
				actionsContainer.prepend(navActionsContainer)
			}
		} else if (navActionsContainer.parentNode !== destination) {
			destination.append(navActionsContainer)
		}
	}

	const syncNavActionsHost = () => {
		if (!navActionsContainer.childElementCount || !isMobileLayoutActive) {
			attachNavActionsTo(actionsContainer)
			return
		}
		const nextHost = resolveNavActionsHost()
		if (nextHost) {
			attachNavActionsTo(nextHost)
			return
		}
		attachNavActionsTo(actionsContainer)
	}

	const startNavActionsObserver = () => {
		if (navActionsHostObserver || !doc?.body || !navActionsContainer.childElementCount) return
		navActionsHostObserver = new MutationObserver(() => {
			syncNavActionsHost()
		})
		navActionsHostObserver.observe(doc.body, { childList: true, subtree: true })
	}

	const stopNavActionsObserver = () => {
		if (navActionsHostObserver) {
			navActionsHostObserver.disconnect()
			navActionsHostObserver = null
		}
	}

	function renderDisplayState(state) {
		if (!state) return
		const {
			name = '',
			nameTitle = '',
			groupMemberCount = 0,
			hasGroupMembers = false,
			chatFileName = '',
			hasChat = false,
			chatFileNameTitle = '',
			avatarSrc = '',
		} = state

		identityName.textContent = name
		identityName.title = nameTitle || name

		if (identityButton) {
			const ariaLabel = name ? `Open ${name} details` : 'Open entity details'
			identityButton.setAttribute('aria-label', ariaLabel)
		}

		if (avatarSrc) avatar.src = avatarSrc
		else avatar.removeAttribute('src')

		if (hasGroupMembers) {
			groupCount.textContent = String(groupMemberCount)
			groupCount.style.display = 'inline-flex'
			groupCount.classList.add('is-visible')
		} else {
			groupCount.textContent = ''
			groupCount.style.display = 'none'
			groupCount.classList.remove('is-visible')
		}

		if (mobileChatFileNameLabel) {
			mobileChatFileNameLabel.textContent = chatFileName
		}

		if (mobileChatFileName) {
			if (chatFileNameTitle) mobileChatFileName.title = chatFileNameTitle
			else mobileChatFileName.removeAttribute('title')
			mobileChatFileName.style.display = hasChat && isFileNameVisible ? 'inline-flex' : 'none'
		}

		if (isMobileLayoutActive) {
			ensureChatFileNameInBar()
			mountMobileRegion()
		}
	}

	const unsubscribeCharacterDisplay =
		typeof subscribeCharacterDisplay === 'function'
			? subscribeCharacterDisplay(state => {
					latestDisplayState = state
					if (isMobileLayoutActive) renderDisplayState(state)
			})
			: null

	function ensureChatFileNameInBar() {
		if (!(primaryBarLeft instanceof HTMLElement) || !(mobileChatFileName instanceof HTMLElement)) return
		if (mobileChatFileName.isConnected) return
		const closeButton = getCloseButton(doc)
		if (closeButton?.parentNode === primaryBarLeft) {
			primaryBarLeft.insertBefore(mobileChatFileName, closeButton.nextSibling)
		} else {
			primaryBarLeft.prepend(mobileChatFileName)
		}
	}

	const attachHeaderToHost = () => {
		const targetHost = headerHost ?? formShellWrapper
		if (!targetHost || !(targetHost instanceof HTMLElement)) return
		if (header.parentNode !== targetHost) {
			if (header.parentNode) {
				header.parentNode.removeChild(header)
			}
			// Place header after close button if present for consistent top bar layout.
			const closeButton = targetHost.querySelector?.('#mobileMainCloseButton')
			if (closeButton?.nextSibling) {
				targetHost.insertBefore(header, closeButton.nextSibling)
			} else {
				targetHost.prepend(header)
			}
		}
	}

	function ensureWrapperWithForm() {
		const formShell = doc.getElementById('form_sheld')
		if (!(formShell instanceof HTMLElement) || !formShell.parentNode) return null

		if (!formShellWrapper.isConnected) {
			originalFormParent = formShell.parentNode
			originalFormNextSibling = isDomNode(formShell.nextSibling) ? formShell.nextSibling : null
			formShellWrapper.append(formShell)
			originalFormParent.insertBefore(formShellWrapper, originalFormNextSibling)
		} else if (!formShellWrapper.contains(formShell)) {
			formShellWrapper.append(formShell)
		}

		attachHeaderToHost()

		return formShell
	}

	function mountMobileRegion() {
		const formShell = ensureWrapperWithForm()
		if (!formShell) return
		sendFormLayout?.mount?.(formShell)
	}

	function restoreFormShell() {
		const formShell = doc.getElementById('form_sheld')
		if (formShell instanceof HTMLElement && formShellWrapper.contains(formShell)) {
			formShellWrapper.removeChild(formShell)
			if (originalFormParent instanceof HTMLElement) {
				if (isDomNode(originalFormNextSibling) && originalFormNextSibling.parentNode === originalFormParent) {
					originalFormParent.insertBefore(formShell, originalFormNextSibling)
				} else {
					originalFormParent.appendChild(formShell)
				}
			} else {
				formShellWrapper.parentNode?.insertBefore(formShell, formShellWrapper)
			}
		}
	}

	function unmountMobileRegion() {
		sendFormLayout?.unmount?.()
		if (header.isConnected) header.remove()
		restoreFormShell()
		if (formShellWrapper.isConnected) formShellWrapper.remove()
		if (mobileChatFileName?.isConnected) mobileChatFileName.remove()
		originalFormParent = null
		originalFormNextSibling = null
	}

	function enterMobileLayout() {
		isMobileLayoutActive = true
		ensureChatFileNameInBar()
		mountMobileRegion()
		if (navActionsContainer.childElementCount > 0) {
			syncNavActionsHost()
			startNavActionsObserver()
		}
		if (latestDisplayState) renderDisplayState(latestDisplayState)
	}

	function exitMobileLayout() {
		isMobileLayoutActive = false
		stopNavActionsObserver()
		attachNavActionsTo(actionsContainer)
		sidebarPanels?.close?.()
		unmountMobileRegion()
	}

	function setHeaderHost(host, { detachIfMissing = false } = {}) {
		headerHost = host ?? null
		if (!headerHost && detachIfMissing && header.parentNode) {
			header.parentNode.removeChild(header)
		}
		if (isMobileLayoutActive) {
			attachHeaderToHost()
		}
	}

	return {
		enterMobileLayout,
		exitMobileLayout,
		setHeaderHost,
		getHeaderNode: () => header,
		setFileNameVisible: visible => {
			isFileNameVisible = !!visible
			if (mobileChatFileName) {
				const hasChat = latestDisplayState?.hasChat
				mobileChatFileName.style.display = hasChat && isFileNameVisible ? 'inline-flex' : 'none'
			}
		},
		destroy: () => {
			unsubscribeCharacterDisplay?.()
			sidebarPanels?.close?.()
			stopNavActionsObserver()
			attachNavActionsTo(actionsContainer)
			unmountMobileRegion()
		},
	}
}
