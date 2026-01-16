import React from 'react'
import { createRoot } from 'react-dom/client'
import { SendFormMoreTabs } from './sendFormMoreTabs.jsx'

export function renderSendFormMoreTabsView({
	container,
	onValueChange,
	onQuickRepliesHost,
	onGeneralHost,
}, currentView = null) {
	if (!(container instanceof HTMLElement)) return currentView

	let view = currentView
	const needsNewRoot = !view || view.host !== container

	if (needsNewRoot && view?.root) {
		view.root.unmount()
		view = null
	}

	if (!view) {
		view = {
			host: container,
			root: createRoot(container),
		}
	}

	view.root.render(
		<SendFormMoreTabs
			onValueChange={onValueChange}
			onQuickRepliesHost={onQuickRepliesHost}
			onGeneralHost={onGeneralHost}
		/>,
	)

	return view
}

export function destroySendFormMoreTabsView(view) {
	if (view?.root) {
		view.root.unmount()
	}
	return null
}
