import { html } from 'hono/html'
import mark from '../../../../src/shared/product/product-mark.json' with { type: 'json' }

const styles = `
:root{color-scheme:light dark;--bg:#fff;--fg:#0a0a0a;--muted:#696969;--border:#e5e5e5;--primary:#171717;--on-primary:#fafafa}
@media(prefers-color-scheme:dark){:root{--bg:#0a0a0a;--fg:#f0f0f0;--muted:#acacac;--border:rgb(255 255 255 / .15);--primary:#e5e5e5;--on-primary:#171717}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
main{max-width:29rem;margin:clamp(2rem,14vh,8rem) auto;padding:1.5rem;overflow-wrap:anywhere}
header{display:flex;align-items:center;gap:.5rem;font-size:15px;font-weight:650;letter-spacing:-.02em;padding-bottom:1rem;border-bottom:1px solid var(--border)}
header svg{width:26px;height:26px;border-radius:6px;background:var(--fg);fill:var(--bg)}
h1{font-size:28px;line-height:1.2;letter-spacing:-.025em;margin:2rem 0 1rem}p{margin:1rem 0}.muted{color:var(--muted)}
code{display:block;padding:1.15rem 0;font:600 clamp(1.5rem,6vw,2.1rem)/1.25 ui-monospace,monospace;letter-spacing:.08em}
form{display:flex;gap:.65rem;flex-wrap:wrap;margin-top:1.75rem}button{font:inherit;font-weight:600;min-height:44px;padding:.5rem 1.05rem;border:1px solid var(--border);border-radius:8px;color:var(--fg);background:var(--bg);cursor:pointer}
button[value=approve]{background:var(--primary);color:var(--on-primary)}button:focus-visible{outline:2px solid var(--fg);outline-offset:3px}
`

export function page(title, content) {
  return html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${title} · Tavro</title>
        <style>
          ${styles}
        </style>
      </head>
      <body>
        <main>
          <header>
            <svg aria-hidden="true" viewBox="${mark.viewBox}"><path d="${mark.path}" /></svg>Tavro
          </header>
          <h1>${title}</h1>
          ${content}
        </main>
      </body>
    </html>`
}

export function approvalPage(request, user, csrf) {
  const changing = request.previousUserId && request.previousUserId !== user.id
  const links = request.linkOwnerUserIds?.some((owner) => owner !== user.id)
  return page(
    'Sign in this computer',
    html` <p>Check that <strong>${request.machineLabel}</strong> shows the same code.</p>
      <code>${request.userCode}</code>
      <p>Approve to sign this computer in to Tavro as <strong>${user.email}</strong>.</p>
      ${changing && request.previousEmail ? html`<p>This replaces the sign-in for ${request.previousEmail}.</p>` : ''}
      ${links ? html`<p>Existing shared bots belong to another account${request.linkedBotNames?.length ? ` (${request.linkedBotNames.join(', ')})` : ''}.</p>` : ''}
      <form action="/approve" method="post">
        <input type="hidden" name="csrf" value="${csrf}" />
        <button name="decision" value="approve">Approve sign-in</button>
        <button name="decision" value="deny">Deny</button>
      </form>`
  )
}
