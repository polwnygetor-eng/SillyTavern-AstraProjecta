import React from 'react'
import { createRoot } from 'react-dom/client'
import {
	Plus,
	Menu,
	WandSparkles,
	SendHorizontal,
	Pause,
	StepForward,
	VenetianMask,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { ensureSendFormPanel } from '@/packages/ui-kit/dom/sendFormPanel.js'

const enqueueMicrotask =
	typeof queueMicrotask === 'function' ? queueMicrotask : (cb => Promise.resolve().then(cb))

const BUTTON_CONFIG = [
	{
		id: 'options_button',
		icon: Menu,
		fallbackLabel: 'Options',
		slot: 'left',
		clickMode: 'proxy',
		visibilityMode: 'inherit',
	},
	{
		id: 'extensionsMenuButton',
		icon: WandSparkles,
		fallbackLabel: 'Extensions',
		slot: 'left',
		clickMode: 'proxy',
		visibilityMode: 'inherit',
	},
	{
		id: 'astraSendFormMore',
		icon: Plus,
		fallbackLabel: 'More',
		slot: 'left',
		clickMode: 'proxy',
		visibilityMode: 'inherit',
		className: 'astra-send-action__button--more',
	},
	{
		id: 'send_but',
		icon: SendHorizontal,
		fallbackLabel: 'Send',
		slot: 'right',
		clickMode: 'direct',
		visibilityMode: 'hideWhenGenerating',
	},
	{
		id: 'mes_stop',
		icon: Pause,
		fallbackLabel: 'Stop',
		slot: 'right',
		clickMode: 'direct',
		visibilityMode: 'showWhenGenerating',
	},
	{
		id: 'mes_continue',
		icon: StepForward,
		fallbackLabel: 'Continue',
		slot: 'right',
		clickMode: 'direct',
		visibilityMode: 'hideWhenGenerating',
	},
	{
		id: 'mes_impersonate',
		icon: VenetianMask,
		fallbackLabel: 'Impersonate',
		slot: 'right',
		clickMode: 'direct',
		visibilityMode: 'hideWhenGenerating',
	},
]

function stripLegacyIconClasses(target) {
	if (!(target instanceof HTMLElement)) return
	const classesToRemove = Array.from(target.classList).filter(name => (
		name === 'fa'
		|| name === 'fa-solid'
		|| name === 'fa-fw'
		|| name.startsWith('fa-')
	))
	classesToRemove.forEach(name => target.classList.remove(name))
}

function readButtonState(target, visibilityMode, trackExpanded = false) {
	if (!(target instanceof HTMLElement)) {
		return { shouldHideByMode: true, isDisabled: true, isExpanded: false }
	}

	const body = target.ownerDocument?.body
	const isGenerating = body?.dataset?.generating === 'true' || body?.dataset?.swiping === 'true'

	const shouldHideByMode = (
		(visibilityMode === 'hideWhenGenerating' && isGenerating)
		|| (visibilityMode === 'showWhenGenerating' && !isGenerating)
	)

	const isDisabled = target.hasAttribute('disabled')
		|| target.getAttribute('aria-disabled') === 'true'
		|| target.classList.contains('disabled')

	const isExpanded = trackExpanded
		? (() => {
			const datasetExpanded = target.dataset?.astraExpanded
			if (datasetExpanded !== undefined) {
				return datasetExpanded === 'true'
			}
			return target.getAttribute('aria-expanded') === 'true'
				|| target.getAttribute('aria-pressed') === 'true'
				|| target.dataset?.expanded === 'true'
				|| target.dataset?.open === 'true'
				|| target.dataset?.state === 'open'
				|| target.classList.contains('active')
				|| target.classList.contains('open')
				|| target.classList.contains('opened')
		})()
		: false

	return { shouldHideByMode, isDisabled, isExpanded }
}

function SendFormAction({
	target,
	Icon,
	label,
	clickMode,
	visibilityMode,
	className,
	trackExpanded = false,
}) {
	const [state, setState] = React.useState(() => readButtonState(target, visibilityMode, trackExpanded))
	const doc = target?.ownerDocument

	React.useEffect(() => {
		setState(readButtonState(target, visibilityMode, trackExpanded))
		if (!(target instanceof HTMLElement)) return undefined

		const observer = new MutationObserver(() => {
			setState(readButtonState(target, visibilityMode, trackExpanded))
		})

		observer.observe(target, {
			attributes: true,
			attributeFilter: [
				'class',
				'style',
				'disabled',
				'aria-disabled',
				'aria-expanded',
				'aria-pressed',
				'data-expanded',
				'data-astra-expanded',
				'data-open',
				'data-state',
			],
		})

		return () => observer.disconnect()
	}, [target, visibilityMode, trackExpanded, doc])

	React.useEffect(() => {
		if (!(target instanceof HTMLElement)) return undefined
		const body = target.ownerDocument?.body
		if (!body) return undefined

		const observer = new MutationObserver(() => {
			setState(readButtonState(target, visibilityMode, trackExpanded))
		})

		observer.observe(body, {
			attributes: true,
			attributeFilter: ['data-generating', 'data-swiping'],
		})

		return () => observer.disconnect()
	}, [target, visibilityMode, trackExpanded])

	React.useEffect(() => {
		if (!(target instanceof HTMLElement)) return undefined
		target.classList.toggle('astra-send-action--hidden', state.shouldHideByMode)
		return () => {
			target.classList.remove('astra-send-action--hidden')
		}
	}, [target, state.shouldHideByMode])

	React.useEffect(() => {
		if (!(target instanceof HTMLElement) || !trackExpanded) return undefined

		const getOptionsMenu = () => {
			if (!doc) return null
			return (
				doc.getElementById('options')
				|| doc.querySelector('[data-options-menu]')
				|| doc.querySelector('[data-menu-id="options"]')
				|| doc.querySelector('.options-menu')
			)
		}

		const isMenuVisible = menu => {
			if (!(menu instanceof HTMLElement)) return false
			if (menu.hidden) return false
			if (menu.getAttribute('aria-hidden') === 'true') return false
			const rect = menu.getBoundingClientRect?.()
			return menu.offsetParent !== null && rect?.width !== 0 && rect?.height !== 0
		}

		const collapse = () => {
			if (target.dataset.astraExpanded === 'false') return
			target.dataset.astraExpanded = 'false'
			target.setAttribute('aria-expanded', 'false')
			setState(readButtonState(target, visibilityMode, trackExpanded))
		}

		const handleClick = () => {
			setTimeout(() => {
				setState(prev => {
					const next = readButtonState(target, visibilityMode, trackExpanded)
					if (next.isExpanded === prev.isExpanded) {
						const forced = !prev.isExpanded
						target.dataset.astraExpanded = String(forced)
						target.setAttribute('aria-expanded', String(forced))
						next.isExpanded = forced
					}
					return next
				})
			}, 0)
		}

		const handleGlobalPointerDown = event => {
			if (!(event.target instanceof Node)) return
			const menu = getOptionsMenu()
			const isOnButton = target.contains(event.target)
			const isInMenu = menu?.contains(event.target)
			if (isOnButton || isInMenu) return
			setTimeout(() => {
				const nextMenu = getOptionsMenu()
				if (!isMenuVisible(nextMenu)) {
					collapse()
				}
			}, 0)
		}

		const menuObserver = new MutationObserver(() => {
			const menu = getOptionsMenu()
			if (!isMenuVisible(menu)) {
				collapse()
			}
		})

		if (doc?.body) {
			menuObserver.observe(doc.body, {
				childList: true,
				subtree: true,
				attributes: true,
				attributeFilter: ['class', 'style', 'hidden', 'aria-hidden'],
			})
		}

		target.addEventListener('click', handleClick)
		doc?.addEventListener('pointerdown', handleGlobalPointerDown, true)

		return () => {
			target.removeEventListener('click', handleClick)
			doc?.removeEventListener('pointerdown', handleGlobalPointerDown, true)
			menuObserver.disconnect()
		}
	}, [target, trackExpanded, visibilityMode, doc])

	const ariaLabel = label || undefined

	return (
		<button
			type="button"
			className={cn('astra-send-action__button', className)}
			disabled={state.isDisabled}
			aria-label={ariaLabel}
			aria-expanded={trackExpanded ? state.isExpanded : undefined}
			tabIndex={clickMode === 'proxy' ? undefined : -1}
		>
			<Icon aria-hidden="true" className="astra-send-action__icon" />
		</button>
	)
}

export function initializeSendFormActions({ document }) {
	if (!document) return null

	const buttonRoots = new Map()
	let isHydrating = false

	const hydrate = () => {
		isHydrating = false

		const panelBits = ensureSendFormPanel(document)
		if (!panelBits) return false

		const activeIds = new Set()

		BUTTON_CONFIG.forEach((config) => {
			const target = document.getElementById(config.id)
			if (!(target instanceof HTMLElement)) return

			activeIds.add(config.id)

			const existing = buttonRoots.get(config.id)
			const hasNewElement = existing?.element !== target

			if (hasNewElement && existing?.root) {
				existing.root.unmount()
				buttonRoots.delete(config.id)
			}

			if (!buttonRoots.has(config.id)) {
				stripLegacyIconClasses(target)
				target.classList.add('astra-send-form-action', `astra-send-form-action--${config.slot}`)
				target.setAttribute('data-astra-send-action', config.id)
				if (config.trackExpanded && !target.dataset.astraExpanded) {
					const initialExpanded = target.getAttribute('aria-expanded') === 'true'
						|| target.getAttribute('aria-pressed') === 'true'
					target.dataset.astraExpanded = String(initialExpanded)
					target.setAttribute('aria-expanded', String(initialExpanded))
				}
				if (target.firstChild) {
					target.replaceChildren()
				}
				const root = createRoot(target)
				buttonRoots.set(config.id, { element: target, root })
			}

			const label = target.getAttribute('title') || config.fallbackLabel
			const entry = buttonRoots.get(config.id)
			target.removeAttribute('title')

			entry?.root?.render(
				<SendFormAction
					target={target}
					Icon={config.icon}
					label={label}
					clickMode={config.clickMode}
					visibilityMode={config.visibilityMode}
					className={config.className}
					trackExpanded={config.trackExpanded}
				/>,
			)
		})

		// Clean up roots whose elements disappeared
		buttonRoots.forEach((entry, id) => {
			if (activeIds.has(id)) return
			entry?.root?.unmount()
			buttonRoots.delete(id)
		})

		return true
	}

	const observer = new MutationObserver(() => {
		if (isHydrating) return
		isHydrating = true
		enqueueMicrotask(() => hydrate())
	})

	observer.observe(document.body, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: ['class', 'style'],
	})

	hydrate()

	return {
		destroy: () => {
			observer.disconnect()
			buttonRoots.forEach(entry => entry?.root?.unmount())
			buttonRoots.clear()
		},
	}
}
