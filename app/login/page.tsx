'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode]         = useState<'password' | 'magic'>('password')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')
  const [sent, setSent]         = useState(false)

  const supabase = createClient()

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError(error.message)
      setLoading(false)
    }
    // On success, middleware redirects to /overview automatically
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${location.origin}/auth/callback` },
    })

    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      setSent(true)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)' }}>
      <div className="w-full max-w-sm">

        {/* Logo / Header */}
        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <span className="text-white text-sm font-bold">S</span>
            </div>
            <span className="font-semibold text-gray-900">Soda Intelligence</span>
          </div>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Agent Control Panel</p>
        </div>

        {/* Card */}
        <div className="rounded-xl border p-6" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>

          {sent ? (
            <div className="text-center py-4">
              <div className="text-3xl mb-3">📬</div>
              <p className="font-medium text-gray-900 mb-1">Revisa tu email</p>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Te enviamos un enlace de acceso a <strong>{email}</strong>
              </p>
            </div>
          ) : (
            <>
              {/* Mode toggle */}
              <div className="flex rounded-lg border p-0.5 mb-5" style={{ borderColor: 'var(--border)', background: 'var(--bg)' }}>
                <button
                  onClick={() => { setMode('password'); setError('') }}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${
                    mode === 'password'
                      ? 'bg-white shadow-sm text-gray-900'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  Contraseña
                </button>
                <button
                  onClick={() => { setMode('magic'); setError('') }}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${
                    mode === 'magic'
                      ? 'bg-white shadow-sm text-gray-900'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  Magic link
                </button>
              </div>

              <form onSubmit={mode === 'password' ? handlePasswordLogin : handleMagicLink} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="tu@email.com"
                    required
                    className="w-full px-3 py-2 text-sm rounded-lg border outline-none transition-colors"
                    style={{
                      borderColor: 'var(--border)',
                      background: 'var(--surface)',
                      color: 'var(--text-primary)',
                    }}
                    onFocus={e => (e.target.style.borderColor = 'var(--accent-blue)')}
                    onBlur={e => (e.target.style.borderColor = 'var(--border)')}
                  />
                </div>

                {mode === 'password' && (
                  <div>
                    <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                      Contraseña
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="w-full px-3 py-2 text-sm rounded-lg border outline-none transition-colors"
                      style={{
                        borderColor: 'var(--border)',
                        background: 'var(--surface)',
                        color: 'var(--text-primary)',
                      }}
                      onFocus={e => (e.target.style.borderColor = 'var(--accent-blue)')}
                      onBlur={e => (e.target.style.borderColor = 'var(--border)')}
                    />
                  </div>
                )}

                {error && (
                  <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2 text-sm font-medium rounded-lg text-white transition-opacity disabled:opacity-60"
                  style={{ background: 'var(--accent-blue)' }}
                >
                  {loading
                    ? 'Cargando...'
                    : mode === 'password'
                    ? 'Entrar →'
                    : 'Enviar enlace →'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
