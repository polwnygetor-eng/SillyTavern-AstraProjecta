import React from 'react'
import {
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
} from '@/components/ui/tabs'
import {
	SEND_FORM_MORE_GENERAL_HOST_CLASS,
	SEND_FORM_MORE_GENERAL_HOST_ID,
} from './constants.js'
import { useMobileLayoutMatch, useTabsSwipe } from './hooks.js'

const requestNextFrame = typeof requestAnimationFrame === 'function'
	? requestAnimationFrame
	: (cb) => setTimeout(cb, 16)

const TAB_GENERAL = 'general'
const TAB_QUICK_REPLIES = 'quick-replies'
const TAB_ITEMS = [
	{ id: TAB_GENERAL, label: 'General' },
	{ id: TAB_QUICK_REPLIES, label: 'Quick Replies' },
]

export function SendFormMoreTabs({ onValueChange, onQuickRepliesHost, onGeneralHost }) {
	const [value, setValue] = React.useState(TAB_GENERAL)
	const isMobileLayout = useMobileLayoutMatch()
	const isSwipeEnabled = isMobileLayout

	const scheduleOnChange = React.useCallback((nextValue) => {
		if (typeof onValueChange !== 'function') return
		requestNextFrame(() => {
			requestNextFrame(() => {
				onValueChange(nextValue)
			})
		})
	}, [onValueChange])

	const changeByOffset = React.useCallback((offset) => {
		const currentIdx = TAB_ITEMS.findIndex(tab => tab.id === value)
		if (currentIdx < 0) return
		const nextIdx = currentIdx + offset
		if (nextIdx < 0 || nextIdx >= TAB_ITEMS.length) return
		const nextValue = TAB_ITEMS[nextIdx].id
		setValue(nextValue)
		scheduleOnChange(nextValue)
	}, [scheduleOnChange, value])

	const swipeSurfaceRef = useTabsSwipe({
		enabled: isSwipeEnabled,
		onSwipe: (direction) => {
			if (direction === 'next') {
				changeByOffset(1)
			} else {
				changeByOffset(-1)
			}
		},
	})

	const handleValueChange = React.useCallback((nextValue) => {
		setValue(nextValue)
		scheduleOnChange(nextValue)
	}, [scheduleOnChange])

	const quickRepliesRef = React.useCallback((node) => {
		if (typeof onQuickRepliesHost === 'function') {
			onQuickRepliesHost(node)
		}
	}, [onQuickRepliesHost])

	const generalHostRef = React.useCallback((node) => {
		if (typeof onGeneralHost === 'function') {
			onGeneralHost(node)
		}
	}, [onGeneralHost])

	const tabsValue = isMobileLayout ? value : TAB_QUICK_REPLIES

	return (
		<Tabs
			ref={swipeSurfaceRef}
			className="astra-send-form-more__tabs"
			value={tabsValue}
			onValueChange={handleValueChange}
			data-mobile-swipe={isSwipeEnabled ? 'true' : 'false'}
			data-layout={isMobileLayout ? 'mobile' : 'desktop'}
		>
			{isMobileLayout && (
				<TabsList className="astra-send-form-more__tabs-list">
					{TAB_ITEMS.map(tab => (
						<TabsTrigger
							key={tab.id}
							value={tab.id}
							className="astra-send-form-more__tab-trigger"
						>
							{tab.label}
						</TabsTrigger>
					))}
				</TabsList>
			)}
			{isMobileLayout && (
				<TabsContent
					value={TAB_GENERAL}
					forceMount
					className="astra-send-form-more__panel"
				>
					<div className="astra-send-form-more__panel-body">
						<div
							ref={generalHostRef}
							id={SEND_FORM_MORE_GENERAL_HOST_ID}
							className={SEND_FORM_MORE_GENERAL_HOST_CLASS}
						/>
					</div>
				</TabsContent>
			)}
			<TabsContent
				value={TAB_QUICK_REPLIES}
				forceMount
				className="astra-send-form-more__panel"
				data-desktop-visible={isMobileLayout ? 'false' : 'true'}
			>
				<div className="astra-send-form-more__panel-body">
					<div
						ref={quickRepliesRef}
						className="astra-send-form-more__qr-host"
					/>
				</div>
			</TabsContent>
		</Tabs>
	)
}
