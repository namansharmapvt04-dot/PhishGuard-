import { FormEvent, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ShieldAlert, GraduationCap, Lock } from 'lucide-react'
import { API_ORIGIN } from '../api/client'

// Not proxied through the versioned `api` client's /api/v1 prefix — tracking
// routes live at the backend origin directly, same as the pixel and
// click-redirect links embedded in the email. Empty string in dev falls
// through to Vite's own /track proxy (vite.config.ts); in production
// API_ORIGIN (from api/client.ts, trailing slash already stripped) points
// at the deployed backend's origin.

const INDICATORS = [
  'A false sense of urgency ("act now", a deadline, a threat of consequences)',
  "A request to enter your password or credentials outside your normal login flow",
  'A sender name or domain that looks almost right, but is not',
  'A generic greeting instead of your actual name',
  'A link whose visible text does not match where it actually goes',
]

interface PageContext {
  organization_name: string
  first_name: string | null
}

function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
}

export default function SimLanding() {
  const { token = '' } = useParams()
  const [submitted, setSubmitted] = useState(false)
  const [sending, setSending] = useState(false)
  const [context, setContext] = useState<PageContext>({
    organization_name: 'Your Organisation',
    first_name: null,
  })

  // Fetches only display info already known to the recipient (their own
  // name, their employer's name) so the page reads like a real corporate
  // sign-in portal instead of a generic one — real phishing pages do this
  // too, which is exactly why it has to be convincing here.
  useEffect(() => {
    let active = true
    fetch(`${API_ORIGIN}/track/context/${token}`)
      .then((r) => r.json())
      .then((data) => {
        if (active) setContext(data)
      })
      .catch(() => {
        // Keep the generic fallback — the page still works either way.
      })
    return () => {
      active = false
    }
  }, [token])

  // Deliberately uncontrolled — nothing typed into these fields is ever
  // read, held in state, or sent anywhere. Only the fact that the form was
  // submitted gets recorded.
  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSending(true)
    try {
      await fetch(`${API_ORIGIN}/track/submit/${token}`, { method: 'POST' })
    } catch {
      // Best-effort — the debrief still shows even if the request fails.
    } finally {
      setSending(false)
      setSubmitted(true)
    }
  }

  const orgName = context.organization_name

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f1f3f6] p-4">
      <div className="w-full max-w-[420px]">
        {!submitted ? (
          // No simulation notice here — showing it up front would tip the
          // target off before they interact with the form, defeating the
          // point of the exercise. It only appears after submission. The
          // styling below deliberately mirrors a real corporate SSO portal
          // (light, neutral, logo-first) rather than this app's own
          // dark/neon theme, which would look obviously like a security tool.
          <div className="rounded-xl border border-black/5 bg-white p-10 shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
            <div className="mb-6 flex flex-col items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1a3b6b] text-lg font-semibold text-white">
                {initialsOf(orgName)}
              </div>
              <p className="text-sm font-medium text-[#1a3b6b]">{orgName}</p>
            </div>
            <h1 className="mb-1 text-center text-xl font-semibold text-[#1f2937]">
              {context.first_name ? `Welcome back, ${context.first_name}` : 'Sign in to your account'}
            </h1>
            <p className="mb-6 text-center text-sm text-[#6b7280]">
              Use your {orgName} account to continue
            </p>
            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">Email or username</label>
                <input
                  type="text"
                  className="w-full rounded-md border border-[#d1d5db] px-3 py-2.5 text-sm text-[#1f2937] outline-none focus:border-[#1a3b6b] focus:ring-1 focus:ring-[#1a3b6b]"
                  placeholder="you@company.com"
                  autoComplete="off"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">Password</label>
                <input
                  type="password"
                  className="w-full rounded-md border border-[#d1d5db] px-3 py-2.5 text-sm text-[#1f2937] outline-none focus:border-[#1a3b6b] focus:ring-1 focus:ring-[#1a3b6b]"
                  placeholder="••••••••"
                  autoComplete="off"
                />
              </div>
              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-1.5 text-[#6b7280]">
                  <input type="checkbox" className="h-3.5 w-3.5 rounded border-[#d1d5db]" />
                  Keep me signed in
                </label>
                <a href="#" onClick={(e) => e.preventDefault()} className="text-[#1a3b6b] hover:underline">
                  Forgot password?
                </a>
              </div>
              <button
                type="submit"
                disabled={sending}
                className="w-full rounded-md bg-[#1a3b6b] py-2.5 text-sm font-medium text-white transition hover:bg-[#15305a] disabled:opacity-60"
              >
                {sending ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
            <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-[#9ca3af]">
              <Lock className="h-3 w-3" />
              Secured sign-in
            </div>
            <div className="mt-6 flex items-center justify-center gap-4 border-t border-[#e5e7eb] pt-4 text-[11px] text-[#9ca3af]">
              <a href="#" onClick={(e) => e.preventDefault()} className="hover:underline">Privacy policy</a>
              <span>·</span>
              <a href="#" onClick={(e) => e.preventDefault()} className="hover:underline">Terms of use</a>
              <span>·</span>
              <span>© {new Date().getFullYear()} {orgName}</span>
            </div>
          </div>
        ) : (
          <div className="card space-y-4">
            <div className="flex items-start gap-2 rounded-lg border border-cyber-amber/30 bg-cyber-amber/10 px-3 py-2 text-sm text-cyber-amber">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                This was a simulated phishing email from your organisation&apos;s security
                awareness programme. No real credentials are collected on this page.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-cyber-cyan" />
              <h1 className="text-lg font-semibold text-foreground">
                This was a PhishGuard security simulation
              </h1>
            </div>
            <p className="text-sm text-foreground/90">
              Nothing you typed was submitted or stored — this page never reads what's
              entered into its form. If this had been a real phishing email, you would
              have just handed your credentials to an attacker.
            </p>
            <div>
              <p className="mb-2 text-sm font-medium text-foreground">
                Signs this was a phishing attempt:
              </p>
              <ul className="list-inside list-disc space-y-1 text-sm text-slate-400">
                {INDICATORS.map((indicator) => (
                  <li key={indicator}>{indicator}</li>
                ))}
              </ul>
            </div>
            <p className="text-xs text-slate-500">
              If you receive a real email like this, report it to your security team
              instead of interacting with it.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
