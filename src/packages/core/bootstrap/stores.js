import { createSidebarNavStore } from '@/packages/features/navigation/sidebarNavStore.js'
import { getDefaultGlobalStore } from '@/packages/core/state/globalStateStore.js'
import { createLoreState } from '@/packages/features/ai-settings/index.js'

export function createBootstrapStores() {
	const sidebarNavStore = createSidebarNavStore()
	const globalStateStore = getDefaultGlobalStore()

	const loreStores = createLoreState()

	return {
		sidebarNavStore,
		globalStateStore,
		...loreStores,
	}
}
