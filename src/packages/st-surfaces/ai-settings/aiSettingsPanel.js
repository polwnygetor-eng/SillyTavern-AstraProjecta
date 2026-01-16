import { getLucideIconMarkup } from '@/packages/ui-kit/dom/icons/lucide.js'
import { portBackgroundDrawer } from '@/packages/st-surfaces/backgrounds/index.js'
import { createCompletionPopupMover } from './completionPopupRelocator.js'
import { DRAWER_MAPPINGS, preparePortedDrawers } from './portedDrawers.js'

let activeCompletionPopupMover = null

function teardownCompletionPopupMover() {
	if (activeCompletionPopupMover && typeof activeCompletionPopupMover.dispose === 'function') {
		try { activeCompletionPopupMover.dispose() } catch (_) {}
	}
	activeCompletionPopupMover = null
}

/**
 * Render the AI Settings panel using pre-ported drawer items.
 * Keeps the original tab headings and external title slot behavior.
 */
export function renderAiSettings(container, deps) {
	const {
		createSecondaryTabs,
		sidebarHeader,
		sidebarHeaderTitleSlot,
		portedDrawerItems = [],
		completionPopupOptions = {},
	} = deps || {}

	container.innerHTML = ''
	teardownCompletionPopupMover()

	if (Array.isArray(portedDrawerItems) && portedDrawerItems.length > 0) {
		const DEFAULTS = {
			'left-nav-panel': { icon: 'sliders-horizontal', label: 'AI Response Configuration' },
			'rm_api_block': { icon: 'plug-2', label: 'API Connections' },
			'AdvancedFormatting': { icon: 'type', label: 'AI Response Formatting' },
		}

		const AI_HEADINGS = Object.fromEntries(
			portedDrawerItems.map(item => {
				const base = DEFAULTS[item.id] || {}
				const iconName = item.icon || base.icon
				return [
					item.id,
					{
						icon: iconName ? getLucideIconMarkup(iconName) : undefined,
						label: item.heading || base.label || item.title || item.id,
					},
				]
			})
		)

		const tabs = createSecondaryTabs(portedDrawerItems, {
			headings: AI_HEADINGS,
			externalTitleSlot: sidebarHeaderTitleSlot || sidebarHeader,
			idPrefix: 'tabs-ai',
			titleSlotGuard: 'ai-settings',
		})

		tabs.root.style.flexGrow = '1'
		tabs.root.style.overflowY = 'auto'
		container.appendChild(tabs.root)

		activeCompletionPopupMover = createCompletionPopupMover({
			...completionPopupOptions,
			tabsRoot: completionPopupOptions?.tabsRoot ?? tabs.root,
		})

		return { tabsApi: tabs, dispose: teardownCompletionPopupMover }
	}

	container.innerHTML = '<div class="panel-subtitle" style="padding: 1rem;">Could not load AI settings content.</div>'
	activeCompletionPopupMover = createCompletionPopupMover({
		...completionPopupOptions,
		tabsRoot: completionPopupOptions?.tabsRoot ?? null,
	})

	return { tabsApi: null, dispose: teardownCompletionPopupMover }
}

export function hydrateAiSettingsTab({
	getSidebarTabContent,
	createSecondaryTabs,
	sidebarHeader,
	sidebarHeaderTitleSlot,
	sidebarHeaderActions,
	portDrawerInto,
	backgroundDrawerHost,
	backgroundPanelFallback,
	mappings = DRAWER_MAPPINGS,
	completionPopupOptions,
} = {}) {
	const portedDrawerItems = preparePortedDrawers({ portDrawerInto, mappings })
	const backgroundDrawer = portBackgroundDrawer({
		portDrawerInto,
		host: backgroundDrawerHost,
		fallbackHost: backgroundPanelFallback,
	})
	if (!backgroundDrawer) {
		console.warn('[AstraProjecta] Failed to port Backgrounds drawer into the right sidebar.')
	}

	const sidebarTabs = typeof getSidebarTabContent === 'function' ? getSidebarTabContent() : null
	if (sidebarTabs?.['ai-settings']) {
		const { tabsApi, dispose } = renderAiSettings(sidebarTabs['ai-settings'], {
			createSecondaryTabs,
			sidebarHeader,
			sidebarHeaderTitleSlot,
			sidebarHeaderActions,
			portedDrawerItems,
			completionPopupOptions,
		})

		return { tabsApi, backgroundDrawer, dispose }
	}

	return { tabsApi: null, backgroundDrawer, dispose: teardownCompletionPopupMover }
}

export { DRAWER_MAPPINGS, preparePortedDrawers }
