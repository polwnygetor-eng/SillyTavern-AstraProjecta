export function createContentSizeWatcher(onChange) {
	let resizeObserver = null
	let mutationObserver = null
	let target = null

	const notify = () => {
		if (typeof onChange === 'function') {
			onChange()
		}
	}

	const setTarget = nextTarget => {
		const element = nextTarget instanceof HTMLElement ? nextTarget : null
		if (element === target) return

		if (resizeObserver && target) {
			resizeObserver.unobserve(target)
		}
		if (mutationObserver) {
			mutationObserver.disconnect()
			mutationObserver = null
		}

		target = element
		if (!target) return

		if (typeof ResizeObserver === 'function') {
			if (!resizeObserver) {
				resizeObserver = new ResizeObserver(() => notify())
			}
			resizeObserver.observe(target)
		} else {
			mutationObserver = new MutationObserver(() => notify())
			mutationObserver.observe(target, {
				childList: true,
				subtree: true,
				attributes: true,
				characterData: true,
			})
		}
	}

	const destroy = () => {
		if (resizeObserver && target) {
			resizeObserver.unobserve(target)
		}
		if (mutationObserver) {
			mutationObserver.disconnect()
			mutationObserver = null
		}
		target = null
	}

	return { setTarget, destroy }
}
