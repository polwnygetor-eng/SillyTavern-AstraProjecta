export {
	DRAWER_MAPPINGS,
	renderAiSettings,
	preparePortedDrawers,
	hydrateAiSettingsTab,
} from '@/packages/st-surfaces/ai-settings/index.js'

export { portBackgroundDrawer } from '@/packages/st-surfaces/backgrounds/index.js'

export { createLoreState } from './right-sidebar/state/loreState.js'

export {
	createRightSidebar,
	createRightSidebarRuntime,
	buildLoreUI,
	createChatInfo,
	createLorePanelController,
	createCharacterPortrait,
	createEntityInfoPanel,
	resolveEntityMeta,
} from './right-sidebar/index.js'

export { TOGGLE_ENTITY_INFO_PANEL_EVENT } from './right-sidebar/panels/entity-info/events/eventNames.js'

export {
	initLoreService,
	updateLoreEntriesIfNeeded,
} from './right-sidebar/panels/index.js'
