import React from 'react'
import { getMobileMediaQuery } from '@/packages/core/utils/device.js'

export function useMobileLayoutMatch() {
	const [isMobile, setIsMobile] = React.useState(() => {
		const mql = getMobileMediaQuery()
		return mql ? mql.matches : false
	})

	React.useEffect(() => {
		const mql = getMobileMediaQuery()
		if (!mql) return undefined
		const handleChange = () => setIsMobile(mql.matches)
		handleChange()
		mql.addEventListener('change', handleChange)
		return () => mql.removeEventListener('change', handleChange)
	}, [])

	return isMobile
}

function createSwipeTracker(surface, { pointerTypes, horizontalThreshold, verticalTolerance, biasCheck, ignoreSelector }, onSwipe, gestureState) {
	let isTracking = false
	let startX = 0
	let startY = 0
	let pointerId = null

	const shouldIgnoreTarget = (target) => {
		if (!(target instanceof Element)) return false
		return ignoreSelector ? Boolean(target.closest(ignoreSelector)) : false
	}

	const handlePointerDown = (event) => {
		if (event.pointerType && !pointerTypes.includes(event.pointerType)) return
		if (shouldIgnoreTarget(event.target)) return
		isTracking = true
		startX = event.clientX
		startY = event.clientY
		pointerId = event.pointerId ?? null
	}

	const handlePointerMove = (event) => {
		if (!isTracking) return
		const dx = event.clientX - startX
		const dy = event.clientY - startY

		if (Math.abs(dy) > verticalTolerance) {
			isTracking = false
			return
		}

		if (typeof biasCheck === 'function' && !biasCheck(dx, dy)) {
			return
		}

		if (Math.abs(dx) < horizontalThreshold) return
		if (gestureState.handledPointerId && gestureState.handledPointerId === pointerId) {
			isTracking = false
			return
		}

		isTracking = false
		gestureState.handledPointerId = pointerId
		if (typeof onSwipe === 'function') {
			onSwipe(dx < 0 ? 'next' : 'prev')
		}
	}

	const handlePointerUp = () => {
		if (gestureState.handledPointerId === pointerId) {
			gestureState.handledPointerId = null
		}
		isTracking = false
	}

	surface.addEventListener('pointerdown', handlePointerDown)
	surface.addEventListener('pointermove', handlePointerMove)
	surface.addEventListener('pointerup', handlePointerUp)
	surface.addEventListener('pointercancel', handlePointerUp)

	return {
		destroy: () => {
			surface.removeEventListener('pointerdown', handlePointerDown)
			surface.removeEventListener('pointermove', handlePointerMove)
			surface.removeEventListener('pointerup', handlePointerUp)
			surface.removeEventListener('pointercancel', handlePointerUp)
		},
	}
}

export function useTabsSwipe({ enabled, onSwipe }) {
	const ref = React.useRef(null)

	React.useEffect(() => {
		if (!enabled) return undefined
		const surface = ref.current
		if (!(surface instanceof HTMLElement)) return undefined

		const gestureState = { handledPointerId: null }
		const pointerTypes = ['touch', 'pen']

		const trackers = [
			createSwipeTracker(
				surface,
				{
					pointerTypes,
					horizontalThreshold: 18,
					verticalTolerance: 28,
					biasCheck: (dx, dy) => Math.abs(dx) >= Math.abs(dy) + 6,
					ignoreSelector: 'input, textarea, select, [contenteditable="true"]',
				},
				onSwipe,
				gestureState,
			),
			createSwipeTracker(
				surface,
				{
					pointerTypes,
					horizontalThreshold: 28,
					verticalTolerance: 20,
					biasCheck: (dx, dy) => Math.abs(dx) >= Math.abs(dy) + 10,
					ignoreSelector: 'button, a, input, textarea, select, [role="button"], [role="tab"]',
				},
				onSwipe,
				gestureState,
			),
		]

		return () => trackers.forEach(tracker => tracker.destroy())
	}, [enabled, onSwipe])

	return ref
}
