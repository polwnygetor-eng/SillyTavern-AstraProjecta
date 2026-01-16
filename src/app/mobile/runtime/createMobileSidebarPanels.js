import { createMobileSidebarPanelsDrawer } from '@/app/mobile/ui/mobileSidebarPanelsDrawer.js'
import { getMobileMediaQuery } from '@/app/mobile/utils/index.js'
import { getNavSectionsWithIcons } from '@/packages/features/navigation/navConfig.js'
import { portDrawerInto } from '@/packages/ui-kit/dom/utils/drawers.js'

function createMobileDrawerHeader() {
	const doc = globalThis.document
	if (!doc) return null

	const host =
		doc.getElementById('mobileSidebarPanelHeaderHost') ??
		doc.createElement('div')
	if (!host.id) host.id = 'mobileSidebarPanelHeaderHost'
	if (!host.isConnected) {
		host.style.display = 'none'
		doc.body?.append(host)
	}

	const header = doc.createElement('header')
	header.id = 'mobileSidebarHeader'
	header.dataset.activeTab = 'chat'
	header.dataset.page = 'current'

	const titleSlot = doc.createElement('div')
	titleSlot.className = 'sidebar-header-title-slot'
	titleSlot.dataset.activeTab = 'chat'

	const heading = doc.createElement('span')
	heading.className = 'sts-heading'

	const icon = doc.createElement('span')
	icon.className = 'sts-heading__icon'

	const label = doc.createElement('span')
	label.className = 'sts-heading__label sidebar-title-label'
	label.textContent = 'Chat'

	heading.append(icon, label)

	const actions = doc.createElement('div')
	actions.className = 'sidebar-header-actions'

	titleSlot.append(heading)
	header.append(titleSlot, actions)
	host.append(header)

	return { header, titleSlot }
}

function buildNavIconMap() {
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
}

export function createMobileSidebarPanels({
	sidebarTabContent,
	sidebarHeader,
	sidebarHeaderTitleSlot,
	isMobileLayoutActive,
} = {}) {
	if (!sidebarTabContent) return null

	const mobileDrawerHeader = createMobileDrawerHeader()
	const headerNode = mobileDrawerHeader?.header ?? sidebarHeader ?? null
	const titleSlotNode = mobileDrawerHeader?.titleSlot ?? sidebarHeaderTitleSlot ?? null
	const navIconMap = buildNavIconMap()

	const mirroredTabs = new WeakSet()
	const mirrorSecondaryTabHeadings = mirrorSlot => {
		if (!(mirrorSlot instanceof HTMLElement)) return
		Object.values(sidebarTabContent || {}).forEach(panel => {
			if (!(panel instanceof HTMLElement)) return
			panel.querySelectorAll?.('.secondary-tabs-root')?.forEach(root => {
				const api = root?.__astraSecondaryTabsApi
				if (api?.addMirrorTitleSlot && !mirroredTabs.has(root)) {
					api.addMirrorTitleSlot(mirrorSlot)
					api.updateCurrentHeading?.()
					mirroredTabs.add(root)
				}
			})
		})
	}

	mirrorSecondaryTabHeadings(titleSlotNode)

	const ensureWorldInfoPanel = () => {
		const container = sidebarTabContent?.['world-info']
		if (!container) return
		const drawer = portDrawerInto('WorldInfo', container)
		if (drawer) {
			drawer.style.display = ''
		}
	}

	const drawer = createMobileSidebarPanelsDrawer({
		panels: [
			sidebarTabContent?.['ai-settings']
				? {
						id: 'ai-settings',
						node: sidebarTabContent['ai-settings'],
						title: 'AI Settings',
						headingIcon: navIconMap.get('ai-settings'),
						preserveTitleSlot: true,
				  }
				: null,
			sidebarTabContent?.['character-management']
				? {
						id: 'character-management',
						node: sidebarTabContent['character-management'],
						title: 'Character Management',
						headingIcon: navIconMap.get('character-management'),
				  }
				: null,
			sidebarTabContent?.['world-info']
				? {
						id: 'world-info',
						node: sidebarTabContent['world-info'],
						title: 'Worlds/Lorebooks',
						headingIcon: navIconMap.get('world-info'),
						prepare: ensureWorldInfoPanel,
				  }
				: null,
		].filter(Boolean),
		header: headerNode,
		titleSlot: titleSlotNode,
		getMediaQuery: getMobileMediaQuery,
		isMobileLayoutActive,
	})

	return {
		...drawer,
		open: panelId => {
			mirrorSecondaryTabHeadings(titleSlotNode)
			drawer?.open?.(panelId)
		},
	}
}
