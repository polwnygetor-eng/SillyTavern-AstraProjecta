export const MORE_BUTTON_ID = 'astraSendFormMore'
export const EXTENSIONS_BUTTON_ID = 'extensionsMenuButton'
export const LEFT_SEND_FORM_ID = 'leftSendForm'
export const MORE_SECTION_ID = 'astraSendFormMoreSection'
export const MORE_SECTION_CLASS = 'astra-send-form-more'
export const MORE_SECTION_INNER_CLASS = `${MORE_SECTION_CLASS}__inner`

export function ensureMoreButton(document) {
	const leftSendForm = document.getElementById(LEFT_SEND_FORM_ID)
	if (!(leftSendForm instanceof HTMLElement)) return null

	let button = document.getElementById(MORE_BUTTON_ID)
	if (!(button instanceof HTMLElement)) {
		button = document.createElement('button')
		button.id = MORE_BUTTON_ID
		button.type = 'button'
		button.title = 'More'
		button.dataset.astraExpanded = 'false'
		button.setAttribute('aria-expanded', 'false')
		button.setAttribute('aria-controls', MORE_SECTION_ID)
		button.setAttribute('data-astra-send-action', MORE_BUTTON_ID)
	}

	const extensionsButton = document.getElementById(EXTENSIONS_BUTTON_ID)
	if (extensionsButton?.parentElement === leftSendForm) {
		if (button.previousElementSibling !== extensionsButton) {
			leftSendForm.insertBefore(button, extensionsButton.nextSibling)
		}
	} else if (button.parentElement !== leftSendForm) {
		leftSendForm.append(button)
	}

	return button
}

export function ensureMoreSection(document) {
	const sendForm = document.getElementById('send_form')
	if (!(sendForm instanceof HTMLElement)) return null
	const nonQrItems = sendForm.querySelector('#nonQRFormItems')

	let section = document.getElementById(MORE_SECTION_ID)
	let inner = null

	if (!(section instanceof HTMLElement)) {
		section = document.createElement('div')
		section.id = MORE_SECTION_ID
		section.className = MORE_SECTION_CLASS
		section.setAttribute('aria-hidden', 'true')
		section.style.maxHeight = '0px'

		inner = document.createElement('div')
		inner.className = MORE_SECTION_INNER_CLASS
		section.append(inner)
	} else {
		inner = section.querySelector(`.${MORE_SECTION_INNER_CLASS}`)
		if (!(inner instanceof HTMLElement)) {
			inner = document.createElement('div')
			inner.className = MORE_SECTION_INNER_CLASS
			section.append(inner)
		}
	}

	const anchor = nonQrItems instanceof HTMLElement
		? nonQrItems
		: Array.from(sendForm.children).find(child => child !== section) || null

	if (section.parentElement !== sendForm || section.nextElementSibling !== anchor) {
		sendForm.insertBefore(section, anchor)
	}

	return { section, inner }
}

export function measureMoreSectionHeight(section) {
	if (!(section instanceof HTMLElement)) return 0
	const inner = section.querySelector(`.${MORE_SECTION_INNER_CLASS}`)
	if (inner instanceof HTMLElement) {
		return inner.scrollHeight
	}
	return section.scrollHeight
}
