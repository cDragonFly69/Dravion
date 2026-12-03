/** Set by `tavro serve` on its tavrod child: '1' when a service manager supervises it, '' otherwise. */
export const TAVRO_SERVE_SUPERVISED_ENV = 'TAVRO_SERVE_SUPERVISED'

/** EX_TEMPFAIL: a supervised tavrod had no terminal daemon, so its terminals would die on restart. */
export const TAVROD_EXIT_TERMINALS_NOT_DURABLE = 75
