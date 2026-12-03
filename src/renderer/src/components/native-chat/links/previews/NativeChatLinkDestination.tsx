import { useContext, type ReactElement } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { formatFileLinkLocation } from '../../../../../../shared/file-links/file-link-location'
import { routeNativeChatHref } from '../../../../../../shared/native-chat/file-access/native-chat-href-routing'
import { resolveNativeChatFileLink } from '../actions/native-chat-file-link'
import { NativeChatLinkPeekContext } from './native-chat-link-peek-context'

export function NativeChatLinkDestination({
  href,
  children
}: {
  href: string
  children: ReactElement
}): ReactElement {
  const { fileLinkContext, webPreviews } = useContext(NativeChatLinkPeekContext)
  if (!webPreviews) {
    return children
  }
  const route = routeNativeChatHref(href)
  let destination: string
  if (route.kind === 'web') {
    destination = route.url
  } else {
    const file = resolveNativeChatFileLink(href, fileLinkContext)
    if (!file) {
      return children
    }
    destination = formatFileLinkLocation({
      pathText: file.absolutePath,
      line: file.line,
      column: file.column
    })
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side="top"
        sideOffset={4}
        collisionPadding={8}
        aria-label={destination}
        className="max-w-[min(32rem,calc(100vw-1rem))] wrap-anywhere whitespace-pre-wrap text-start"
      >
        <bdi data-slot="native-chat-link-destination">{destination}</bdi>
      </TooltipContent>
    </Tooltip>
  )
}
