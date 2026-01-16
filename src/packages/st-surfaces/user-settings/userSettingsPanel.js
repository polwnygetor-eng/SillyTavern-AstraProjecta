import { getLucideIconMarkup } from '@/packages/ui-kit/dom/icons/lucide.js'
import { portUserSettingsDrawer } from './portedDrawer.js'

const SETTINGS_ICON = getLucideIconMarkup('settings')
const ASTRA_ICON = getLucideIconMarkup('asterisk')

/**
 * Render the SillyTavern Settings tabs into the provided container.
 * Keeps tab headings and external title slot behavior consistent.
 */
export function renderUserSettings(container, {
	createSecondaryTabs,
	sidebarHeader,
	sidebarHeaderTitleSlot,
	portDrawerInto,
}) {
	container.innerHTML = ''

	// Prepare content for the SillyTavern settings tab (ported from the host drawer)
	const stSettingsContent = document.createElement('div')
	const userSettingsDrawer = portUserSettingsDrawer({
		portDrawerInto,
		host: stSettingsContent,
	})
	if (!userSettingsDrawer)
		stSettingsContent.innerHTML = '<div class="panel-subtitle" style="padding: 1rem;">Could not load SillyTavern Settings.</div>'

	// Placeholder content for your custom expansion settings tab
	const astraProjectaContent = document.createElement('div')
	astraProjectaContent.innerHTML = '<div class="panel-subtitle" style="padding: 1rem;">Content for AstraProjecta is not yet implemented.</div>'

	const items = [
		{ id: 'st-user-settings', title: 'SillyTavern', content: stSettingsContent },
		{ id: 'astra-projecta', title: 'AstraProjecta', content: astraProjectaContent },
	]

	const HEADINGS = {
		'st-user-settings': { icon: SETTINGS_ICON, label: 'SillyTavern Settings' },
		'astra-projecta': { icon: ASTRA_ICON, label: 'AstraProjecta Settings' },
	}

	const tabs = createSecondaryTabs(items, {
		headings: HEADINGS,
		externalTitleSlot: sidebarHeaderTitleSlot || sidebarHeader,
		idPrefix: 'tabs-user',
		titleSlotGuard: 'user-settings',
	})

	container.appendChild(tabs.root)
	return { tabsApi: tabs }
}
