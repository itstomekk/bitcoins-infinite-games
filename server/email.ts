// Transactional email through the Resend HTTP API.
// Replaces the Lovable email queue (pgmq + process-email-queue + LOVABLE_SEND_URL).
// Without RESEND_API_KEY and EMAIL_FROM the send is skipped, logged in email_send_log as 'skipped',
// and the caller still succeeds.
import { nowIso, type Env } from './lib';

const DEFAULT_NOTIFY = 'bitcoingames@thebitcoindistrict.com';
const DEFAULT_SITE = 'https://games.thebitcoindistrict.com';

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function randomHex(bytes = 32): string {
  const b = new Uint8Array(bytes);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

async function log(env: Env, row: { message_id: string; template: string; to: string; status: string; error?: string }) {
  await env.DB.prepare(
    'INSERT INTO email_send_log (id, message_id, template_name, recipient_email, status, error_message, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(crypto.randomUUID(), row.message_id, row.template, row.to, row.status, row.error ?? null, nowIso())
    .run();
}

// One token per address, reused until it is used (same rule as the Lovable version, so migrated tokens keep working).
async function unsubscribeToken(env: Env, email: string): Promise<string | null> {
  const existing = await env.DB.prepare('SELECT token, used_at FROM email_unsubscribe_tokens WHERE email = ?')
    .bind(email)
    .first<{ token: string; used_at: string | null }>();
  if (existing) return existing.used_at ? null : existing.token;
  await env.DB.prepare(
    'INSERT INTO email_unsubscribe_tokens (id, token, email, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(email) DO NOTHING',
  )
    .bind(crypto.randomUUID(), randomHex(), email, nowIso())
    .run();
  const row = await env.DB.prepare('SELECT token FROM email_unsubscribe_tokens WHERE email = ?').bind(email).first<{ token: string }>();
  return row?.token ?? null;
}

interface Rendered {
  subject: string;
  html: string;
  text: string;
}

function renderNewSignup(d: { email?: string; source?: string; timestamp?: string }, unsubUrl: string): Rendered {
  const site = 'Bitcoin Games';
  const ts = d.timestamp || new Date().toISOString();
  return {
    subject: `New signup: ${d.email || 'unknown'}`,
    html: `<!doctype html><html lang="en"><body style="background:#fff;font-family:Inter,Arial,sans-serif">
<div style="padding:32px 24px;max-width:480px;margin:0 auto">
<h1 style="font-size:24px;font-weight:bold;color:#1a1a2e;margin:0 0 20px">🎮 New Signup</h1>
<p style="font-size:15px;color:#444;line-height:1.6;margin:0 0 16px">A new participant has signed up for ${site}:</p>
<p style="font-size:14px;color:#333;margin:0 0 8px"><strong>Email:</strong> ${esc(d.email || 'N/A')}</p>
<p style="font-size:14px;color:#333;margin:0 0 8px"><strong>Source:</strong> ${esc(d.source || 'N/A')}</p>
<p style="font-size:14px;color:#333;margin:0 0 8px"><strong>Time:</strong> ${esc(ts)}</p>
<hr style="border-color:#e5e5e5;margin:24px 0">
<p style="font-size:12px;color:#999;margin:0">This is an automated notification from ${site}. <a href="${esc(unsubUrl)}">Unsubscribe</a></p>
</div></body></html>`,
    text: `New Signup\n\nA new participant has signed up for ${site}:\nEmail: ${d.email || 'N/A'}\nSource: ${d.source || 'N/A'}\nTime: ${ts}\n\nUnsubscribe: ${unsubUrl}\n`,
  };
}

export async function sendNewSignupNotification(env: Env, data: { email: string; source: string; timestamp: string }) {
  const template = 'new-signup-notification';
  const to = (env.NOTIFY_EMAIL || DEFAULT_NOTIFY).toLowerCase();
  const messageId = crypto.randomUUID();
  try {
    const suppressed = await env.DB.prepare('SELECT id FROM suppressed_emails WHERE email = ?').bind(to).first();
    if (suppressed) {
      await log(env, { message_id: messageId, template, to, status: 'suppressed' });
      return;
    }
    const token = await unsubscribeToken(env, to);
    if (!token) {
      await log(env, { message_id: messageId, template, to, status: 'suppressed', error: 'Unsubscribe token already used' });
      return;
    }
    const site = (env.SITE_URL || DEFAULT_SITE).replace(/\/$/, '');
    const unsubPage = `${site}/unsubscribe?token=${token}`;
    const oneClick = `${site}/api/email-unsubscribe?token=${token}`;
    const r = renderNewSignup(data, unsubPage);

    if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
      console.log('email skipped: RESEND_API_KEY or EMAIL_FROM not set', { template });
      await log(env, { message_id: messageId, template, to, status: 'skipped', error: 'RESEND_API_KEY or EMAIL_FROM not set' });
      return;
    }
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${env.RESEND_API_KEY}`,
        'content-type': 'application/json',
        'idempotency-key': `${template}-${messageId}`,
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [to],
        subject: r.subject,
        html: r.html,
        text: r.text,
        headers: { 'List-Unsubscribe': `<${oneClick}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      }),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (res.ok) {
      await log(env, { message_id: body.id || messageId, template, to, status: 'sent' });
    } else {
      await log(env, { message_id: messageId, template, to, status: 'failed', error: `Resend ${res.status}: ${body.message || ''}`.slice(0, 500) });
    }
  } catch (e) {
    console.error('email send error', String(e));
    try {
      await log(env, { message_id: messageId, template, to, status: 'failed', error: String(e).slice(0, 500) });
    } catch {
      /* ignore */
    }
  }
}
