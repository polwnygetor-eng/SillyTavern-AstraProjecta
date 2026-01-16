import { getLucideIconMarkup } from '@/packages/ui-kit/dom/icons/lucide.js'
import {
	portCharacterManageDrawer,
	portCharacterAdvancedDrawer,
} from './portedDrawers.js'

const CHARACTER_MANAGE_ICON = getLucideIconMarkup('user-cog')
const CHARACTER_ADVANCED_ICON = getLucideIconMarkup('user-pen')

/**
 * Render the Character Management panel with secondary tabs.
 * Keeps original DOM structure, class names, and strings unchanged.
 */
export function renderCharacterManagement(container, deps) {
	const {
		createSecondaryTabs,
		sidebarHeader,
		sidebarHeaderTitleSlot,
		portDrawerInto,
	} = deps

	container.innerHTML = ''

	// ---- "Manage" tab content ----
	const manageContent = document.createElement('div')
	const manageDrawer = portCharacterManageDrawer({
		portDrawerInto,
		host: manageContent,
	})
	if (!manageDrawer)
		manageContent.innerHTML =
			'<div class="panel-subtitle" style="padding: 1rem;">Could not load Character Management content.</div>'

	// ---- "Advanced" tab content ----
	const advancedContent = document.createElement('div')
	const advancedDrawer = portCharacterAdvancedDrawer({
		portDrawerInto,
		host: advancedContent,
	})
	if (!advancedDrawer)
		advancedContent.innerHTML =
			'<div class="panel-subtitle" style="padding: 1rem;">Could not load Advanced Definitions content.</div>'

	const charManagementTabItems = [
		{ id: 'char-manage', title: 'Manage', content: manageContent },
		{ id: 'char-advanced', title: 'Advanced', content: advancedContent },
	]

	const CHAR_HEADINGS = {
		'char-manage': { icon: CHARACTER_MANAGE_ICON, label: 'Character Management' },
		'char-advanced': { icon: CHARACTER_ADVANCED_ICON, label: 'Advanced Definitions' },
	}

	const tabs = createSecondaryTabs(charManagementTabItems, {
		headings: CHAR_HEADINGS,
		externalTitleSlot: sidebarHeaderTitleSlot || sidebarHeader,
		idPrefix: 'tabs-char',
		titleSlotGuard: 'character-management',
	})

	container.appendChild(tabs.root)
	return { tabsApi: tabs }
}
