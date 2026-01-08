import React from 'react'
import { createRoot } from 'react-dom/client'
import { getCompositeAvatar, DEFAULT_AVATAR } from '@/packages/ui-kit/dom/components/getCompositeAvatar.js'
import { resolveFullAvatarUrl } from '@/packages/core/adapters/avatarSources.js'
import {
	resolveContext,
	CHARACTER_REFRESH_EVENT_KEYS,
} from '@/packages/core/characters/characterData.js'
import { createSecondaryTabs } from '@/packages/ui-kit/dom/components/secondaryTabs.js'
import { setHomeRouteToEntity } from '@/packages/features/home/state/homeRouteStore.js'
import { user_avatar as currentPersonaAvatar } from '../../../../../../../../personas.js'

const TAB_RECENT = 'recent'
const TAB_CONNECTIONS = 'connections'
const MAX_RECENTS = 20
const SIGNATURE_POLL_INTERVAL = 1500

function normalizeName(rawName, index = 0) {
	if (typeof rawName === 'string' && rawName.trim()) return rawName.trim()
	return `Character ${index + 1}`
}

function normalizeGroupName(rawName, index = 0) {
	if (typeof rawName === 'string' && rawName.trim()) return rawName.trim()
	return `Group ${index + 1}`
}

function normalizeLastChat(value) {
	const numeric = Number(value)
	return Number.isFinite(numeric) ? numeric : 0
}

function resolveCharacterEntityKey(entity) {
	const numericId = Number(entity?.id)
	if (Number.isFinite(numericId)) return String(numericId)
	if (entity?.id !== undefined && entity?.id !== null) {
		return String(entity.id)
	}
	if (typeof entity?.avatar === 'string' && entity.avatar) {
		return `avatar:${entity.avatar}`
	}
	if (typeof entity?.avatar_url === 'string' && entity.avatar_url) {
		return `avatar-url:${entity.avatar_url}`
	}
	if (typeof entity?.name === 'string' && entity.name.trim()) {
		return `name:${entity.name.trim()}`
	}
	return ''
}

function resolveGroupEntityKey(group) {
	if (group?.id === undefined || group?.id === null) return ''
	const id = String(group.id)
	if (id) return id
	if (typeof group?.name === 'string' && group.name.trim()) {
		return `group-name:${group.name.trim()}`
	}
	return ''
}

function resolveEventSource(deps = {}) {
	const context = resolveContext(deps.getContext)
	return (
		deps.eventSource ??
		deps.event_source ??
		context?.eventSource ??
		(globalThis?.eventSource ?? globalThis?.SillyTavern?.eventSource ?? null)
	)
}

function resolveEventTypes(deps = {}) {
	const context = resolveContext(deps.getContext)
	return (
		deps.eventTypes ??
		deps.event_types ??
		context?.event_types ??
		(globalThis?.event_types ?? globalThis?.SillyTavern?.event_types ?? null)
	)
}

async function buildRecentCharacters(deps = {}) {
	const context = resolveContext(deps.getContext)
	const source =
		Array.isArray(context?.characters) && context.characters.length
			? context.characters
			: Array.isArray(globalThis?.characters)
				? globalThis.characters
				: []

	if (!source.length) return []

	const sorted = source
		.map((raw, index) => ({
			id: index,
			name: normalizeName(raw?.name, index),
			raw,
			lastChat: normalizeLastChat(raw?.date_last_chat),
		}))
		.sort((a, b) => b.lastChat - a.lastChat)
		.slice(0, MAX_RECENTS)

	const avatars = await Promise.all(
		sorted.map(async entry => {
			try {
				const url = await getCompositeAvatar({
					avatar: entry.raw?.avatar,
					avatar_url: entry.raw?.avatar_url,
					members: entry.raw?.members,
				})
				return url || DEFAULT_AVATAR
			} catch {
				return DEFAULT_AVATAR
			}
		}),
	)

	return sorted.map((entry, index) => ({
		id: entry.id,
		name: entry.name,
		lastChat: entry.lastChat,
		avatar: avatars[index] || DEFAULT_AVATAR,
		entity: entry.raw,
		type: 'character',
	}))
}

function resolvePersonaContext(deps = {}) {
	const context = resolveContext(deps.getContext)
	const powerUser =
		deps.powerUserSettings ??
		context?.powerUserSettings ??
		(globalThis?.power_user ?? null)
	const personaIdCandidate =
		typeof deps.userAvatar === 'string' && deps.userAvatar
			? deps.userAvatar
			: typeof context?.chatMetadata?.persona === 'string' && context.chatMetadata.persona
				? context.chatMetadata.persona
				: typeof currentPersonaAvatar === 'string' && currentPersonaAvatar
					? currentPersonaAvatar
					: typeof globalThis?.user_avatar === 'string'
						? globalThis.user_avatar
						: ''
	const personaId = personaIdCandidate || ''
	const characters =
		Array.isArray(context?.characters) && context.characters.length
			? context.characters
			: Array.isArray(globalThis?.characters)
				? globalThis.characters
				: []
	const groups =
		Array.isArray(context?.groups) && context.groups.length
			? context.groups
			: Array.isArray(globalThis?.groups)
				? globalThis.groups
				: []

	return { powerUser, personaId, characters, groups }
}

function computePersonaSignature(deps = {}) {
	const { powerUser, personaId } = resolvePersonaContext(deps)
	const connections = powerUser?.persona_descriptions?.[personaId]?.connections ?? []
	if (!personaId) return ''
	if (!Array.isArray(connections) || !connections.length) {
		return `${personaId}::empty`
	}
	const parts = connections
		.map(connection => {
			const type = connection?.type ?? 'unknown'
			const id = connection?.id ?? ''
			return `${type}:${id}`
		})
		.join('|')
	return `${personaId}::${parts}`
}

async function buildPersonaConnections(deps = {}) {
	const { powerUser, personaId, characters, groups } = resolvePersonaContext(deps)
	if (!powerUser || !personaId) return []

	const connections = powerUser?.persona_descriptions?.[personaId]?.connections ?? []
	if (!Array.isArray(connections) || !connections.length) return []

	const entities = connections
		.map((connection, index) => {
			if (!connection || typeof connection !== 'object') return null
			if (connection.type === 'character') {
				const character = characters.find(c => c?.avatar === connection.id)
				if (!character) return null
				return {
					id: `character:${connection.id ?? index}`,
					name: normalizeName(character?.name, index),
					entity: character,
					type: 'character',
				}
			}
			if (connection.type === 'group') {
				const group = groups.find(g => String(g?.id) === String(connection.id))
				if (!group) return null
				return {
					id: `group:${connection.id ?? index}`,
					name: normalizeGroupName(group?.name, index),
					entity: group,
					type: 'group',
				}
			}
			return null
		})
		.filter(Boolean)

	const avatars = await Promise.all(
		entities.map(async entry => {
			try {
				const url = await getCompositeAvatar(entry.entity, { fallback: DEFAULT_AVATAR })
				return url || DEFAULT_AVATAR
			} catch {
				const rawAvatar = entry.entity?.avatar_url || entry.entity?.avatar || ''
				return resolveFullAvatarUrl(rawAvatar, { typeHint: 'avatar' }) || DEFAULT_AVATAR
			}
		}),
	)

	return entities.map((entry, index) => ({
		...entry,
		avatar: avatars[index] || DEFAULT_AVATAR,
	}))
}

function renderEntityList(entities = [], { onClick }) {
	if (!entities.length) {
		return (
			<p className="sidebar-home-panel__empty">
				No entities are linked to this persona yet.
			</p>
		)
	}

	return (
		<ul className="sidebar-home-panel__list">
			{entities.map(entity => {
				const key = entity.type === 'group' ? resolveGroupEntityKey(entity.entity) : resolveCharacterEntityKey(entity.entity)
				return (
							<li key={key || entity.id}>
								<button
									type="button"
									className="sidebar-home-panel__entityButton"
									onClick={event => onClick?.(entity, event)}
								>
									<span
										className="sidebar-home-panel__entityAvatar"
										style={{ backgroundImage: `url("${entity.avatar ?? DEFAULT_AVATAR}")` }}
									/>
							<span className="sidebar-home-panel__entityName">
								{entity.name || 'Unknown'}
							</span>
						</button>
					</li>
				)
			})}
		</ul>
	)
}

function renderPersonaConnectionList(entities = [], { onClick }) {
	if (!entities.length) {
		return (
			<p className="sidebar-home-panel__empty">
				This persona has no connections yet.
			</p>
		)
	}

	return (
		<ul className="sidebar-home-panel__list">
			{entities.map(entity => {
				const key = entity.type === 'group' ? resolveGroupEntityKey(entity.entity) : resolveCharacterEntityKey(entity.entity)
				return (
							<li key={key || entity.id}>
								<button
									type="button"
									className="sidebar-home-panel__entityButton"
									onClick={event => onClick?.(entity, event)}
								>
									<span
										className="sidebar-home-panel__entityAvatar"
										style={{ backgroundImage: `url("${entity.avatar ?? DEFAULT_AVATAR}")` }}
									/>
							<span className="sidebar-home-panel__entityName">
								{entity.name || 'Unknown'}
							</span>
						</button>
					</li>
				)
			})}
		</ul>
	)
}

function useCharacterRefresh(deps = {}, handler) {
	const eventSource = resolveEventSource(deps)
	const eventTypes = resolveEventTypes(deps)

	React.useEffect(() => {
		if (!eventSource || !eventTypes || typeof handler !== 'function') return

		CHARACTER_REFRESH_EVENT_KEYS.forEach(key => {
			const ev = eventTypes[key]
			if (ev) {
				eventSource.on(ev, handler)
			}
		})

		return () => {
			CHARACTER_REFRESH_EVENT_KEYS.forEach(key => {
				const ev = eventTypes[key]
				if (ev) {
					eventSource.removeListener?.(ev, handler)
					eventSource.off?.(ev, handler)
				}
			})
		}
	}, [eventSource, eventTypes, handler])
}

function useHomeRouteSync(deps = {}) {
	return React.useCallback(
			(entity, sourceEvent) => {
				if (!entity) return
				const entityType = entity.type === 'group' ? 'group' : 'character'
				const resolvedKey =
					entityType === 'group'
						? resolveGroupEntityKey(entity.entity)
						: resolveCharacterEntityKey(entity.entity)
				const displayName = entity.entity?.name ?? entity.name ?? ''
				const avatarUrlRaw = entity.avatar ?? entity.entity?.avatar ?? entity.entity?.avatar_url ?? ''
				const avatarUrl = resolveFullAvatarUrl(avatarUrlRaw, {
					typeHint: entityType === 'group' ? 'group' : 'avatar',
				})
				const entityKey =
					resolvedKey ||
					(avatarUrl ? `avatar-url:${avatarUrl}` : '') ||
					(displayName ? `name:${displayName}` : '')

			setHomeRouteToEntity({
				entityType,
				entityKey,
				displayName,
				avatarUrl,
				source: 'quick-list',
			})

			if (deps?.mainAreaNavigation?.activate) {
				void deps.mainAreaNavigation
					.activate('home')
					.catch(error => {
						console?.warn?.('[AstraProjecta] Failed to switch to home view from quick list.', error)
					})
			}

			const dispatchTarget =
				sourceEvent?.currentTarget?.ownerDocument?.getElementById?.('leftSidebar') ??
				sourceEvent?.currentTarget ??
				globalThis?.document ??
				null
			if (dispatchTarget?.dispatchEvent) {
				const detail = {
					tabId: 'home',
					entityType,
					entityKey,
					displayName,
					avatarUrl,
					source: 'quick-list',
				}
				const navEvent = new CustomEvent('astra:home-route:entity-open', {
					bubbles: true,
					detail,
				})
				dispatchTarget.dispatchEvent(navEvent)
			}

			if (typeof deps.onEntityOpen === 'function') {
				deps.onEntityOpen({
					entityType,
					entityKey,
					displayName,
					avatarUrl,
					source: 'quick-list',
				})
			}
		},
		[deps],
	)
}

export function HomeSidebarQuickCharacters({ deps = {} }) {
	const [tab, setTab] = React.useState(TAB_RECENT)
	const [recentEntities, setRecentEntities] = React.useState([])
	const [connections, setConnections] = React.useState([])
	const [personaSignature, setPersonaSignature] = React.useState('')

	const tabsHostRef = React.useRef(null)
	const tabsApiRef = React.useRef(null)
	const panelElementsRef = React.useRef({ recent: null, connections: null })
	const panelRootsRef = React.useRef({ recent: null, connections: null })

	const setRoute = useHomeRouteSync(deps)

	const refreshRecent = React.useCallback(async () => {
		try {
			const recents = await buildRecentCharacters(deps)
			setRecentEntities(recents)
		} catch (error) {
			console?.error?.('[AstraProjecta] Failed to refresh recent characters.', error)
		}
	}, [deps])

	const refreshConnections = React.useCallback(async () => {
		try {
			const signature = computePersonaSignature(deps)
			setPersonaSignature(signature)
			const entities = await buildPersonaConnections(deps)
			setConnections(entities)
		} catch (error) {
			console?.error?.('[AstraProjecta] Failed to refresh persona connections.', error)
		}
	}, [deps])

	useCharacterRefresh(deps, refreshRecent)
	useCharacterRefresh(deps, refreshConnections)

	React.useEffect(() => {
		let active = true
		refreshRecent()
		refreshConnections()

		const interval = setInterval(() => {
			if (!active) return
			const signature = computePersonaSignature(deps)
			if (signature !== personaSignature) {
				refreshConnections()
			}
		}, SIGNATURE_POLL_INTERVAL)

		return () => {
			active = false
			clearInterval(interval)
		}
	}, [deps, refreshRecent, refreshConnections, personaSignature])

	React.useEffect(() => {
		const host = tabsHostRef.current
		if (!host || tabsApiRef.current) return undefined

		const recentPanel = document.createElement('div')
		recentPanel.className = 'sidebar-home-panel__tabPanel'
		const connectionsPanel = document.createElement('div')
		connectionsPanel.className = 'sidebar-home-panel__tabPanel'

		panelElementsRef.current = {
			recent: recentPanel,
			connections: connectionsPanel,
		}

		const tabs = createSecondaryTabs(
			[
				{ id: TAB_RECENT, title: 'Recent', content: recentPanel },
				{ id: TAB_CONNECTIONS, title: 'Connections', content: connectionsPanel },
			],
			{
				idPrefix: 'home-quick',
				onTabChange: setTab,
			},
		)

		tabsApiRef.current = tabs
		host.append(tabs.root)

		panelRootsRef.current = {
			recent: createRoot(recentPanel),
			connections: createRoot(connectionsPanel),
		}

		return () => {
			tabsApiRef.current = null
			panelElementsRef.current = { recent: null, connections: null }

			if (panelRootsRef.current.recent) {
				try {
					panelRootsRef.current.recent.unmount()
				} catch {
					// no-op
				}
			}
			if (panelRootsRef.current.connections) {
				try {
					panelRootsRef.current.connections.unmount()
				} catch {
					// no-op
				}
			}
			panelRootsRef.current = { recent: null, connections: null }

			if (host) {
				host.replaceChildren()
			}
		}
	}, [])

	React.useEffect(() => {
		if (!tabsApiRef.current?.setActive) return
		tabsApiRef.current.setActive(tab)
	}, [tab])

	React.useEffect(() => {
		const recentRoot = panelRootsRef.current.recent
		const connectionsRoot = panelRootsRef.current.connections

		if (!recentRoot || !connectionsRoot) return

		recentRoot.render(
			<div className="sidebar-home-panel__tabPanel">
				{renderEntityList(recentEntities, { onClick: setRoute })}
			</div>,
		)

		connectionsRoot.render(
			<div className="sidebar-home-panel__tabPanel">
				{renderPersonaConnectionList(connections, { onClick: setRoute })}
			</div>,
		)
	}, [recentEntities, connections, setRoute])

	return <div ref={tabsHostRef} className="sidebar-home-panel__root" />
}
