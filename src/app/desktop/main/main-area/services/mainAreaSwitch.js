import { showChatView } from '@/app/desktop/main/main-area/views/chat/chatView.js'
import { showHomeView, hideHomeView } from '@/packages/features/home/main/homeView.js'
import { createPrimaryHeadingNode, applyPrimaryHeadingToSlot } from '@/app/desktop/main/main-area/services/primaryHeading.js'

function flattenNavSections(navItems) {
	if (!navItems) return []
	const coerceArray = section => (Array.isArray(section) ? section : [])
	return [
		...coerceArray(navItems.top),
		...coerceArray(navItems.middle),
		...coerceArray(navItems.bottom),
	]
}

function resolveNavMeta(navItems, navId) {
	return flattenNavSections(navItems).find(item => item.id === navId) ?? null
}

export async function switchMainToDrawer({ navId, drawerId, labelFallback }, deps) {
	const {
		ensurePrimaryTitleSlot,
		waitUntilCondition,
		portDrawerInto,
		enforceDrawerAlwaysOpen,
		MAIN_AREA_DRAWERS,
		navItems,
		mainContentWrapper,
		characterSection,
		sheld,
		primaryTitleDivider,
	} = deps

	hideHomeView({ mainContentWrapper })

	const navMeta = resolveNavMeta(navItems, navId)

	const titleSlot = ensurePrimaryTitleSlot()

	const heading = createPrimaryHeadingNode({
		navId: navMeta?.id ?? navId,
		label: navMeta?.main?.headingLabel || navMeta?.title || labelFallback,
		iconMarkup: navMeta?.iconMarkup || '',
	})

	applyPrimaryHeadingToSlot(titleSlot, heading, navMeta?.id ?? navId, { divider: primaryTitleDivider })
	if (characterSection) characterSection.style.display = 'none'

	const resolvedDrawerId = drawerId ?? navMeta?.main?.drawerId
	if (!resolvedDrawerId) return

	const ensureDrawer = () => document.getElementById(resolvedDrawerId)
	let target = ensureDrawer()
	if (!target)
		try {
			await waitUntilCondition(() => !!ensureDrawer(), 3000)
			target = ensureDrawer()
		} catch {
			/* ignore */
		}

	if (!target) {
		target = document.createElement('div')
		target.id = resolvedDrawerId
		target.className = 'drawer-content'
	}

	const mountedDrawer = portDrawerInto(target, mainContentWrapper)
	if (mountedDrawer) mountedDrawer.style.display = ''

	enforceDrawerAlwaysOpen(resolvedDrawerId)
	if (sheld) sheld.style.display = 'none'

	for (const id of MAIN_AREA_DRAWERS || []) {
		if (id === resolvedDrawerId) continue
		const other = document.getElementById(id)
		if (other) other.style.display = 'none'
	}
}

export async function updateMainForTab(tabId, forceChat = false, deps) {
	const { navItems, setWorkspaceMode, mainContentWrapper } = deps

	const navMeta = resolveNavMeta(navItems, tabId)
	const behavior = navMeta?.main?.type
	const targetViewId = navMeta?.main?.viewId || tabId
	const shouldForceChat = forceChat || navMeta?.main?.force === true

	if (typeof setWorkspaceMode === 'function') {
		setWorkspaceMode(targetViewId)
	}

	if (behavior === 'drawer') {
		hideHomeView({ mainContentWrapper })
		await switchMainToDrawer(
			{
				navId: targetViewId,
				drawerId: navMeta?.main?.drawerId,
				labelFallback: navMeta?.main?.headingLabel || navMeta?.title || targetViewId,
			},
			deps
		)
		return
	}

	if (behavior === 'view') {
		if (shouldForceChat || targetViewId === 'chat') {
			showChatView(deps)
			return
		}
		if (targetViewId === 'home') {
			showHomeView({
				...deps,
			})
			return
		}

		showChatView(deps)
		return
	}

	if (shouldForceChat) {
		showChatView(deps)
	}
}
