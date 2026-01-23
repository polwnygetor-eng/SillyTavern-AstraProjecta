import { TOGGLE_ENTITY_INFO_PANEL_EVENT } from '@/packages/features/ai-settings/index.js'
import { createPrimaryHeadingNode } from '@/app/desktop/main/main-area/services/primaryHeading.js'

export function createMainHeaderShell({ document }) {
	const characterSection = document.createElement('div')
	characterSection.id = 'characterSection'
	characterSection.className = 'character-section'

	const characterIdentity = document.createElement('button')
	characterIdentity.id = 'characterIdentity'
	characterIdentity.className = 'character-identity'
	characterIdentity.type = 'button'
	characterIdentity.addEventListener('click', event => {
		if (characterIdentity.classList.contains('entity-info-trigger')) return
		event.preventDefault()
		const toggleEvent = new CustomEvent(TOGGLE_ENTITY_INFO_PANEL_EVENT, { bubbles: true })
		characterIdentity.dispatchEvent(toggleEvent)
	})

	const avatarWrapper = document.createElement('div')
	avatarWrapper.id = 'avatarWrapper'

	const characterAvatar = document.createElement('img')
	characterAvatar.id = 'characterAvatar'
	characterAvatar.className = 'character-avatar'
	characterAvatar.alt = 'Character Avatar'
	characterAvatar.loading = 'eager'
	characterAvatar.setAttribute('fetchpriority', 'high')
	characterAvatar.decoding = 'async'

	avatarWrapper.append(characterAvatar)

	const characterName = document.createElement('div')
	characterName.id = 'characterName'

	const characterNameLabel = document.createElement('span')
	characterNameLabel.id = 'characterNameLabel'
	characterNameLabel.textContent = 'Character'

	const groupMemberCount = document.createElement('span')
	groupMemberCount.id = 'groupMemberCount'
	groupMemberCount.title = 'Group members'
	groupMemberCount.style.display = 'none'

	characterName.append(characterNameLabel, groupMemberCount)
	characterIdentity.append(avatarWrapper, characterName)

	const chatFileName = document.createElement('div')
	chatFileName.id = 'chatFileName'
	chatFileName.classList.add('chat-header-role')
	chatFileName.style.display = 'none'

	const chatFileNameLabel = document.createElement('span')
	chatFileNameLabel.id = 'chatFileNameLabel'
	chatFileNameLabel.classList.add('chat-header-role__name')
	chatFileName.append(chatFileNameLabel)

	const chatManagerCatRoleIcon = document.createElement('div')
	chatManagerCatRoleIcon.id = 'chatManagerCatRoleIcon'
	chatManagerCatRoleIcon.setAttribute('aria-hidden', 'true')
	chatManagerCatRoleIcon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" class="icon icon-tabler icons-tabler-filled icon-tabler-point chat-header-role__icon"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M12 7a5 5 0 1 1 -4.995 5.217l-.005 -.217l.005 -.217a5 5 0 0 1 4.995 -4.783z" /></svg>`
	const chatManagerCatRoleIconSvg = chatManagerCatRoleIcon.querySelector('svg')
	if (chatManagerCatRoleIconSvg) {
		chatManagerCatRoleIconSvg.setAttribute('aria-hidden', 'true')
		chatManagerCatRoleIconSvg.setAttribute('focusable', 'false')
		chatManagerCatRoleIconSvg.classList.add('chat-header-role__icon')
	}

	characterSection.append(characterIdentity, chatManagerCatRoleIcon, chatFileName)

	const primaryTitleSlot = document.createElement('div')
	primaryTitleSlot.id = 'primaryTitleSlot'
	primaryTitleSlot.className = 'primary-title-slot astra-primary-title-slot'
	const defaultHeading = createPrimaryHeadingNode({
		document,
		navId: 'chat',
		label: 'Chat Area',
	})
	primaryTitleSlot.append(defaultHeading)

	const primaryTitleDivider = document.createElement('div')
	primaryTitleDivider.id = 'primaryTitleDivider'
	primaryTitleDivider.className = 'astra-primary-divider'

	return {
		characterSection,
		characterIdentity,
		characterAvatar,
		avatarWrapper,
		characterName,
		characterNameLabel,
		groupMemberCount,
		chatFileName,
		chatFileNameLabel,
		chatManagerCatRoleIcon,
		primaryTitleSlot,
		primaryTitleDivider,
	}
}
