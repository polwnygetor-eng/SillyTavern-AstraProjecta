import React from 'react'
import { CheckIcon, ChevronDownIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

/**
 * DropdownSelect - reusable single-select dropdown with right-side check icon.
 *
 * Notes:
 * - The menu is rendered in a portal (Radix), so width tokens must be available globally
 *   (e.g., set --astra-home-page-size-width on :root) if you pass a CSS variable to `menuWidth`.
 */
export function DropdownSelect({
	value,
	onChange,
	options = [],
	placeholder = 'Select option',
	triggerClassName,
	menuClassName,
	itemClassName,
	menuWidth,
	align = 'start',
	sideOffset = 6,
	renderLabel,
	disabled = false,
}) {
	const selected = options.find(option => String(option?.value) === String(value))
	const label = typeof renderLabel === 'function'
		? renderLabel(selected ?? null, value)
		: selected?.label ?? placeholder

	const handleSelect = nextValue => {
		if (typeof onChange === 'function') {
			onChange(nextValue)
		}
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild disabled={disabled}>
				<Button
					type="button"
					variant="outline"
					className={cn('astra-dropdownSelect__trigger', triggerClassName)}
					style={menuWidth ? { minWidth: menuWidth } : undefined}
				>
					<span className="astra-dropdownSelect__label">{label}</span>
					<ChevronDownIcon aria-hidden="true" className="-me-1 opacity-60" size={16} />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent
				align={align}
				sideOffset={sideOffset}
				className={cn('astra-dropdownSelect__menu', menuClassName)}
				style={menuWidth ? { minWidth: menuWidth, width: menuWidth } : undefined}
			>
				{options.map(option => {
					const optionValue = option?.value ?? ''
					const isActive = String(optionValue) === String(value)
					return (
						<DropdownMenuItem
							key={optionValue}
							className={cn('astra-dropdownSelect__item', itemClassName)}
							onSelect={event => {
								event.preventDefault()
								handleSelect(optionValue)
							}}
						>
							<span className="astra-dropdownSelect__itemLabel">{option?.label ?? optionValue}</span>
							{isActive ? <CheckIcon className="astra-dropdownSelect__check" size={16} aria-hidden="true" /> : null}
						</DropdownMenuItem>
					)
				})}
			</DropdownMenuContent>
		</DropdownMenu>
	)
}

export default DropdownSelect
