// Dravion does not use Tavro's telemetry, support uploads or application release feed.
export const TAVRO_PUBLISHER_SERVICES_ENABLED: boolean = false

export function requireTavroPublisherService(service: 'feedback' | 'diagnostics' | 'updates'): void {
  if (!TAVRO_PUBLISHER_SERVICES_ENABLED) {
    throw new Error(`Publisher ${service} service is disabled in Tavro.`)
  }
}
