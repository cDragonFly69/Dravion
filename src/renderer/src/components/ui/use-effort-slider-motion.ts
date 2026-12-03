import { useLayoutEffect, useRef, type RefObject } from 'react'
import { usePrefersReducedMotion } from '@/hooks/theme/usePrefersReducedMotion'
import {
  advanceEffortSpring,
  playEffortSliderArrival,
  playEffortSliderStepChange
} from './effort-slider-arrival'
import {
  arrivalSparks,
  buildLattice,
  clamp,
  drawEffects,
  drawTrail,
  FX_X,
  FX_Y,
  EFFORT_SLIDER_THUMB_WIDTH,
  readTrailColors,
  type TrailMotion
} from './effort-slider-trail'

const THUMB_HALF = EFFORT_SLIDER_THUMB_WIDTH / 2
const GROW_SECONDS = 0.6
const RETRACT_SECONDS = 0.35

type Controller = {
  move: (clientX: number, first: boolean) => number | null
  end: (targetRatio?: number) => void
  update: (index: number, max: number, ultra: boolean, disabled: boolean, reduced: boolean) => void
}

export function useEffortSliderMotion(args: {
  panel: RefObject<HTMLDivElement | null>
  track: RefObject<HTMLSpanElement | null>
  canvas: RefObject<HTMLCanvasElement | null>
  effects: RefObject<HTMLCanvasElement | null>
  knob: RefObject<HTMLSpanElement | null>
  index: number
  max: number
  ultracode: boolean
  disabled: boolean
}) {
  const { panel, track, canvas, effects, knob, index, max, ultracode, disabled } = args
  const reduced = usePrefersReducedMotion()
  const controller = useRef<Controller | null>(null)

  useLayoutEffect(() => {
    const trackNode = track.current
    const canvasNode = canvas.current
    const effectsNode = effects.current
    const knobNode = knob.current
    const panelNode = panel.current
    if (!trackNode || !canvasNode || !effectsNode || !knobNode || !panelNode) {
      return
    }
    const context = canvasNode.getContext('2d')
    const effectsContext = effectsNode.getContext('2d')
    if (!context || !effectsContext) {
      throw new Error('EffortSlider requires 2D canvas contexts')
    }

    let layout = { width: 0, height: 0, dots: buildLattice(0, 0) }
    let colors = readTrailColors(trackNode)
    let position = 0,
      target = 0,
      velocity = 0,
      committed = 0,
      lastIndex = -1,
      frame = 0,
      previous = 0
    let dragging = false,
      glide = false,
      ultra = false,
      landed = false,
      locked = false,
      reduce = false,
      initialized = false,
      visible = true
    let arrival: Animation[] = []
    const trail: TrailMotion = {
      ultra: 0,
      growing: false,
      burstStart: -1,
      sparks: [],
      fxDirty: false
    }

    function applyVisual(pos: number): number {
      const travel = Math.max(0, layout.width - THUMB_HALF * 2)
      const x = THUMB_HALF + clamp(pos, 0, 1) * travel
      knobNode!.style.transform = `translate3d(${x - THUMB_HALF}px,0,0)`
      const fill =
        layout.width > 0 ? clamp(x + THUMB_HALF, EFFORT_SLIDER_THUMB_WIDTH, layout.width) : 0
      trackNode!.style.setProperty('--effort-fill-width', `${fill}px`)
      return x
    }
    function kick() {
      if (!frame && visible && !document.hidden) {
        frame = requestAnimationFrame(step)
      }
    }
    function cancelArrival() {
      for (const animation of arrival) {
        animation.cancel()
      }
      arrival = []
    }
    function syncVisibility() {
      const paused = !visible || document.hidden
      panelNode!.toggleAttribute('data-motion-paused', paused)
      for (const animation of arrival) {
        if (paused) {
          animation.pause()
        } else if (animation.playState === 'paused') {
          animation.play()
        }
      }
      if (paused) {
        cancelAnimationFrame(frame)
        frame = previous = 0
      } else {
        kick()
      }
    }

    function step(now: number) {
      frame = 0
      const delta = previous ? Math.min((now - previous) / 1000, 0.032) : 1 / 60
      previous = now
      if (!dragging || glide) {
        if (reduce) {
          position = target
          velocity = 0
        } else {
          ;[position, velocity] = advanceEffortSpring(position, velocity, target, delta)
        }
      }
      const settled = Math.abs(position - target) < 0.0002 && Math.abs(velocity) < 0.0015
      if (settled) {
        position = target
        velocity = 0
        glide = false
      }
      const x = applyVisual(position)
      if (!ultra) {
        landed = false
      }
      if (ultra && !landed && Math.abs(position - target) < 0.04) {
        landed = true
        if (!reduce) {
          cancelArrival()
          arrival = playEffortSliderArrival(panelNode!, knobNode!)
          trail.burstStart = now
          trail.sparks = arrivalSparks(x + FX_X, layout.height / 2 + FX_Y)
        }
      }
      const goal = ultra && landed ? 1 : 0
      trail.growing = ultra
      trail.ultra = reduce
        ? goal
        : clamp(trail.ultra + (goal ? delta / GROW_SECONDS : -delta / RETRACT_SECONDS), 0, 1)
      drawTrail(context!, layout, colors, trail, x, now, reduce)
      const bursting = drawEffects(
        {
          context: effectsContext!,
          width: layout.width + FX_X * 2,
          height: layout.height + FX_Y * 2
        },
        layout,
        colors,
        trail,
        x,
        now,
        delta
      )
      if (
        (!settled || trail.ultra !== goal || bursting || (trail.ultra > 0 && !reduce)) &&
        visible &&
        !document.hidden
      ) {
        kick()
      } else {
        previous = 0
      }
    }

    function measure() {
      const { width, height } = trackNode!.getBoundingClientRect()
      const scale = window.devicePixelRatio || 1
      layout = { width, height, dots: buildLattice(width, height) }
      for (const [node, ctx, w, h] of [
        [canvasNode!, context!, width, height],
        [effectsNode!, effectsContext!, width + FX_X * 2, height + FX_Y * 2]
      ] as const) {
        node.width = Math.round(w * scale)
        node.height = Math.round(h * scale)
        ctx.setTransform(scale, 0, 0, scale, 0, 0)
      }
      colors = readTrailColors(trackNode!)
      applyVisual(position)
      kick()
    }

    controller.current = {
      move(clientX, first) {
        if (locked) {
          return null
        }
        const rect = trackNode!.getBoundingClientRect()
        if (rect.width <= THUMB_HALF * 2) {
          return null
        }
        if (Math.abs(rect.width - layout.width) > 0.5) {
          measure()
        }
        const next = clamp((clientX - rect.left - THUMB_HALF) / (rect.width - THUMB_HALF * 2), 0, 1)
        dragging = true
        glide = first && !reduce
        target = next
        if (!glide) {
          position = next
          velocity = 0
          applyVisual(position)
        }
        kick()
        return next
      },
      end(targetRatio) {
        dragging = false
        glide = false
        if (targetRatio !== undefined) {
          committed = clamp(targetRatio, 0, 1)
        }
        target = committed
        kick()
      },
      update(nextIndex, last, nextUltra, nextLocked, nextReduced) {
        committed = Math.max(0, nextIndex) / last
        locked = nextLocked
        reduce = nextReduced
        ultra = nextUltra
        if (locked) {
          dragging = false
          glide = false
        }
        if (!dragging) {
          target = committed
        }
        if (!initialized) {
          position = target
          trail.ultra = ultra ? 1 : 0
          landed = ultra
          lastIndex = nextIndex
          initialized = true
          applyVisual(position)
        } else if (nextIndex !== lastIndex) {
          lastIndex = nextIndex
          if (!ultra && !reduce && nextIndex >= 0) {
            cancelArrival()
            arrival = playEffortSliderStepChange(knobNode!, dragging)
          }
        }
        if (reduce) {
          cancelArrival()
          trail.sparks = []
          trail.burstStart = -1
        }
        kick()
      }
    }
    const resize = new ResizeObserver(measure)
    resize.observe(trackNode)
    const theme = new MutationObserver(measure)
    let parent: HTMLElement | null = trackNode.parentElement
    while (parent) {
      theme.observe(parent, { attributes: true, attributeFilter: ['class', 'style'] })
      parent = parent.parentElement
    }
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      syncVisibility()
    })
    intersection.observe(trackNode)
    document.addEventListener('visibilitychange', syncVisibility)
    window.addEventListener('resize', measure)
    measure()
    return () => {
      controller.current = null
      cancelArrival()
      cancelAnimationFrame(frame)
      resize.disconnect()
      theme.disconnect()
      intersection.disconnect()
      document.removeEventListener('visibilitychange', syncVisibility)
      window.removeEventListener('resize', measure)
    }
  }, [panel, track, canvas, effects, knob])

  useLayoutEffect(() => {
    controller.current?.update(index, max, ultracode, disabled, reduced)
  }, [index, max, ultracode, disabled, reduced])

  return {
    move: (clientX: number, first: boolean) => controller.current?.move(clientX, first) ?? null,
    end: (targetRatio?: number) => controller.current?.end(targetRatio)
  }
}
