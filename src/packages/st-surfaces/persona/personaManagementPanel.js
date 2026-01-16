import { getLucideIconMarkup } from '@/packages/ui-kit/dom/icons/lucide.js'
import { portPersonaManagementDrawer } from './portedDrawer.js'

const PERSONA_MANAGE_ICON = getLucideIconMarkup('user-cog')
const PERSONA_EDIT_ICON = getLucideIconMarkup('user-pen')

/**
 * Render the Persona Management panel into the given container.
 * - Keeps internal .persona_management_* DOM handling intact.
 * - Uses injected deps to avoid global coupling.
 * - Returns { tabsApi } for external header/title synchronization.
 */
export function renderPersonaManagement(container, deps) {
	const {
		createSecondaryTabs,
		sidebarHeader,
		sidebarHeaderTitleSlot,
		portDrawerInto,
	} = deps
	container.innerHTML = ''

	const manageContent = document.createElement('div')
	const editContent = document.createElement('div')

	const personaManagementDrawer = portPersonaManagementDrawer({
		portDrawerInto,
		host: manageContent,
	})

	if (personaManagementDrawer) {
		const currentPersonaEl = personaManagementDrawer.querySelector('.persona_management_current_persona')
		if (currentPersonaEl)
			editContent.appendChild(currentPersonaEl)
		else
			editContent.innerHTML = '<div class="panel-subtitle" style="padding:1rem;">Could not find the persona editing block.</div>'

		const globalSettingsEl = manageContent.querySelector('.persona_management_global_settings')
		const blockEl = manageContent.querySelector('#persona-management-block')
		if (globalSettingsEl && blockEl && globalSettingsEl !== blockEl.previousElementSibling)
			blockEl.parentNode.insertBefore(globalSettingsEl, blockEl)
	} else {
		const err = '<div class="panel-subtitle" style="padding:1rem;">Could not find #PersonaManagement in the page.</div>'
		manageContent.innerHTML = err
		editContent.innerHTML = err
	}

	const items = [
		{ id: 'persona-manage', title: 'Manage', content: manageContent },
		{ id: 'persona-edit', title: 'Edit', content: editContent },
	]

	const HEADINGS = {
		'persona-manage': { icon: PERSONA_MANAGE_ICON, label: 'Persona Management' },
		'persona-edit': { icon: PERSONA_EDIT_ICON, label: 'Persona Editing' },
	}

	const tabs = createSecondaryTabs(items, {
		headings: HEADINGS,
		externalTitleSlot: sidebarHeaderTitleSlot || sidebarHeader,
		idPrefix: 'tabs-persona',
		titleSlotGuard: 'persona-management',
	})

	container.appendChild(tabs.root)
	return { tabsApi: tabs }
}
