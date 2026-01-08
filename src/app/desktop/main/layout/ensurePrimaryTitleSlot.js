/** Ensures a dedicated title slot that visually replaces the character section. */
export function ensurePrimaryTitleSlot() {
	let slot = document.getElementById('primaryBarLeft')?.querySelector('#primaryTitleSlot')
	if (!slot) {
		const primaryBarLeft = document.getElementById('primaryBarLeft')
		slot = document.createElement('div')
		slot.id = 'primaryTitleSlot'
		if (primaryBarLeft) {
			primaryBarLeft.appendChild(slot)
		}
	}
	slot.classList.add('primary-title-slot', 'astra-primary-title-slot')
	return slot
}
