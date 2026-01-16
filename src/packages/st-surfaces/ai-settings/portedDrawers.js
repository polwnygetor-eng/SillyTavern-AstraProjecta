export const DRAWER_MAPPINGS = [
	{
		id: 'left-nav-panel',
		title: 'Config',
		heading: 'AI Response Configuration',
		icon: 'sliders-horizontal',
	},
	{
		id: 'rm_api_block',
		title: 'API',
		heading: 'API Connections',
		icon: 'plug-2',
	},
	{
		id: 'AdvancedFormatting',
		title: 'Advanced',
		heading: 'AI Response Formatting',
		icon: 'type',
	},
]

/**
 * Port configured ST drawers into staging containers for Astra tabs.
 * Returns an array suitable for createSecondaryTabs.
 */
export function preparePortedDrawers({ portDrawerInto, mappings = DRAWER_MAPPINGS } = {}) {
	if (typeof portDrawerInto !== 'function') return []

	const tabItems = []

	mappings.forEach(mapping => {
		const stagingContainer = document.createElement('div')
		const drawerElement = portDrawerInto(mapping.id, stagingContainer)
		if (drawerElement) {
			tabItems.push({
				id: mapping.id,
				title: mapping.title,
				heading: mapping.heading,
				icon: mapping.icon,
				content: drawerElement,
			})
		}
	})

	return tabItems
}
