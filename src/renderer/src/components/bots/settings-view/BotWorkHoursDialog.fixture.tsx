import { defineFixture } from '../../../component-fixtures/component-fixture'
import { BotWorkHoursDialog } from './BotWorkHoursDialog'

const value = {
  timeZone: 'Asia/Shanghai',
  windows: [
    { weekdays: [2, 3, 4, 5, 6], startMinute: 540, endMinute: 1080 },
    { weekdays: [6], startMinute: 1320, endMinute: 120 }
  ]
}
export const scheduled = defineFixture({
  width: 720,
  render: () => (
    <div className="h-[750px]">
      <BotWorkHoursDialog value={value} onSave={async () => {}} onClose={() => {}} />
    </div>
  )
})
export const narrow = defineFixture({
  width: 380,
  render: () => (
    <div className="h-[750px]">
      <BotWorkHoursDialog value={value} onSave={async () => {}} onClose={() => {}} />
    </div>
  )
})
export const savingFailed = defineFixture({
  width: 720,
  render: () => (
    <div className="h-[750px]">
      <BotWorkHoursDialog
        value={value}
        onSave={async () => {
          throw new Error('Fixture: settings could not be saved')
        }}
        onClose={() => {}}
      />
    </div>
  ),
  interact: async () => {
    document.querySelector<HTMLButtonElement>('button[type="submit"]')?.click()
    await new Promise((resolve) => requestAnimationFrame(resolve))
  }
})
