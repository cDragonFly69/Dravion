import { defineFixture } from '../../component-fixtures/component-fixture'
import { stubUpload } from '../../component-fixtures/fixture-bot-picture'
import { BotPicturePicker } from './BotPicturePicker'
import { BotAvatarTile } from './BotAvatar'
import { useNewBotPicture } from './use-new-bot-picture'
import { isBotAvatarImage } from '../../../../shared/bot-avatar'

function BrandPicker(): React.JSX.Element {
  const picture = useNewBotPicture({ colors: true, outfits: true }, 'D1')
  return (
    <div className="bg-popover p-4 text-popover-foreground">
      <div
        data-bot-picture-preview=""
        className="mb-3 flex items-center gap-3 border-b border-border pb-3"
      >
        <BotAvatarTile
          src={picture.src}
          outfit={picture.outfitArt}
          fallback=""
          className="size-10 rounded-lg"
        />
        <span className="text-sm">Tavro Bot</span>
      </div>
      <BotPicturePicker
        value={picture.value}
        custom={picture.custom}
        onChange={picture.onChange}
        onUpload={picture.onUpload}
        color={picture.color}
        onColorChange={picture.onColorChange}
        outfit={picture.outfit}
        onOutfitChange={picture.onOutfitChange}
        descriptionDraft={picture.descriptionDraft}
        uploadLink
      />
    </div>
  )
}

export const picker = defineFixture({
  width: 320,
  setup: stubUpload,
  render: () => <BrandPicker />
})

export const narrow = defineFixture({ ...picker, width: 280 })

function selectedBrand(id: string) {
  return defineFixture({
    ...picker,
    interact: async (frame) => {
      const button = frame.querySelector<HTMLButtonElement>(`[data-bot-brand="${id}"]`)
      const icon = button?.querySelector('img')
      if (!button || !icon) {
        throw new Error(`Missing brand choice: ${id}`)
      }
      await icon.decode()
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      if (button.disabled) {
        throw new Error(`Brand choice is disabled: ${id}`)
      }
      button.click()
      const deadline = performance.now() + 5_000
      while (performance.now() < deadline) {
        const preview = frame.querySelector<HTMLImageElement>('[data-bot-picture-preview] img')
        if (preview?.src.startsWith('data:image/png;base64,')) {
          await preview.decode()
          const png = Uint8Array.from(atob(preview.src.split(',')[1]), (char) => char.charCodeAt(0))
          if (!isBotAvatarImage(png)) {
            throw new Error(`Invalid Bot avatar PNG: ${id}`)
          }
          return
        }
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      }
      throw new Error(`Brand picture did not reach the new Bot draft: ${id}`)
    }
  })
}

export const claude = selectedBrand('claude')
export const codex = selectedBrand('codex')
export const workbuddy = selectedBrand('workbuddy')
export const deepseek = selectedBrand('deepseek')
export const doubao = selectedBrand('doubao')
