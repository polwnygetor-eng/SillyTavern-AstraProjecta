import React, { useMemo, useSyncExternalStore } from 'react'
import { ArrowUp, ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import DropdownSelect from '@/components/ui/astra/DropdownSelect.jsx'
import {
	HOME_PAGINATION_PAGE_SIZE_OPTIONS,
	getHomePaginationState,
	resetHomePaginationPage,
	resolveHomePaginationRange,
	setHomePaginationPage,
	setHomePaginationPageSize,
	subscribeHomePaginationStore,
} from '@/packages/features/home/state/homePaginationStore.js'

function useHomePagination() {
	return useSyncExternalStore(
		subscribeHomePaginationStore,
		() => getHomePaginationState(),
		() => getHomePaginationState(),
	)
}

export function HomePaginationControls() {
	const pagination = useHomePagination()
	const { rangeStart, rangeEnd, totalItems, totalPages } = useMemo(
		() => resolveHomePaginationRange(pagination),
		[pagination],
	)
	const currentPage = pagination?.page ?? 1

	const handlePageSizeChange = value => {
		setHomePaginationPageSize(Number.parseInt(value, 10))
	}

	return (
		<div className="astra-home-paginationBar" role="group" aria-label="Character pagination controls">
			<div className="astra-home-pageSizeControl">
				<DropdownSelect
					value={String(pagination.pageSize)}
					onChange={handlePageSizeChange}
					options={HOME_PAGINATION_PAGE_SIZE_OPTIONS.map(option => ({
						value: String(option),
						label: `${option} / page`,
					}))}
					triggerClassName="astra-home-pageSizeSelect"
					menuClassName="astra-home-pageSizeMenu"
					itemClassName="astra-home-pageSizeOption"
					menuWidth="var(--astra-home-page-size-width)"
					renderLabel={selected => selected?.label ?? `${pagination.pageSize} / page`}
				/>
			</div>
			<div className="astra-home-pagination__range" aria-live="polite">
				<span className="astra-home-pagination__rangeHighlight">
					{rangeStart.toLocaleString()}-{rangeEnd.toLocaleString()}
				</span>
				<span className="astra-home-pagination__rangeDelimiter" aria-hidden="true">
					&nbsp;of&nbsp;
				</span>
				<span className="astra-home-pagination__rangeHighlight">{totalItems.toLocaleString()}</span>
			</div>
			<div className="astra-home-paginationFooter__nav" aria-hidden="false">
				<NavButton
					ariaLabel="Go to first page"
					disabled={currentPage === 1}
					onClick={() => {
						resetHomePaginationPage()
					}}
				>
					<ChevronFirst aria-hidden="true" size={16} />
				</NavButton>
				<NavButton
					ariaLabel="Go to previous page"
					disabled={currentPage === 1}
					onClick={() => setHomePaginationPage(currentPage - 1)}
				>
					<ChevronLeft aria-hidden="true" size={16} />
				</NavButton>

				<NavButton
					ariaLabel="Go to next page"
					disabled={currentPage === totalPages || rangeEnd >= totalItems}
					onClick={() => setHomePaginationPage(currentPage + 1)}
				>
					<ChevronRight aria-hidden="true" size={16} />
				</NavButton>
				<NavButton
					ariaLabel="Go to last page"
					disabled={currentPage === totalPages || rangeEnd >= totalItems}
					onClick={() => setHomePaginationPage(totalPages)}
				>
					<ChevronLast aria-hidden="true" size={16} />
				</NavButton>
			</div>
		</div>
	)
}

export function HomePaginationFooter() {
	const pagination = useHomePagination()
	const { totalItems } = useMemo(() => resolveHomePaginationRange(pagination), [pagination])

	if (!totalItems) {
		return null
	}

	const scrollToTop = () => {
		try {
			const root = globalThis.document?.querySelector('.astra-home-view')
			if (root && typeof root.scrollTo === 'function') {
				root.scrollTo({ top: 0, behavior: 'smooth' })
				return
			}
		} catch {
			// fall through
		}
		if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
			window.scrollTo({ top: 0, behavior: 'smooth' })
		}
	}

	return (
		<div className="astra-home-paginationFooter" role="navigation" aria-label="Character pages">
			<Button
				className="astra-home-paginationFooter__scroll group"
				onClick={scrollToTop}
				type="button"
				variant="ghost"
			>
				<ArrowUp
					aria-hidden="true"
					className="-ms-1 group-hover:-translate-y-0.5 transition-transform"
					size={16}
				/>
				<span>Back to top</span>
			</Button>
		</div>
	)
}

const NavButton = ({ ariaLabel, disabled, onClick, children }) => (
	<Button
		type="button"
		variant="ghost"
		size="icon"
		className="astra-home-paginationFooter__navButton"
		aria-label={ariaLabel}
		disabled={disabled}
		onClick={onClick}
	>
		{children}
	</Button>
)
