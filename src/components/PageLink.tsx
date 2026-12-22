import type { ComponentProps } from 'react'

type Props = ComponentProps<'a'> & { navigate?: () => void }

// Keep ordinary clicks in the current React session, but allow opening a new tab.
export function PageLink({ navigate, ...props }: Props) {
  return (
    <a
      {...props}
      onClick={(event) => {
        if (!navigate || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        navigate()
      }}
    />
  )
}
