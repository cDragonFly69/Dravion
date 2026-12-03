const accentMix = (percent: number) => `color-mix(in srgb, var(--lumesec) ${percent}%, transparent)`
const SPRING_RESPONSE = 0.13
const SPRING_DAMPING = 0.88

export function advanceEffortSpring(
  position: number,
  velocity: number,
  target: number,
  delta: number
): readonly [number, number] {
  const count = Math.ceil(delta * 120)
  const dt = delta / count
  const stiffness = ((2 * Math.PI) / SPRING_RESPONSE) ** 2
  let nextPos = position
  let nextVel = velocity
  for (let i = 0; i < count; i++) {
    nextVel +=
      (stiffness * (target - nextPos) - 2 * Math.sqrt(stiffness) * SPRING_DAMPING * nextVel) * dt
    nextPos += nextVel * dt
  }
  return [nextPos, nextVel]
}
const ringTimings = [
  { duration: 900, delay: 80 },
  { duration: 1050, delay: 180 },
  { duration: 750, delay: 0 }
]

/** Tactile pulse + single expanding ring played on every normal level stop switch. */
export function playEffortSliderStepChange(thumb: HTMLElement, dragging = false): Animation[] {
  const animations: Animation[] = []
  function play(element: Element | null, frames: Keyframe[], options: KeyframeAnimationOptions) {
    if (element) {
      animations.push(element.animate(frames, options))
    }
  }
  if (!dragging) {
    play(
      thumb.querySelector('[data-effort-knob-surface]'),
      [
        { transform: 'scale(.9)', easing: 'cubic-bezier(.2,1.4,.4,1)' },
        { transform: 'scale(1.12)', offset: 0.42, easing: 'cubic-bezier(.2,1.4,.4,1)' },
        { transform: 'scale(1)' }
      ],
      { duration: 280 }
    )
  }
  play(
    thumb.querySelector('[data-effort-ring]'),
    [
      { opacity: 0.65, transform: 'scale(1)' },
      { opacity: 0, transform: 'scale(2.3, 1.8)' }
    ],
    { duration: 420, easing: 'cubic-bezier(.1,.75,.3,1)' }
  )
  return animations
}

export function playEffortSliderArrival(panel: HTMLElement, thumb: HTMLElement): Animation[] {
  const animations: Animation[] = []
  function play(element: Element | null, frames: Keyframe[], options: KeyframeAnimationOptions) {
    if (element) {
      animations.push(element.animate(frames, options))
    }
  }
  play(
    thumb.querySelector('[data-effort-flash]'),
    [
      { opacity: 1, transform: 'scale(.3)' },
      { opacity: 0, transform: 'scale(1.9)' }
    ],
    { duration: 550, easing: 'cubic-bezier(.1,.8,.3,1)' }
  )
  thumb.querySelectorAll('[data-effort-ring]').forEach((ring, index) => {
    play(
      ring,
      [
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0, transform: 'scale(4.2, 2.8)' }
      ],
      { ...ringTimings[index], easing: 'cubic-bezier(.1,.75,.3,1)' }
    )
  })
  play(
    thumb.querySelector('[data-effort-knob-surface]'),
    [
      { transform: 'scale(.82)', easing: 'cubic-bezier(.2,1.5,.4,1)' },
      { transform: 'scale(1.28, 1.16)', offset: 0.4, easing: 'cubic-bezier(.2,1.5,.4,1)' },
      { transform: 'scale(1)' }
    ],
    { duration: 550 }
  )
  if (panel.dataset.layout !== 'embedded') {
    play(
      panel,
      [
        {
          borderColor: 'var(--lumesec)',
          boxShadow: `var(--effort-slider-shadow), 0 0 0 1px ${accentMix(60)}, 0 0 48px 6px ${accentMix(38)}`
        },
        {
          borderColor: 'var(--border)',
          boxShadow: 'var(--effort-slider-shadow), 0 0 0 0 transparent, 0 0 0 0 transparent'
        }
      ],
      { duration: 1000, easing: 'cubic-bezier(.2,.8,.2,1)' }
    )
  }
  play(
    panel.querySelector('[data-effort-level-name] > :last-child'),
    [
      { transform: 'scale(.75)', opacity: 0, filter: 'blur(3px)' },
      { transform: 'scale(1.16)', opacity: 1, filter: 'blur(0) brightness(1.7)', offset: 0.45 },
      { transform: 'scale(1)', opacity: 1, filter: 'blur(0) brightness(1)' }
    ],
    { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' }
  )
  return animations
}
