const listeners = new Set()

export const HOME_PAGINATION_PAGE_SIZE_OPTIONS = Object.freeze([20, 30, 60, 90, 120])
const DEFAULT_PAGE_SIZE = 30
const STORAGE_KEY = 'astra.home.pagination'

let state = {
	page: 1,
	pageSize: DEFAULT_PAGE_SIZE,
	totalItems: 0,
	totalPages: 1,
}

hydrateStoredPageSize()

const emit = () => {
	for (const listener of listeners) {
		try {
			listener(state)
		} catch (error) {
			console?.warn?.('[AstraProjecta] Home pagination listener failed.', error)
		}
	}
}

const setState = nextState => {
	if (!nextState || typeof nextState !== 'object') return
	const merged = { ...state, ...nextState }
	if (
		merged.page === state.page &&
		merged.pageSize === state.pageSize &&
		merged.totalItems === state.totalItems &&
		merged.totalPages === state.totalPages
	) {
		return
	}
	state = merged
	emit()
}

export function subscribeHomePaginationStore(listener) {
	if (typeof listener !== 'function') {
		return () => {}
	}
	listeners.add(listener)
	return () => {
		listeners.delete(listener)
	}
}

export function getHomePaginationState() {
	return state
}

export function setHomePaginationTotals(totalItems) {
	const resolvedTotal = resolveTotalItems(totalItems)
	const totalPages = resolveTotalPages(resolvedTotal, state.pageSize)
	const clampedPage = clampPage(state.page, totalPages)
	setState({
		totalItems: resolvedTotal,
		totalPages,
		page: clampedPage,
	})
}

export function setHomePaginationPage(nextPage) {
	const clampedPage = clampPage(nextPage, state.totalPages)
	setState({
		page: clampedPage,
	})
}

export function resetHomePaginationPage() {
	setHomePaginationPage(1)
}

export function setHomePaginationPageSize(nextSize) {
	const resolvedSize = resolvePageSize(nextSize)
	const totalPages = resolveTotalPages(state.totalItems, resolvedSize)
	setState({
		page: 1,
		pageSize: resolvedSize,
		totalPages,
	})
	persistPageSize(resolvedSize)
}

export function resolveHomePaginationRange(paginationState = state) {
	const { page, pageSize, totalItems } = paginationState ?? state
	const safeTotal = resolveTotalItems(totalItems)
	if (safeTotal === 0) {
		return {
			rangeStart: 0,
			rangeEnd: 0,
			totalItems: 0,
			totalPages: resolveTotalPages(0, pageSize),
		}
	}
	const start = (clampPage(page, resolveTotalPages(safeTotal, pageSize)) - 1) * pageSize + 1
	const end = Math.min(safeTotal, start + pageSize - 1)
	return {
		rangeStart: start,
		rangeEnd: end,
		totalItems: safeTotal,
		totalPages: resolveTotalPages(safeTotal, pageSize),
	}
}

function resolvePageSize(candidate) {
	const numeric = Number.parseFloat(typeof candidate === 'string' ? candidate : candidate)
	if (Number.isFinite(numeric) && HOME_PAGINATION_PAGE_SIZE_OPTIONS.includes(Number(numeric))) {
		return Number(numeric)
	}
	return DEFAULT_PAGE_SIZE
}

function resolveTotalItems(candidate) {
	const numeric = Number.parseFloat(typeof candidate === 'string' ? candidate : candidate)
	if (!Number.isFinite(numeric) || numeric <= 0) {
		return 0
	}
	return Math.max(0, Math.round(numeric))
}

function resolveTotalPages(totalItems, pageSize) {
	const safeSize = Number.isFinite(pageSize) && pageSize > 0 ? pageSize : DEFAULT_PAGE_SIZE
	if (!Number.isFinite(totalItems) || totalItems <= 0) {
		return 1
	}
	return Math.max(1, Math.ceil(totalItems / safeSize))
}

function clampPage(candidate, totalPages) {
	const numeric = Number.parseFloat(typeof candidate === 'string' ? candidate : candidate)
	const page = Number.isFinite(numeric) && numeric > 0 ? Math.floor(numeric) : 1
	const maxPage = Number.isFinite(totalPages) && totalPages > 0 ? Math.floor(totalPages) : 1
	return Math.min(Math.max(page, 1), Math.max(maxPage, 1))
}

function hydrateStoredPageSize() {
	const storage = getLocalStorageHandle()
	if (!storage) return
	try {
		const raw = storage.getItem(STORAGE_KEY)
		if (!raw) return
		const parsed = JSON.parse(raw)
		if (!parsed || typeof parsed !== 'object') return
		if (parsed.pageSize && HOME_PAGINATION_PAGE_SIZE_OPTIONS.includes(Number(parsed.pageSize))) {
			const pageSize = Number(parsed.pageSize)
			state = {
				...state,
				pageSize,
				totalPages: resolveTotalPages(state.totalItems, pageSize),
			}
		}
	} catch {
		// Ignore malformed data
	}
}

function persistPageSize(pageSize) {
	const storage = getLocalStorageHandle()
	if (!storage) return
	try {
		storage.setItem(STORAGE_KEY, JSON.stringify({ pageSize }))
	} catch {
		// Ignore quota/privacy errors
	}
}

function getLocalStorageHandle() {
	try {
		if (typeof window !== 'undefined' && window?.localStorage) {
			return window.localStorage
		}
	} catch {
		// Ignore
	}
	try {
		if (typeof globalThis !== 'undefined' && globalThis?.localStorage) {
			return globalThis.localStorage
		}
	} catch {
		// Ignore
	}
	return null
}
