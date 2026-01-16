const MOBILE_LAYOUT_CLASS = 'astra-mobile-layout'
const INPUT_LAYOUT_CLASS = 'astra-layout-input'
const FORM_SHELL_ID = 'form_sheld'
const TEXTAREA_ID = 'send_textarea'
const LEFT_SEND_FORM_ID = 'leftSendForm'
const TOGGLE_WRAP_ID = 'leftSendFormToggle'
const TOGGLE_WRAP_CLASS = 'astra-send-form-toggle'
const TOGGLE_BUTTON_CLASS = 'astra-send-form-toggle__button'
const TOGGLE_ICON_CLASS = 'astra-send-form-toggle__icon'
const MORE_BUTTON_ID = 'astraSendFormMore'
const MORE_SECTION_ID = 'astraSendFormMoreSection'
const MORE_OPEN_CLASS = 'is-open'
const MAX_RETRIES = 12
const RETRY_DELAY = 120
const MORE_COLLAPSE_FOCUS_DELAY = 260
const FOCUS_RETRY_DELAY = 120
const MAX_FOCUS_RETRIES = 2

const requestNextFrame = typeof requestAnimationFrame === 'function'
	? requestAnimationFrame
	: (cb) => setTimeout(cb, 16)
const cancelNextFrame = typeof cancelAnimationFrame === 'function'
	? cancelAnimationFrame
	: (id) => clearTimeout(id)

function createChevronIcon(document) {
	const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
	svg.setAttribute('viewBox', '0 0 24 24')
	svg.setAttribute('aria-hidden', 'true')
	svg.classList.add('astra-send-action__icon', TOGGLE_ICON_CLASS)

	const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
	path.setAttribute('d', 'm9 18 6-6-6-6')
	path.setAttribute('fill', 'none')
	path.setAttribute('stroke', 'currentColor')
	path.setAttribute('stroke-width', '2')
	path.setAttribute('stroke-linecap', 'round')
	path.setAttribute('stroke-linejoin', 'round')
	svg.append(path)

	return svg
}

function createToggleButton(document) {
	const button = document.createElement('button')
	button.type = 'button'
	button.className = `astra-send-action__button ${TOGGLE_BUTTON_CLASS}`
	button.setAttribute('aria-label', 'Collapse toolbar')
	button.append(createChevronIcon(document))
	return button
}

function createToggleWrap(document) {
	const wrap = document.createElement('div')
	wrap.id = TOGGLE_WRAP_ID
	wrap.className = TOGGLE_WRAP_CLASS
	const button = createToggleButton(document)
	wrap.append(button)
	return { wrap, button }
}

function isFollowingNode(reference, node) {
	if (!reference || !node || typeof reference.compareDocumentPosition !== 'function') return false
	const followingBit = typeof Node === 'undefined' ? 4 : Node.DOCUMENT_POSITION_FOLLOWING
	return Boolean(reference.compareDocumentPosition(node) & followingBit)
}

function ensureToggle(document) {
	const leftSendForm = document.getElementById(LEFT_SEND_FORM_ID)
	if (!(leftSendForm instanceof HTMLElement)) return null
	if (!leftSendForm.isConnected) return null

	const parent = leftSendForm.parentElement
	if (!(parent instanceof HTMLElement)) return null

	let wrap = document.getElementById(TOGGLE_WRAP_ID)
	let button = null

	if (!(wrap instanceof HTMLElement)) {
		const created = createToggleWrap(document)
		wrap = created.wrap
		button = created.button
	} else {
		wrap.classList.add(TOGGLE_WRAP_CLASS)
		button = wrap.querySelector('button')
		if (!(button instanceof HTMLButtonElement)) {
			button = createToggleButton(document)
			wrap.replaceChildren(button)
		} else {
			button.type = 'button'
			button.classList.add('astra-send-action__button', TOGGLE_BUTTON_CLASS)
		}
	}

	const textarea = document.getElementById(TEXTAREA_ID)
	const shouldPlaceBeforeTextarea = textarea instanceof HTMLElement
		&& textarea.parentElement === parent
		&& isFollowingNode(leftSendForm, textarea)

	try {
		if (shouldPlaceBeforeTextarea) {
			if (wrap.parentElement !== parent || wrap.nextElementSibling !== textarea) {
				parent.insertBefore(wrap, textarea)
			}
		} else if (wrap.parentElement !== parent || wrap.previousElementSibling !== leftSendForm) {
			const nextSibling = leftSendForm.nextSibling
			if (nextSibling) {
				parent.insertBefore(wrap, nextSibling)
			} else {
				parent.appendChild(wrap)
			}
		}
	} catch {
		return null
	}

	return { wrap, button }
}

function isMorePanelExpanded(document) {
	const button = document.getElementById(MORE_BUTTON_ID)
	const section = document.getElementById(MORE_SECTION_ID)

	const buttonExpanded = button instanceof HTMLElement && (
		button.dataset.astraExpanded === 'true'
		|| button.getAttribute('aria-expanded') === 'true'
		|| button.getAttribute('aria-pressed') === 'true'
	)

	const sectionExpanded = section instanceof HTMLElement && (
		section.classList.contains(MORE_OPEN_CLASS)
		|| section.getAttribute('aria-hidden') === 'false'
	)

	return Boolean(buttonExpanded || sectionExpanded)
}

function setMorePanelExpanded(document, next) {
	const button = document.getElementById(MORE_BUTTON_ID)
	if (!(button instanceof HTMLElement)) return false
	const isExpanded = isMorePanelExpanded(document)
	if (isExpanded === next) return true
	button.click()
	return true
}

export function createMobileSendFormLayout({ document }) {
	if (!document?.body) return null

	let textareaRef = null
	let toggleWrapRef = null
	let toggleButtonRef = null
	let formShellRef = null
	let observer = null
	let rafId = null
	let retryTimer = null
	let retryCount = 0
	let isMounted = false
	let isInputLayout = false
	let shouldRestoreMorePanel = false
	let moreCollapseFocusTimer = null
	let focusRetryTimer = null

	const scrollViewportToBottom = () => {
		if (!isMounted || !isMobileLayoutActive()) return
		const body = document.body
		const docEl = document.documentElement
		const scrollHeight = Math.max(body?.scrollHeight ?? 0, docEl?.scrollHeight ?? 0)
		const viewport = globalThis.visualViewport
		const viewportHeight = viewport?.height ?? globalThis.innerHeight ?? 0
		const targetTop = Math.max(0, scrollHeight - viewportHeight)
		if (typeof globalThis.scrollTo === 'function') {
			try {
				globalThis.scrollTo({ top: targetTop, behavior: 'auto' })
			} catch {
				globalThis.scrollTo(0, targetTop)
			}
		}
	}

	const focusTextarea = ({ ensureBottom = true } = {}) => {
		if (!isMounted || !isMobileLayoutActive()) return
		if (!(textareaRef instanceof HTMLElement)) return
		if (document.activeElement === textareaRef) return

		try {
			textareaRef.focus()
			requestNextFrame(() => {
				if (!isMounted || !isMobileLayoutActive()) return
				if (textareaRef?.scrollIntoView) {
					try {
						textareaRef.scrollIntoView({ block: 'end', inline: 'nearest' })
					} catch {
						textareaRef.scrollIntoView()
					}
				}
				if (ensureBottom) {
					requestNextFrame(() => {
						scrollViewportToBottom()
					})
				}
			})
			if (textareaRef instanceof HTMLTextAreaElement && typeof textareaRef.setSelectionRange === 'function') {
				const caret = textareaRef.value?.length ?? 0
				textareaRef.setSelectionRange(caret, caret)
			}
		} catch {
			// ignore focus errors
		}
	}

	const clearFocusRetry = () => {
		if (focusRetryTimer) {
			clearTimeout(focusRetryTimer)
			focusRetryTimer = null
		}
	}

	const scheduleFocusRetry = (attempt = 1) => {
		if (!isMounted || !isMobileLayoutActive()) return
		if (!(textareaRef instanceof HTMLElement)) return
		if (document.activeElement === textareaRef) return
		clearFocusRetry()
		focusRetryTimer = setTimeout(() => {
			focusRetryTimer = null
			focusTextarea({ ensureBottom: true })
			if (document.activeElement !== textareaRef && attempt < MAX_FOCUS_RETRIES) {
				scheduleFocusRetry(attempt + 1)
			}
		}, FOCUS_RETRY_DELAY)
	}

	const clearMoreCollapseFocus = () => {
		if (moreCollapseFocusTimer) {
			clearTimeout(moreCollapseFocusTimer)
			moreCollapseFocusTimer = null
		}
	}

	const scheduleFocusAfterMoreCollapse = () => {
		clearMoreCollapseFocus()
		moreCollapseFocusTimer = setTimeout(() => {
			moreCollapseFocusTimer = null
			focusTextarea({ ensureBottom: true })
			scheduleFocusRetry()
		}, MORE_COLLAPSE_FOCUS_DELAY)
	}

	const isMobileLayoutActive = () => (
		document.body?.classList?.contains?.(MOBILE_LAYOUT_CLASS)
	)

	const syncLayoutClass = () => {
		if (!document.body) return
		if (!isMobileLayoutActive()) {
			document.body.classList.remove(INPUT_LAYOUT_CLASS)
			return
		}
		document.body.classList.toggle(INPUT_LAYOUT_CLASS, isInputLayout)
	}

	const enterInputLayout = ({ focus = false } = {}) => {
		if (!isMounted || !isMobileLayoutActive()) return
		const wasMoreExpanded = isMorePanelExpanded(document)
		if (wasMoreExpanded) {
			shouldRestoreMorePanel = true
			setMorePanelExpanded(document, false)
		}
		if (!isInputLayout) {
			isInputLayout = true
			syncLayoutClass()
		}
		if (focus) {
			focusTextarea({ ensureBottom: true })
			scheduleFocusRetry()
			if (wasMoreExpanded) {
				scheduleFocusAfterMoreCollapse()
			}
		}
	}

	const exitInputLayout = ({ restore = true, blur = true } = {}) => {
		clearMoreCollapseFocus()
		clearFocusRetry()
		if (!isInputLayout) return
		isInputLayout = false
		syncLayoutClass()
		if (restore && shouldRestoreMorePanel) {
			setMorePanelExpanded(document, true)
		}
		shouldRestoreMorePanel = false
		if (blur && textareaRef instanceof HTMLElement) {
			textareaRef.blur()
		}
	}

	const handleTextareaPointerDown = () => {
		enterInputLayout({ focus: true })
	}

	const handleTextareaPointerUp = () => {
		if (!isMobileLayoutActive()) return
		scheduleFocusRetry()
	}

	const handleTextareaFocus = () => {
		enterInputLayout({ focus: true })
	}

	const handleTextareaBlur = () => {
		exitInputLayout({ blur: false })
	}

	const handleToggleClick = () => {
		exitInputLayout()
	}

	const handleDocumentPointerDown = (event) => {
		if (!isMounted || !isInputLayout || !isMobileLayoutActive()) return
		if (!(event.target instanceof Node)) return
		if (textareaRef?.contains(event.target)) return
		if (toggleWrapRef?.contains(event.target)) return
		exitInputLayout()
	}

	const detachTextareaListeners = () => {
		if (!(textareaRef instanceof HTMLElement)) return
		textareaRef.removeEventListener('pointerdown', handleTextareaPointerDown)
		textareaRef.removeEventListener('pointerup', handleTextareaPointerUp)
		textareaRef.removeEventListener('focus', handleTextareaFocus)
		textareaRef.removeEventListener('blur', handleTextareaBlur)
	}

	const detachToggleListeners = () => {
		if (!(toggleButtonRef instanceof HTMLElement)) return
		toggleButtonRef.removeEventListener('click', handleToggleClick)
	}

	const attachTextareaListeners = (textarea) => {
		textarea.addEventListener('pointerdown', handleTextareaPointerDown)
		textarea.addEventListener('pointerup', handleTextareaPointerUp)
		textarea.addEventListener('focus', handleTextareaFocus)
		textarea.addEventListener('blur', handleTextareaBlur)
	}

	const attachToggleListeners = (button) => {
		button.addEventListener('click', handleToggleClick)
	}

	const setFormShell = (nextShell) => {
		if (nextShell && !(nextShell instanceof HTMLElement)) {
			nextShell = null
		}
		if (formShellRef === nextShell) return
		observer?.disconnect()
		observer = null
		formShellRef = nextShell
		if (formShellRef) {
			observer = new MutationObserver(() => scheduleHydrate())
			observer.observe(formShellRef, { childList: true, subtree: true })
		}
	}

	const clearRetry = () => {
		if (retryTimer) {
			clearTimeout(retryTimer)
			retryTimer = null
		}
		retryCount = 0
	}

	const scheduleRetry = () => {
		if (!isMounted || retryTimer || retryCount >= MAX_RETRIES) return
		retryCount += 1
		retryTimer = setTimeout(() => {
			retryTimer = null
			scheduleHydrate()
		}, RETRY_DELAY)
	}

	const scheduleHydrate = () => {
		if (!isMounted || rafId) return
		rafId = requestNextFrame(() => {
			rafId = null
			void hydrate()
		})
	}

	const hydrate = () => {
		if (!isMounted) return false

		if (!formShellRef || !formShellRef.isConnected) {
			const nextShell = document.getElementById(FORM_SHELL_ID)
			setFormShell(nextShell)
		}

		const textarea = document.getElementById(TEXTAREA_ID)
		const toggle = ensureToggle(document)

		if (!(textarea instanceof HTMLElement) || !toggle?.button || !toggle?.wrap) {
			detachTextareaListeners()
			detachToggleListeners()
			textareaRef = null
			toggleWrapRef = null
			toggleButtonRef = null
			scheduleRetry()
			return false
		}

		if (textareaRef !== textarea) {
			detachTextareaListeners()
			textareaRef = textarea
			attachTextareaListeners(textarea)
		}

		if (toggleButtonRef !== toggle.button) {
			detachToggleListeners()
			toggleButtonRef = toggle.button
			toggleWrapRef = toggle.wrap
			attachToggleListeners(toggle.button)
		} else if (toggleWrapRef !== toggle.wrap) {
			toggleWrapRef = toggle.wrap
		}

		clearRetry()
		syncLayoutClass()
		return true
	}

	const mount = (formShell) => {
		if (isMounted) return
		isMounted = true
		setFormShell(formShell ?? document.getElementById(FORM_SHELL_ID))
		document.addEventListener('pointerdown', handleDocumentPointerDown, true)
		scheduleHydrate()
	}

	const unmount = () => {
		if (!isMounted) return
		isMounted = false
		exitInputLayout({ restore: true, blur: false })
		document.removeEventListener('pointerdown', handleDocumentPointerDown, true)
		detachTextareaListeners()
		detachToggleListeners()
		if (toggleWrapRef?.remove) {
			toggleWrapRef.remove()
		}
		document.body?.classList?.remove?.(INPUT_LAYOUT_CLASS)
		clearMoreCollapseFocus()
		clearRetry()
		if (rafId) {
			cancelNextFrame(rafId)
			rafId = null
		}
		observer?.disconnect()
		observer = null
		formShellRef = null
		textareaRef = null
		toggleWrapRef = null
		toggleButtonRef = null
		isInputLayout = false
		shouldRestoreMorePanel = false
	}

	return {
		mount,
		unmount,
	}
}
