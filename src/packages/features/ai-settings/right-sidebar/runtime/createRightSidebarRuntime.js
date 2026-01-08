import { createRightSidebar } from '../rightSidebar.js'
import { createLorePanelController, buildLoreUI } from '../panels/index.js'
import {
	hydrateAiSettingsTab as hydrateAiSettingsTabFeature,
	DRAWER_MAPPINGS,
} from '@/packages/features/ai-settings/panel/aiSettingsPanel.js'
import { createSecondaryTabs } from '@/packages/ui-kit/dom/components/index.js'
import { portDrawerInto } from '@/packages/ui-kit/dom/utils/drawers.js'
import { isMobileLayoutActive } from '@/app/mobile/state/layout.js'
import { createMobileRightSidebarDrawer } from './createMobileRightSidebarDrawer.js'

export function createRightSidebarRuntime({
	context,
	loreState,
	persistState,
	shellState,
	shellActions,
	shellDom,
	dependencies,
}) {
	const { eventSource, event_types } = context
	const {
		resolveCurrentEntity,
		setAiSettingsTabsApi,
	} = shellActions
	const {
		setPersistHandler,
		getSidebarTabContent,
	} = shellState
	const { sidebarHeader, sidebarHeaderTitleSlot, sidebarHeaderActions, characterIdentity } = shellDom
	const {
		SlashCommandParser,
		CFG,
		debounce,
	} = dependencies

	const rightSidebar = createRightSidebar({
		eventSource,
		event_types,
		resolveCurrentEntity,
	})

	const mobileDrawer = createMobileRightSidebarDrawer({
		rightSidebar,
		controller: rightSidebar.controller,
		getEntityInfoLabel: () => rightSidebar.controller?.getEntityInfoLabel?.(),
		isMobileLayoutActive,
	})

	if (characterIdentity && typeof rightSidebar.registerEntityInfoTrigger === 'function') {
		rightSidebar.registerEntityInfoTrigger(characterIdentity)
	}

	const loreController = createLorePanelController({
		containers: rightSidebar.loreContainers,
		badge: rightSidebar.loreBadge,
		state: loreState.state,
		getSortModeActive: loreState.getSortModeActive,
		getSortModePotential: loreState.getSortModePotential,
		getOptCaseSensitive: loreState.getOptCaseSensitive,
		getOptWholeWord: loreState.getOptWholeWord,
		SlashCommandParser,
		CFG,
		debounce,
		eventSource,
		eventTypes: event_types,
	})

	function initializeLoreUI() {
		const loreTabsApi = buildLoreUI({
			containers: rightSidebar.loreContainers,
			panelId: CFG.lore.panelId,
			createSecondaryTabs,
			values: loreState.getValues(),
			setters: {
				setSortModeActive: loreState.setSortModeActive,
				setSortModePotential: loreState.setSortModePotential,
				setOptCaseSensitive: loreState.setOptCaseSensitive,
				setOptWholeWord: loreState.setOptWholeWord,
			},
			fns: {
				expandAllIn: loreController.expandAllIn,
				collapseAllIn: loreController.collapseAllIn,
				renderActiveList: loreController.renderActiveList,
				renderActiveListAll: loreController.renderActiveListAll,
				renderPotentialList: loreController.renderPotentialList,
				renderPotentialListAll: loreController.renderPotentialListAll,
				updateLoreMatches: loreController.updateLoreMatches,
				persistState,
				setActiveLoreTab: loreController.setActiveLoreTab,
			},
			state: loreState.state,
			rightSidebarContent: rightSidebar.rightSidebarContent,
		})

		if (loreTabsApi?.elements && typeof loreController.registerLoreCounters === 'function') {
			loreController.registerLoreCounters(loreTabsApi.elements)
		}

		return loreTabsApi
	}

	function hydrateAiSettingsTab() {
		const { tabsApi } = hydrateAiSettingsTabFeature({
			getSidebarTabContent,
			createSecondaryTabs,
			sidebarHeader,
			sidebarHeaderTitleSlot,
			sidebarHeaderActions,
			portDrawerInto,
			backgroundDrawerHost: rightSidebar.backgroundDrawerHost,
			backgroundPanelFallback: rightSidebar.backgroundPanel,
			mappings: DRAWER_MAPPINGS,
		})
		if (typeof setAiSettingsTabsApi === 'function') setAiSettingsTabsApi(tabsApi)
	}

	return {
		rightSidebar,
		controllers: {
			lore: {
				initializeLoreUI,
				renderActiveList: loreController.renderActiveList,
				renderActiveListAll: loreController.renderActiveListAll,
				renderPotentialList: loreController.renderPotentialList,
				renderPotentialListAll: loreController.renderPotentialListAll,
				updateLoreMatches: loreController.updateLoreMatches,
				updateLoreBadge: loreController.updateLoreBadge,
				expandAllIn: loreController.expandAllIn,
				collapseAllIn: loreController.collapseAllIn,
				setActiveLoreTab: loreController.setActiveLoreTab,
				hookTextareaListeners: loreController.hookTextareaListeners,
				subscribeWorldInfoEvents: loreController.subscribeWorldInfoEvents,
			},
		},
		persistHandlers: {
			shell: handler => setPersistHandler?.(handler),
			rightSidebar: handler => rightSidebar.setPersistHandler?.(handler),
		},
		registers: {
			hydrateAiSettingsTab,
			registerLoreCounters: loreController.registerLoreCounters,
		},
		mobileDrawer,
	}
}
