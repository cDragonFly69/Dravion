import React from 'react'
import { GitMerge, GitPullRequestClosed, GitPullRequestDraft } from 'lucide-react'
import type { HostedReviewInfo } from '../../../../../../shared/source-control/hosted-review/hosted-review-contracts'
import { cn } from '@/lib/class-names'
import { Button } from '@/components/ui/button'
import { PullRequestIcon } from '../../checks-panel/presentation/check-presentation'
import { openAppHttpLinkFromAnchor } from '@/lib/browser/navigation/app-http-link-open'

function hostedReviewStateClass(review: HostedReviewInfo): string {
  if (review.state === 'merged') {
    return 'text-purple-500/80'
  }
  if (review.state === 'open') {
    return 'text-emerald-500/80'
  }
  if (review.state === 'closed') {
    return 'text-muted-foreground/60'
  }
  return 'text-muted-foreground/50'
}

// Distinct glyphs keep muted draft reviews from looking closed.
function hostedReviewStateIcon(
  review: HostedReviewInfo
): React.ComponentType<{ className?: string }> | null {
  if (review.state === 'merged') {
    return GitMerge
  }
  if (review.state === 'closed') {
    return GitPullRequestClosed
  }
  if (review.state === 'draft') {
    return GitPullRequestDraft
  }
  return null
}

export function HostedReviewIcon({
  review,
  className
}: {
  review: HostedReviewInfo
  className?: string
}): React.JSX.Element {
  const providerIcon = review.provider === 'gitlab' ? GitMerge : PullRequestIcon
  const Icon = hostedReviewStateIcon(review) ?? providerIcon
  return React.createElement(Icon, { className: cn(className, hostedReviewStateClass(review)) })
}

function hostedReviewLabel(review: HostedReviewInfo): string {
  return `${review.provider === 'gitlab' ? 'MR' : 'PR'} #${review.number}`
}

export function HostedReviewHeaderLink({
  review,
  onOpenHostedReviewInChecks
}: {
  review: HostedReviewInfo
  onOpenHostedReviewInChecks: () => void
}): React.JSX.Element {
  const label = hostedReviewLabel(review)
  const className =
    'inline-flex min-h-8 shrink-0 items-center rounded-md px-1 text-left text-sm font-medium leading-none text-foreground underline decoration-border underline-offset-2 opacity-80 outline-none hover:text-foreground hover:decoration-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11'

  if (review.provider === 'github' || review.provider === 'gitlab') {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className={className}
        onClick={(e) => {
          e.stopPropagation()
          // Keep review details in Tavro’s Checks tab.
          onOpenHostedReviewInChecks()
        }}
      >
        {label}
      </Button>
    )
  }

  return (
    <a
      href={review.url}
      target="_blank"
      rel="noreferrer"
      className={className}
      onClick={(e) => {
        e.stopPropagation()
        openAppHttpLinkFromAnchor(e)
      }}
    >
      {label}
    </a>
  )
}
