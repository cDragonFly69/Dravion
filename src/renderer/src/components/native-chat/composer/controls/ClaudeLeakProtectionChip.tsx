import { useCallback, useEffect, useState } from 'react'
import {
  Check,
  Copy,
  RefreshCw,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  ShieldOff
} from 'lucide-react'
import type {
  ClaudeLeakHealthReport,
  ManagedNetworkStatus
} from '../../../../../../shared/network/managed-network'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/class-names'
import { useAppStore } from '@/store'
import { toast } from 'sonner'

type ProtectionPreset = 'auto' | 'strict' | 'off'

function presetFromStatus(status: ManagedNetworkStatus): ProtectionPreset {
  if (status.settings.strictProxy) {
    return 'strict'
  }
  if (status.settings.claudeProxy.mode === 'auto' || status.settings.claudeProxy.mode === 'proxy') {
    return 'auto'
  }
  return 'off'
}

export function ClaudeLeakProtectionChip(): React.JSX.Element | null {
  const api = window.api?.settings?.managedNetwork
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<ManagedNetworkStatus | null>(null)
  const [health, setHealth] = useState<ClaudeLeakHealthReport | null>(null)
  const [checking, setChecking] = useState(false)
  const [saving, setSaving] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!api) {
      return
    }
    setChecking(true)
    setError(null)
    try {
      const [nextStatus, nextHealth] = await Promise.all([api.get(), api.healthCheck()])
      setStatus(nextStatus)
      setHealth(nextHealth)
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setChecking(false)
    }
  }, [api])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (open) {
      void load()
    }
  }, [open, load])

  if (!api) {
    return null
  }

  const preset = status ? presetFromStatus(status) : 'auto'
  const proxyItem = health?.items.find((item) => item.id === 'proxy')
  const proxyError = preset !== 'off' && proxyItem?.status === 'error'
  const restartNeeded = status ? status.settings.strictProxy !== status.protectionActive : false

  const applyPreset = async (nextPreset: ProtectionPreset): Promise<void> => {
    if (!status || saving) {
      return
    }
    setSaving(true)
    setError(null)
    try {
      const detectedUrl =
        status.settings.proxyUrl ||
        status.settings.claudeProxy.url ||
        health?.resolvedProxy ||
        'http://127.0.0.1:7890'
      const nextSettings =
        nextPreset === 'off'
          ? {
              ...status.settings,
              strictProxy: false,
              claudeProxy: { ...status.settings.claudeProxy, mode: 'inherit' as const }
            }
          : nextPreset === 'strict'
            ? {
                ...status.settings,
                strictProxy: true,
                proxyUrl: detectedUrl,
                claudeProxy: {
                  mode: 'auto' as const,
                  url: status.settings.claudeProxy.url
                }
              }
            : {
                ...status.settings,
                strictProxy: false,
                claudeProxy: {
                  mode: 'auto' as const,
                  url: status.settings.claudeProxy.url
                }
              }
      const saved = await api.save({ revision: status.revision, settings: nextSettings })
      setStatus(saved)
      const nextHealth = await api.healthCheck()
      setHealth(nextHealth)
    } catch (cause: unknown) {
      const msg = cause instanceof Error ? cause.message : String(cause)
      setError(msg)
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const openNetworkSettings = (): void => {
    setOpen(false)
    const { openSettingsPage, openSettingsTarget } = useAppStore.getState()
    openSettingsPage()
    openSettingsTarget({ pane: 'advanced', repoId: null, sectionId: 'managed-network' })
  }

  const copyFix = (id: string, command: string): void => {
    void navigator.clipboard.writeText(command).then(() => {
      setCopiedId(id)
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1_500)
    })
  }

  const label =
    preset === 'off'
      ? '防泄漏已关'
      : proxyError
        ? '代理离线'
        : preset === 'strict'
          ? '全局防泄漏'
          : '防泄漏已开'

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="xs"
          variant={preset === 'off' ? 'ghost' : 'secondary'}
          className={cn(
            'gap-1',
            proxyError
              ? 'text-destructive'
              : preset !== 'off'
                ? 'text-status-success-text'
                : 'text-muted-foreground'
          )}
          aria-label="Claude 防泄漏保护"
        >
          {preset === 'off' ? (
            <ShieldOff className="size-3.5" aria-hidden />
          ) : proxyError ? (
            <ShieldAlert className="size-3.5" aria-hidden />
          ) : (
            <ShieldCheck className="size-3.5" aria-hidden />
          )}
          <span>{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        side="top"
        sideOffset={8}
        className="w-84 space-y-3 p-3 text-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-medium text-foreground">Claude 防泄漏保护</p>
            <p className="text-2xs text-muted-foreground">
              {health?.resolvedProxy
                ? `上游代理：${health.resolvedProxy}`
                : preset === 'off'
                  ? '当前未启用防泄漏拦截'
                  : '未检测到可用上游代理（已阻断直连）'}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            disabled={checking}
            aria-label="重新体检"
            onClick={() => void load()}
          >
            <RefreshCw className={cn('size-3.5', checking && 'animate-spin')} />
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-md bg-muted/60 p-1">
          {(
            [
              ['auto', '仅 Claude'],
              ['strict', '全局严格'],
              ['off', '关闭']
            ] as const
          ).map(([id, title]) => (
            <button
              key={id}
              type="button"
              disabled={saving || !status}
              onClick={() => void applyPreset(id)}
              className={cn(
                'cursor-pointer rounded px-2 py-1 text-center text-2xs font-medium transition-colors disabled:opacity-50',
                preset === id
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {title}
            </button>
          ))}
        </div>

        {restartNeeded && (
          <p className="rounded-md bg-muted/60 px-2 py-1.5 text-2xs text-muted-foreground">
            全局严格模式切换后需重启 Tavro 以更新 Chromium 进程级 DNS／QUIC 参数。
          </p>
        )}

        {error && (
          <p role="alert" className="text-2xs text-destructive">
            {error}
          </p>
        )}

        {health && (
          <ul className="space-y-2 border-t border-border pt-2.5">
            {health.items.map((item) => (
              <li key={item.id} className="space-y-1">
                <div className="flex items-start gap-2">
                  <span
                    aria-hidden
                    className={cn(
                      'mt-1 size-1.5 shrink-0 rounded-full',
                      item.status === 'ok'
                        ? 'bg-status-success'
                        : item.status === 'error'
                          ? 'bg-destructive'
                          : 'bg-status-warning'
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-foreground">{item.summary}</p>
                    {item.detail && (
                      <p className="text-2xs leading-4 text-muted-foreground">{item.detail}</p>
                    )}
                  </div>
                </div>
                {item.fixCommand && (
                  <div className="ml-3.5 flex items-center gap-1 rounded border border-border bg-muted/40 px-2 py-1 font-mono text-2xs">
                    <span className="min-w-0 flex-1 truncate">{item.fixCommand}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label="复制修复命令"
                      onClick={() => copyFix(item.id, item.fixCommand!)}
                    >
                      {copiedId === item.id ? (
                        <Check className="size-3 text-status-success" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-center justify-between border-t border-border pt-2">
          <span className="text-2xs text-muted-foreground">局域网 Kernex 自动直连</span>
          <Button type="button" variant="ghost" size="xs" onClick={openNetworkSettings}>
            <Settings2 className="size-3.5" aria-hidden />
            网络设置
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
