import { getAvatarSources } from '@/packages/core/adapters/avatarSources.js'
import {
	resolveContext,
	resolveCurrentCharacterId,
} from '@/packages/core/characters/characterData.js'

export function createEntityContext({ getContext, getGroups, getSelectedGroup }) {
	const resolveCtx = () => resolveContext(getContext)

	function resolveCurrentEntity() {
		const context = resolveCtx()
		const characters = Array.isArray(context?.characters) ? context.characters : globalThis?.characters
		const groups = Array.isArray(context?.groups) ? context.groups : globalThis?.groups
		const activeGroup = context?.groupId ?? context?.group_id ?? globalThis?.group_id
		if (Array.isArray(groups) && activeGroup !== undefined && activeGroup !== null) {
			const group = groups.find(g => String(g?.id) === String(activeGroup)) || null
			if (group) return { entity: group, isGroup: true }
		}
		const characterId = resolveCurrentCharacterId(context)
		const entity =
			Number.isFinite(characterId) && Array.isArray(characters) ? characters[characterId] ?? null : null
		return { entity, isGroup: false }
	}

	function getEntityName(entity) {
		if (!entity) return ''
		const name = entity?.name ?? entity?.title ?? ''
		return typeof name === 'string' ? name : ''
	}

	function getEntityNameLower(entity) {
		const name = getEntityName(entity)
		return name ? name.toLowerCase() : ''
	}

	function getGroupMemberCount(group) {
		const resolvedGroup =
			group ||
			(() => {
				const selected = typeof getSelectedGroup === 'function' ? getSelectedGroup() : null
				if (selected) return selected
				const groups = typeof getGroups === 'function' ? getGroups() : []
				return Array.isArray(groups) ? groups.find(g => g) || null : null
			})()
		if (!resolvedGroup || !Array.isArray(resolvedGroup?.members)) return 0
		const uniqueMembers = resolvedGroup.members
			.filter(member => member !== undefined && member !== null)
			.filter((member, index, list) => list.indexOf(member) === index)
		return uniqueMembers.length
	}

	async function getEntityAvatarSources(entity, isGroup = false) {
		if (!entity) return {}

		const avatar = isGroup ? entity?.avatar : entity?.avatar ?? entity?.avatar_url
		const sources = avatar ? getAvatarSources(avatar, { typeHint: 'avatar' }) : {}

		const primary = sources?.full || sources?.thumb || ''
		const secondary = isGroup ? sources?.thumb : sources?.full

		return {
			primary,
			secondary,
			all: [primary, secondary].filter(Boolean),
		}
	}

	return {
		resolveCurrentEntity,
		getEntityName,
		getEntityNameLower,
		getGroupMemberCount,
		getEntityAvatarSources,
	}
}
