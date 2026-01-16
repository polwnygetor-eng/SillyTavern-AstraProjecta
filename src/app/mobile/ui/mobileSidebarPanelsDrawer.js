import React, { useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { MOBILE_OVERLAY_HOST_ID } from '@/app/mobile/styles/classes.js'
import { getMobileMediaQuery, isMobile } from '@/app/mobile/utils/index.js'

const DRAWER_EXIT_FALLBACK_MS = 560

function DrawerPanelHost({ contentNode, headerNode }) {
	const hostRef = useRef(null)

	useEffect(() => {
		const target = hostRef.current
		if (!target) {
			return undefined
		}

		const restoreQueue = []
		const moveNode = node => {
			if (!(node instanceof HTMLElement)) return
			restoreQueue.push({
				node,
				parent: node.parentElement,
				nextSibling: node.nextSibling,
			})
			target.append(node)
		}

		moveNode(headerNode)
		moveNode(contentNode)

		return () => {
			restoreQueue.forEach(entry => {
				const { node, parent, nextSibling } = entry
				if (!(node instanceof HTMLElement)) return
				if (parent instanceof HTMLElement) {
					if (nextSibling && nextSibling.parentNode === parent) {
						parent.insertBefore(node, nextSibling)
					} else {
						parent.append(node)
					}
				}
			})
		}
	}, [contentNode, headerNode])

	return <div className="astra-mobile-sidebar-panel-drawer__panel" ref={hostRef} />
}

function MobileSidebarPanelDrawer({ open, contentNode, headerNode, container, onOpenChange, title }) {
	const drawerTitle = title || 'Sidebar panel'
	return (
		<Drawer open={open} onOpenChange={onOpenChange}>
			<DrawerContent className="astra-mobile-sidebar-panel-drawer" container={container}>
				<DrawerTitle className="sr-only">{drawerTitle}</DrawerTitle>
				<DrawerDescription className="sr-only">Sidebar panel content</DrawerDescription>
				<div className="astra-mobile-sidebar-panel-drawer__body">
					<DrawerPanelHost contentNode={contentNode} headerNode={headerNode} />
				</div>
			</DrawerContent>
		</Drawer>
	)
}

function resolveOverlayContainer(overlayHostId = MOBILE_OVERLAY_HOST_ID) {
	const overlay = overlayHostId ? document.getElementById(overlayHostId) : null
	if (overlay instanceof HTMLElement) return overlay
	return document.body ?? null
}

function subscribeToMediaQuery(mediaQuery, handler) {
	if (!mediaQuery || typeof handler !== 'function') return () => {}
	if (typeof mediaQuery.addEventListener === 'function') {
		mediaQuery.addEventListener('change', handler)
		return () => mediaQuery.removeEventListener('change', handler)
	}
	if (typeof mediaQuery.addListener === 'function') {
		mediaQuery.addListener(handler)
		return () => mediaQuery.removeListener(handler)
	}
	return () => {}
}

export function createMobileSidebarPanelsDrawer({
	panels = [],
	header = null,
	titleSlot = null,
	overlayHostId = MOBILE_OVERLAY_HOST_ID,
	getMediaQuery = getMobileMediaQuery,
	isMobileLayoutActive,
} = {}) {
	const definitions = new Map()
	;(Array.isArray(panels) ? panels : []).forEach(entry => {
		if (!entry || !entry.id || !(entry.node instanceof HTMLElement)) return
		definitions.set(entry.id, {
			node: entry.node,
			header: entry.header instanceof HTMLElement ? entry.header : header,
			titleSlot: entry.titleSlot instanceof HTMLElement ? entry.titleSlot : titleSlot,
			title: entry.title || entry.id,
			heading: entry.heading || entry.title || entry.id,
			headingIcon: entry.headingIcon || null,
			preserveTitleSlot: !!entry.preserveTitleSlot,
			prepare: typeof entry.prepare === 'function' ? entry.prepare : null,
		})
	})

	let drawerRoot = null
	let host = null
	let activeContentNode = null
	let activeHeaderNode = null
	let activeTitleSlot = null
	let teardownTimer = null
	let activePanelId = null
	let prevHeaderDataset = null

	const ensureRoot = () => {
		if (drawerRoot && host) return true
		const container = resolveOverlayContainer(overlayHostId)
		if (!container) return false
		host = document.createElement('div')
		host.id = 'astraMobileSidebarPanelDrawerHost'
		container.append(host)
		drawerRoot = createRoot(host)
		return true
	}

	const clearTeardownTimer = () => {
		if (teardownTimer) {
			clearTimeout(teardownTimer)
			teardownTimer = null
		}
	}

	const renderDrawer = ({ open, contentNode, headerNode, panelId }) => {
		if (!ensureRoot()) return
		const container = resolveOverlayContainer(overlayHostId)
		const definition = panelId ? definitions.get(panelId) : null
		const title = definition?.title || 'Sidebar panel'
		const handleOpenChange = nextOpen => {
			if (!nextOpen) {
				close()
			}
		}

		drawerRoot.render(
			<MobileSidebarPanelDrawer
				open={open}
				contentNode={contentNode}
				headerNode={headerNode}
				container={container}
				onOpenChange={handleOpenChange}
				title={title}
			/>
		)
	}

	const teardownDrawer = () => {
		const cleanup = () => {
			if (activeContentNode instanceof HTMLElement) {
				const prevDisplay = activeContentNode.dataset.astraMobilePrevDisplay
				if (typeof prevDisplay !== 'undefined') {
					activeContentNode.style.display = prevDisplay
				}
				delete activeContentNode.dataset.astraMobilePrevDisplay
			}
			if (drawerRoot) {
				drawerRoot.render(null)
				drawerRoot.unmount()
				drawerRoot = null
			}
			if (host?.parentNode) {
				host.parentNode.removeChild(host)
			}
			host = null
			activeContentNode = null
			activeHeaderNode = null
			if (prevHeaderDataset) {
				if (prevHeaderDataset.header && activeHeaderNode?.dataset) {
					activeHeaderNode.dataset.activeTab = prevHeaderDataset.header
				}
				if (prevHeaderDataset.title && activeTitleSlot?.dataset) {
					activeTitleSlot.dataset.activeTab = prevHeaderDataset.title
				}
			}
			activePanelId = null
			prevHeaderDataset = null
			document.body.classList.remove('astra-mobile-sidebar-panel-drawer-open')
			teardownTimer = null
		}
		if (teardownTimer) {
			cleanup()
			return
		}
		teardownTimer = window.setTimeout(cleanup, DRAWER_EXIT_FALLBACK_MS)
	}

	const close = () => {
		if (!drawerRoot) return
		renderDrawer({
			open: false,
			contentNode: activeContentNode,
			headerNode: activeHeaderNode,
			panelId: activePanelId,
		})
		teardownDrawer()
	}

	const mediaQuery = getMediaQuery()

	const syncFromMedia = () => {
		const matchesMedia = mediaQuery ? mediaQuery.matches : false
		const isMobileActive = typeof isMobileLayoutActive === 'function' ? !!isMobileLayoutActive() : isMobile()
		if (!matchesMedia && !isMobileActive) {
			close()
		}
	}

	const open = panelId => {
		const definition = definitions.get(panelId)
		if (!definition) return

		const matchesMedia = mediaQuery ? mediaQuery.matches : false
		const isMobileActive = typeof isMobileLayoutActive === 'function' ? !!isMobileLayoutActive() : isMobile()
		if (!matchesMedia && !isMobileActive) return

		definition.prepare?.()

		const { node } = definition
		const headerNode = definition.header
		const titleSlotNode = definition.titleSlot
		if (!node) return

		if (node instanceof HTMLElement) {
			node.dataset.astraMobilePrevDisplay = node.style.display
			node.style.display = 'flex'
		}

		if (!prevHeaderDataset) {
			prevHeaderDataset = {
				header: headerNode?.dataset?.activeTab ?? null,
				title: titleSlotNode?.dataset?.activeTab ?? null,
			}
		}
		const shouldPreserveTitle = !!definition.preserveTitleSlot

		if (headerNode?.dataset) headerNode.dataset.activeTab = panelId
		if (titleSlotNode?.dataset) titleSlotNode.dataset.activeTab = panelId

		if (!shouldPreserveTitle && titleSlotNode?.dataset) {
			delete titleSlotNode.dataset.activeTabId
		}

		if (titleSlotNode instanceof HTMLElement) {
			const headingText = definition.heading || definition.title || panelId
			const labelNode =
				titleSlotNode.querySelector?.('.sts-heading__label') ??
				titleSlotNode.querySelector?.('.sidebar-title-label') ??
				null
			const iconNode = titleSlotNode.querySelector?.('.sts-heading__icon') ?? null

			const hasExistingHeading = !!titleSlotNode.dataset?.activeTabId

			if (headingText && !(shouldPreserveTitle && hasExistingHeading)) {
				if (iconNode) {
					if (typeof definition.headingIcon === 'string') iconNode.innerHTML = definition.headingIcon
					else if (!shouldPreserveTitle) iconNode.innerHTML = ''
				}
				if (labelNode instanceof HTMLElement) {
					labelNode.textContent = headingText
				} else {
					titleSlotNode.replaceChildren(document.createTextNode(headingText))
				}
			} else if (!shouldPreserveTitle && !hasExistingHeading) {
				if (iconNode) iconNode.innerHTML = ''
				if (labelNode instanceof HTMLElement) labelNode.textContent = ''
				else titleSlotNode.replaceChildren()
			}
		}

		clearTeardownTimer()
		activeContentNode = node
		activeHeaderNode = headerNode instanceof HTMLElement ? headerNode : null
		activeTitleSlot = titleSlotNode instanceof HTMLElement ? titleSlotNode : null
		activePanelId = panelId
		renderDrawer({ open: true, contentNode: node, headerNode, panelId })
		document.body.classList.add('astra-mobile-sidebar-panel-drawer-open')
	}

	const destroy = () => {
		close()
		if (typeof unsubscribeMedia === 'function') unsubscribeMedia()
	}

	const unsubscribeMedia = subscribeToMediaQuery(mediaQuery, syncFromMedia)

	return {
		open,
		close,
		destroy,
		hasPanel: panelId => definitions.has(panelId),
		isOpen: () => !!activeContentNode,
	}
}
