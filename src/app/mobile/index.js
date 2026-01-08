export { createMobileRuntime } from './runtime.js'

export {
	MOBILE_LAYOUT_CLASS,
	MOBILE_MAIN_VISIBLE_CLASS,
	isMobileLayoutActive,
	showMobileMainArea,
	hideMobileMainArea,
	resetMobileMainArea,
	createMobileLayoutState,
	createSyncMainVisibilityFromChat,
} from './state/index.js'

export {
	MOBILE_OVERLAY_HOST_ID,
	MOBILE_SIDEBAR_HOST_ID,
	MOBILE_MAIN_HOST_ID,
	MOBILE_MAIN_CLOSE_BUTTON_ID,
	MOBILE_SIDEBAR_NAV_RAIL_ID,
} from './styles/index.js'

export { createMobileOverlayHosts, createMobileMainCloseButton } from './ui/index.js'

export { getMobileMediaQuery, isMobile, MOBILE_MEDIA_QUERY } from './utils/index.js'
