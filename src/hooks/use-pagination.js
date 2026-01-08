import { useMemo } from 'react'

export function usePagination({ currentPage = 1, totalPages = 1, paginationItemsToDisplay = 5 } = {}) {
	const safeTotalPages = Math.max(1, Math.floor(Number(totalPages) || 1))
	const visible = Math.max(1, Math.floor(Number(paginationItemsToDisplay) || 5))
	const safeCurrentPage = clampPage(currentPage, safeTotalPages)

	const { pages, showLeftEllipsis, showRightEllipsis } = useMemo(() => {
		if (safeTotalPages <= visible + 2) {
			return {
				pages: createRange(1, safeTotalPages),
				showLeftEllipsis: false,
				showRightEllipsis: false,
			}
		}

		let start = safeCurrentPage - Math.floor(visible / 2)
		let end = safeCurrentPage + Math.floor(visible / 2)

		if (visible % 2 === 0) {
			end -= 1
		}

		if (start < 1) {
			end += 1 - start
			start = 1
		}

		if (end > safeTotalPages) {
			start -= end - safeTotalPages
			end = safeTotalPages
		}

		if (start <= 2) {
			start = 1
			end = Math.min(visible, safeTotalPages)
		}

		if (end >= safeTotalPages - 1) {
			end = safeTotalPages
			start = Math.max(1, safeTotalPages - visible + 1)
		}

		return {
			pages: createRange(start, end),
			showLeftEllipsis: start > 2,
			showRightEllipsis: end < safeTotalPages - 1,
		}
	}, [safeCurrentPage, safeTotalPages, visible])

	return { pages, showLeftEllipsis, showRightEllipsis }
}

function clampPage(candidate, totalPages) {
	const numeric = Number.parseFloat(typeof candidate === 'string' ? candidate : candidate)
	const page = Number.isFinite(numeric) && numeric > 0 ? Math.floor(numeric) : 1
	const maxPage = Number.isFinite(totalPages) && totalPages > 0 ? Math.floor(totalPages) : 1
	return Math.min(Math.max(page, 1), Math.max(maxPage, 1))
}

function createRange(start, end) {
	const pages = []
	for (let page = start; page <= end; page += 1) {
		pages.push(page)
	}
	return pages
}

export default usePagination

