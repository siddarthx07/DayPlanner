import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { signIn, signUp } from '../lib/supabase'
import { Mail, Lock, ArrowRight, Loader } from 'lucide-react'

export default function AuthPage() {
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')

    try {
      if (mode === 'signin') {
        const { error } = await signIn(email, password)
        if (error) throw error
        navigate('/')
      } else {
        const { error } = await signUp(email, password)
        if (error) throw error
        setMessage('Check your email to confirm your account!')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 left-1/4 w-64 h-64 bg-sky/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative">
        {/* Logo */}
        <div className="text-center mb-10">
          <h1 className="font-display text-4xl font-semibold text-text mb-2">
            Tomorrow<span className="text-accent">Board</span>
          </h1>
          <p className="text-text-muted font-mono text-sm">plan tonight. win tomorrow.</p>
        </div>

        <div className="card p-8">
          {/* Tab switcher */}
          <div className="flex gap-1 bg-bg rounded-xl p-1 mb-8">
            {['signin', 'signup'].map((m) => (
              <button key={m} onClick={() => setMode(m)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200
                  ${mode === m ? 'bg-bg-hover text-text' : 'text-text-muted hover:text-text'}`}>
                {m === 'signin' ? 'Sign In' : 'Sign Up'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-text-muted text-xs font-mono uppercase tracking-wider mb-2 block">
                Email
              </label>
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-dim" />
                <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com" required
                  className="input pl-10" />
              </div>
            </div>

            <div>
              <label className="text-text-muted text-xs font-mono uppercase tracking-wider mb-2 block">
                Password
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-dim" />
                <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••" required minLength={6}
                  className="input pl-10" />
              </div>
            </div>

            {error && (
              <div className="bg-coral/10 border border-coral/20 rounded-xl px-4 py-3 text-coral text-sm">
                {error}
              </div>
            )}
            {message && (
              <div className="bg-sage/10 border border-sage/20 rounded-xl px-4 py-3 text-sage text-sm">
                {message}
              </div>
            )}

            <button type="submit" disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3 mt-2">
              {loading
                ? <Loader size={16} className="animate-spin" />
                : <>
                  {mode === 'signin' ? 'Sign In' : 'Create Account'}
                  <ArrowRight size={16} />
                </>
              }
            </button>
          </form>
        </div>

        <p className="text-center text-text-dim text-xs font-mono mt-6">
          your tasks. your rhythm. your tomorrow.
        </p>
      </div>
    </div>
  )
}
