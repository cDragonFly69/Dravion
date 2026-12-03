import { expect, it } from 'vitest'
import {
  estimateCostDetails as claudeCost,
  estimateCostUsd as claudeTotal
} from '../../../claude-usage/claude-model-pricing'
import {
  estimateCostDetails as codexCost,
  estimateCostUsd as codexTotal
} from '../../../codex-usage/codex-usage-cost-estimate'

it('keeps Claude cache TTL and long-context charges disjoint while calculating read savings', () => {
  const tokens = {
    inputTokens: 120_000,
    outputTokens: 20_000,
    cacheReadTokens: 100_000,
    cacheWriteTokens: 20_000,
    cacheWrite1hTokens: 10_000,
    longContext: {
      inputTokens: 100_000,
      outputTokens: 10_000,
      cacheReadTokens: 100_000,
      cacheWriteTokens: 20_000,
      cacheWrite1hTokens: 10_000
    }
  }
  const details = claudeCost('claude-sonnet-4-5', tokens)
  expect(details?.categoryCostUsd.input).toBeCloseTo(0.66)
  expect(details?.categoryCostUsd.output).toBeCloseTo(0.375)
  expect(details?.categoryCostUsd.cacheRead).toBeCloseTo(0.06)
  expect(details?.categoryCostUsd.cacheWrite).toBeCloseTo(0.195)
  expect(details?.cacheSavingsUsd).toBeCloseTo(0.54)
  expect(claudeTotal('claude-sonnet-4-5', tokens)).toBeCloseTo(1.29)
  expect(claudeCost('unknown-model', tokens)).toBeUndefined()
})

it('subtracts cached Codex input once and prices each context tier independently', () => {
  const tokens = {
    inputTokens: 1_000_000,
    cachedInputTokens: 400_000,
    outputTokens: 100_000,
    longContextInputTokens: 600_000,
    longContextCachedInputTokens: 300_000,
    longContextOutputTokens: 60_000
  }
  const details = codexCost('gpt-5.4', tokens)
  expect(details?.categoryCostUsd).toMatchObject({ input: 2.25, cacheRead: 0.175, cacheWrite: 0 })
  expect(details?.categoryCostUsd.output).toBeCloseTo(1.95)
  expect(details?.cacheSavingsUsd).toBeCloseTo(1.575)
  expect(codexTotal('gpt-5.4', tokens)).toBeCloseTo(4.375)
  expect(codexCost(null, tokens)).toBeUndefined()
})
