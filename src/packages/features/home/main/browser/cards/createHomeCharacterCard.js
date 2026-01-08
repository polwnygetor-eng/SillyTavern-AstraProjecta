import { createHomeCharacterCardClassicPortrait } from './createHomeCharacterCardClassicPortrait.js'

export function createHomeCharacterCard(doc, character, deps, existingActionHandle = null) {
	return createHomeCharacterCardClassicPortrait(doc, character, deps, existingActionHandle)
}
