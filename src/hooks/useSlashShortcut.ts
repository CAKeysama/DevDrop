import { useEffect, type RefObject } from 'react'

/** True when the key press is meant for a field (typing a `/` in a URL, for instance). */
function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

/** Pressing `/` anywhere on the page (outside a field) focuses `ref`, as on GitHub and YouTube. */
export function useSlashShortcut(ref: RefObject<HTMLInputElement | null>, enabled = true) {
  useEffect(() => {
    if (!enabled) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return
      if (isTyping(event.target) || !ref.current) return
      event.preventDefault()
      ref.current.focus()
      ref.current.select()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [ref, enabled])
}
