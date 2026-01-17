import * as React from "react"
import { Drawer as DrawerPrimitive } from "vaul";

import { cn } from "@/lib/utils";

const POPUP_SELECTOR = 'dialog.popup[open], dialog.popup[opening]'
const POPUP_CLOSE_GUARD_CLASS = 'astra-mobile-popup-closing'
const LEGACY_POPUP_IDS = ['shadow_popup', 'bulk_tag_shadow_popup']
const DrawerPopupContext = React.createContext({ stPopupActive: false })

const isStPopupOpen = () => {
  if (typeof document === 'undefined') return false
  return Boolean(document.querySelector(POPUP_SELECTOR))
}

const isLegacyPopupOpen = () => {
  if (typeof document === 'undefined') return false
  return LEGACY_POPUP_IDS.some(id => {
    const popup = document.getElementById(id)
    if (!popup) return false
    return popup.style?.display === 'block'
  })
}

const isStPopupClosing = () => {
  if (typeof document === 'undefined') return false
  return Boolean(document.body?.classList.contains(POPUP_CLOSE_GUARD_CLASS))
}

const isAnyPopupActive = () => isStPopupOpen() || isLegacyPopupOpen() || isStPopupClosing()

const shouldBlockDrawerClose = () => {
  if (typeof document === 'undefined') return false
  return isAnyPopupActive()
}

const useStPopupActive = () => {
  const [isActive, setIsActive] = React.useState(false)

  React.useEffect(() => {
    if (typeof document === 'undefined') return undefined

    const update = () => {
      const nextValue = isAnyPopupActive()
      setIsActive(prevValue => (prevValue === nextValue ? prevValue : nextValue))
    }

    let rafId = null
    const queueUpdate = () => {
      if (rafId !== null) return
      rafId = window.requestAnimationFrame(() => {
        rafId = null
        update()
      })
    }

    update()

    const observer = new MutationObserver(mutations => {
      for (const mutation of mutations) {
        if (mutation.type === 'childList') {
          queueUpdate()
          return
        }
        const target = mutation.target
        if (!(target instanceof Element)) continue
        if (target.tagName === 'DIALOG' && target.classList.contains('popup')) {
          queueUpdate()
          return
        }
        if (LEGACY_POPUP_IDS.includes(target.id)) {
          queueUpdate()
          return
        }
      }
    })

    const observerTarget = document.body || document.documentElement
    if (observerTarget) {
      observer.observe(observerTarget, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['open', 'opening', 'style', 'class'],
      })
    }

    const handleDialogEvent = () => queueUpdate()
    document.addEventListener('close', handleDialogEvent, true)
    document.addEventListener('cancel', handleDialogEvent, true)

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
      }
      observer.disconnect()
      document.removeEventListener('close', handleDialogEvent, true)
      document.removeEventListener('cancel', handleDialogEvent, true)
    }
  }, [])

  return isActive
}

const Drawer = ({ autoFocus = true, onOpenChange, modal, ...props }) => {
  const stPopupActive = useStPopupActive()
  const resolvedModal = stPopupActive ? false : modal
  const handleOpenChange = React.useCallback((nextOpen) => {
    if (!nextOpen && shouldBlockDrawerClose()) return
    if (typeof onOpenChange === 'function') {
      onOpenChange(nextOpen)
    }
  }, [onOpenChange])

  return (
    <DrawerPopupContext.Provider value={{ stPopupActive }}>
      <DrawerPrimitive.Root
        autoFocus={autoFocus}
        modal={resolvedModal}
        onOpenChange={handleOpenChange}
        {...props}
      />
    </DrawerPopupContext.Provider>
  )
};
Drawer.displayName = "Drawer";

const DrawerTrigger = DrawerPrimitive.Trigger;
const DrawerPortal = DrawerPrimitive.Portal;
const DrawerClose = DrawerPrimitive.Close;

const DrawerOverlay = React.forwardRef(({ className, ...props }, ref) => {
  const { stPopupActive } = React.useContext(DrawerPopupContext)
  if (stPopupActive) return null
  return (
    <DrawerPrimitive.Overlay
      ref={ref}
      className={cn(
        "astra-drawer__overlay fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
        className,
      )}
      {...props}
    />
  )
});
DrawerOverlay.displayName = DrawerPrimitive.Overlay.displayName;

const DrawerContent = React.forwardRef(
  ({ className, children, container, onOpenAutoFocus, tabIndex, ...props }, forwardedRef) => {
    const contentRef = React.useRef(null)
    const setRefs = React.useCallback((node) => {
      contentRef.current = node
      if (typeof forwardedRef === 'function') {
        forwardedRef(node)
      } else if (forwardedRef) {
        forwardedRef.current = node
      }
    }, [forwardedRef])

    const handleOpenAutoFocus = React.useCallback((event) => {
      if (typeof onOpenAutoFocus === 'function') {
        onOpenAutoFocus(event)
      }
      if (event?.defaultPrevented) return
      const node = contentRef.current
      if (node && typeof node.focus === 'function') {
        node.focus({ preventScroll: true })
      }
    }, [onOpenAutoFocus])

    return (
      <DrawerPortal container={container}>
        <DrawerOverlay />
        <DrawerPrimitive.Content
          ref={setRefs}
          className={cn(
            "astra-drawer fixed inset-x-0 bottom-0 z-50 mt-24 flex h-auto flex-col rounded-t-[10px] border border-border bg-background shadow-lg outline-none",
            "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
            className,
          )}
          data-astra-component="Drawer"
          onOpenAutoFocus={handleOpenAutoFocus}
          tabIndex={tabIndex ?? -1}
          {...props}
        >
          <div className="astra-drawer__handle mx-auto mt-4 h-2 w-[100px] rounded-full bg-muted" />
          {children}
        </DrawerPrimitive.Content>
      </DrawerPortal>
    )
  },
);
DrawerContent.displayName = DrawerPrimitive.Content.displayName;

const DrawerHeader = ({ className, ...props }) => (
  <div
    className={cn("grid gap-1.5 text-center sm:text-left", className)}
    {...props}
  />
);
DrawerHeader.displayName = "DrawerHeader";

const DrawerFooter = ({ className, ...props }) => (
  <div
    className={cn(
      "flex flex-col gap-2 sm:flex-row sm:justify-end sm:gap-2",
      className,
    )}
    {...props}
  />
);
DrawerFooter.displayName = "DrawerFooter";

const DrawerTitle = React.forwardRef(({ className, ...props }, ref) => (
  <DrawerPrimitive.Title
    ref={ref}
    className={cn("text-base font-semibold leading-none tracking-tight", className)}
    {...props}
  />
));
DrawerTitle.displayName = DrawerPrimitive.Title.displayName;

const DrawerDescription = React.forwardRef(({ className, ...props }, ref) => (
  <DrawerPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
));
DrawerDescription.displayName = DrawerPrimitive.Description.displayName;

export {
  Drawer,
  DrawerTrigger,
  DrawerPortal,
  DrawerClose,
  DrawerOverlay,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
};
