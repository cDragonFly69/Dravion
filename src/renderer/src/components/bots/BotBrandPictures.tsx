import { useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { BOT_AVATAR_SIZE } from '../../../../shared/bot-avatar'
import claude from '../../../../../assets/brand/providers/claude-starburst.svg?url'
import codex from '../../../../../assets/brand/providers/openai-blossom.svg?url'
import workbuddy from '../../../../../assets/brand/providers/workbuddy.svg?url'
import deepseek from '../../../../../assets/brand/providers/deepseek.png?url'
import doubao from '../../../../../assets/brand/providers/doubao.png?url'

const BRAND_PICTURES = [
  { id: 'claude', name: 'Claude', src: claude },
  { id: 'codex', name: 'Codex', src: codex },
  { id: 'workbuddy', name: 'WorkBuddy', src: workbuddy },
  { id: 'deepseek', name: 'DeepSeek', src: deepseek },
  { id: 'doubao', name: 'Doubao', src: doubao }
] as const

// Only bundled brand images enter here; the existing intake still validates and saves the PNG.
function brandPictureBlob(image: HTMLImageElement): Blob {
  const canvas = document.createElement('canvas')
  canvas.width = BOT_AVATAR_SIZE
  canvas.height = BOT_AVATAR_SIZE
  const context = canvas.getContext('2d')
  const tile = image.parentElement
  if (!context || !tile || !image.complete || !image.naturalWidth || !image.naturalHeight) {
    throw new Error('bot_brand_picture_unreadable')
  }
  const appearance = getComputedStyle(image)
  context.fillStyle = getComputedStyle(tile).backgroundColor
  context.fillRect(0, 0, BOT_AVATAR_SIZE, BOT_AVATAR_SIZE)
  // Bake the themed mark and its background together so uploaded icons stay legible in either theme.
  context.filter = appearance.filter
  const scale = BOT_AVATAR_SIZE / Math.max(image.naturalWidth, image.naturalHeight)
  const width = image.naturalWidth * scale
  const height = image.naturalHeight * scale
  context.drawImage(
    image,
    (BOT_AVATAR_SIZE - width) / 2,
    (BOT_AVATAR_SIZE - height) / 2,
    width,
    height
  )
  const png = canvas.toDataURL('image/png').split(',')[1]
  if (!png) {
    throw new Error('bot_brand_picture_unreadable')
  }
  return new Blob([Uint8Array.from(atob(png), (char) => char.charCodeAt(0))], { type: 'image/png' })
}

function BrandPictureButton({
  picture,
  name,
  onPick,
  onError
}: {
  picture: (typeof BRAND_PICTURES)[number]
  name: string
  onPick: (png: Blob) => void
  onError: () => void
}): React.JSX.Element {
  const image = useRef<HTMLImageElement>(null)
  const [ready, setReady] = useState(false)
  return (
    <Button
      type="button"
      variant="ghost"
      size="inlineText"
      disabled={!ready}
      data-bot-brand={picture.id}
      className="min-h-16"
      onClick={() => {
        if (!image.current) {
          return
        }
        let png: Blob
        try {
          png = brandPictureBlob(image.current)
        } catch {
          onError()
          return
        }
        onPick(png)
      }}
    >
      <span className="flex flex-col items-center gap-1 px-1 py-2">
        <span className="size-8 overflow-hidden rounded-md bg-muted">
          <img
            ref={image}
            src={picture.src}
            alt=""
            draggable={false}
            className={cn('size-full object-contain', picture.id === 'codex' && 'dark:invert')}
            onLoad={() => setReady(true)}
            onError={onError}
          />
        </span>
        <span>{name}</span>
      </span>
    </Button>
  )
}

export function BotBrandPictures({ onPick }: { onPick: (png: Blob) => void }): React.JSX.Element {
  const t = useTranslate()
  const labelId = useId()
  const [failed, setFailed] = useState(false)
  return (
    <div className="mt-3 border-t border-border pt-3">
      <p id={labelId} className="mb-2 text-xs font-medium text-muted-foreground">
        {t('bots.avatar.brands.title', 'Brand icons')}
      </p>
      <div role="group" aria-labelledby={labelId} className="grid grid-cols-3 gap-1">
        {BRAND_PICTURES.map((picture) => (
          <BrandPictureButton
            key={picture.id}
            picture={picture}
            name={picture.id === 'doubao' ? t('bots.avatar.brands.doubao', 'Doubao') : picture.name}
            onPick={(png) => {
              setFailed(false)
              onPick(png)
            }}
            onError={() => setFailed(true)}
          />
        ))}
      </div>
      {failed ? (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {t(
            'bots.avatar.brands.failed',
            'Could not load this icon. Close the picker and try again.'
          )}
        </p>
      ) : null}
    </div>
  )
}
