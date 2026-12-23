import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { ApiError, get, post } from '../api'
import type { PasswordResetResponse } from '../types'
import { AuthShell, Banner, Field } from '../ui'

interface CaptchaChallenge {
  captchaId: string
  imageDataUrl: string
  expiresInSeconds: number
}

export default function ForgotPassword() {
  const [loginId, setLoginId] = useState('')
  const [captcha, setCaptcha] = useState<CaptchaChallenge | null>(null)
  const [captchaAnswer, setCaptchaAnswer] = useState('')
  const [captchaLoading, setCaptchaLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<PasswordResetResponse | null>(null)
  const [busy, setBusy] = useState(false)

  const loadCaptcha = useCallback(async () => {
    setCaptchaLoading(true)
    try {
      const challenge = await get<CaptchaChallenge>('/api/auth/captcha')
      setCaptcha(challenge)
      setCaptchaAnswer('')
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Unable to load CAPTCHA challenge.')
    } finally {
      setCaptchaLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadCaptcha()
  }, [loadCaptcha])

  const submit = async () => {
    if (loginId.trim().length === 0) {
      setError('Username or email is required.')
      return
    }
    if (captcha === null || captchaAnswer.trim().length === 0) {
      setError('Please enter the CAPTCHA code shown above.')
      return
    }
    setBusy(true)
    setError('')
    try {
      setResult(
        await post<PasswordResetResponse>('/api/auth/password-reset/request', {
          loginId: loginId.trim(),
          captchaId: captcha.captchaId,
          captchaAnswer: captchaAnswer.trim(),
        }),
      )
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e))
      void loadCaptcha()
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell>
      <div className="login-card">
        <h1>Reset password</h1>
        <p className="muted">Enter your username or registered email address.</p>
        <Banner kind="error" message={error} />
        <Banner kind="success" message={result?.message ?? ''} />
        {result === null ? (
          <>
            <Field label="Username or email" value={loginId} onChange={setLoginId} required />
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
              {captcha === null ? (
                <span className="muted">{captchaLoading ? 'Loading CAPTCHA…' : 'CAPTCHA unavailable'}</span>
              ) : (
                <img
                  src={captcha.imageDataUrl}
                  alt="CAPTCHA verification code"
                  style={{ height: 56, borderRadius: 8, border: '1px solid #cbd5e1' }}
                />
              )}
              <button type="button" className="secondary" disabled={captchaLoading} onClick={() => void loadCaptcha()}>
                Refresh
              </button>
            </div>
            <Field
              label="CAPTCHA code"
              value={captchaAnswer}
              onChange={setCaptchaAnswer}
              required
            />
            <button className="primary" disabled={busy || captcha === null} onClick={() => void submit()}>
              {busy ? 'Sending…' : 'Send reset link'}
            </button>
          </>
        ) : null}
        {result?.demoResetUrl === undefined ? null : (
          <a className="auth-demo-link" href={result.demoResetUrl}>
            Open local demo reset link
          </a>
        )}
        <div className="auth-links">
          <Link to="/login">Back to sign in</Link>
        </div>
      </div>
    </AuthShell>
  )
}
