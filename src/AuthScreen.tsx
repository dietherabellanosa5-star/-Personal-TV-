import { useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, Sparkles } from 'lucide-react'
import { supabase } from './lib/supabase'

type AuthMode = 'signin' | 'signup' | 'reset' | 'update'

export default function AuthScreen({ setupRequired = false, recoveryMode = false }: { setupRequired?: boolean; recoveryMode?: boolean }) {
  const [mode, setMode] = useState<AuthMode>(recoveryMode ? 'update' : 'signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const changeMode = (next: AuthMode) => { setMode(next); setError(''); setMessage(''); setPassword(''); setConfirmPassword('') }
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(''); setMessage('')
    if (!supabase) { setError('Cloud authentication is not configured yet.'); return }
    if (mode !== 'update' && !email.trim()) { setError('Enter your email address.'); return }
    if (mode !== 'reset' && password.length < 8) { setError('Your password must be at least 8 characters.'); return }
    if ((mode === 'signup' || mode === 'update') && password !== confirmPassword) { setError('The passwords do not match.'); return }
    setBusy(true)
    try {
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(), password,
          options: { emailRedirectTo: window.location.origin }
        })
        if (authError) throw authError
        setMessage(data.session ? 'Your account is ready. Opening your workspace…' : 'Account created. Check your email for the confirmation link, then sign in.')
      } else if (mode === 'signin') {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
        if (authError) throw authError
      } else if (mode === 'reset') {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
          redirectTo: window.location.origin + '/?reset-password=true'
        })
        if (authError) throw authError
        setMessage('If an account exists for that email, a password-reset link has been sent.')
      } else {
        const { error: authError } = await supabase.auth.updateUser({ password })
        if (authError) throw authError
        window.location.assign(window.location.origin)
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong. Please try again.')
    } finally { setBusy(false) }
  }

  if (setupRequired) return <div className="auth-shell"><div className="auth-card setup-card"><div className="auth-brand"><div className="brand-mark">X</div><div><b>XTENSION</b><small>BY VELOCITY</small></div></div><div className="auth-symbol"><LockKeyhole size={24}/></div><h1>Connect cloud services</h1><p>Sign-up and cloud file storage are ready in the code, but this project still needs its own Supabase backend.</p><ol className="setup-steps"><li>Create a Supabase project.</li><li>Run <code>supabase/schema.sql</code> in its SQL Editor.</li><li>Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to the deployment environment.</li><li>Redeploy the web app.</li></ol><p className="auth-muted">Never put a Supabase service-role key in the browser or GitHub repository.</p><a className="primary-btn auth-link" href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">Open Supabase <ArrowRight size={16}/></a></div></div>

  return <div className="auth-shell"><div className="auth-card">
    <div className="auth-brand"><div className="brand-mark">X</div><div><b>XTENSION</b><small>BY VELOCITY</small></div></div>
    <div className="auth-symbol"><Sparkles size={23}/></div>
    <div className="auth-eyebrow">YOUR CREATIVE WORKSPACE</div>
    <h1>{mode === 'signup' ? 'Create your account' : mode === 'reset' ? 'Reset your password' : mode === 'update' ? 'Choose a new password' : 'Welcome back'}</h1>
    <p>{mode === 'signup' ? 'Create an account to keep your projects and files synced in the cloud.' : mode === 'reset' ? 'We’ll send a secure password-reset link to your email.' : mode === 'update' ? 'Set a new password for your Xtension account.' : 'Sign in to access your cloud projects and files.'}</p>
    <form onSubmit={submit} className="auth-form">
      {mode !== 'update' && <label>EMAIL ADDRESS<div className="auth-input"><Mail size={16}/><input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required/></div></label>}
      {mode !== 'reset' && <label>PASSWORD<div className="auth-input"><LockKeyhole size={16}/><input type={showPassword?'text':'password'} autoComplete={mode==='signup' || mode==='update'?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters" minLength={8} required/><button type="button" className="auth-eye" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?'Hide password':'Show password'}>{showPassword?<EyeOff size={16}/>:<Eye size={16}/>}</button></div></label>}
      {(mode === 'signup' || mode === 'update') && <label>CONFIRM PASSWORD<div className="auth-input"><LockKeyhole size={16}/><input type={showPassword?'text':'password'} autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Enter password again" minLength={8} required/></div></label>}
      {error && <div className="auth-error" role="alert">{error}</div>}
      {message && <div className="auth-message" role="status">{message}</div>}
      <button className="primary-btn auth-submit" type="submit" disabled={busy}>{busy?'Please wait…':mode==='signup'?'Create account':mode==='reset'?'Send reset link':mode==='update'?'Update password':'Sign in'} {!busy && <ArrowRight size={16}/>}</button>
    </form>
    {!recoveryMode && <div className="auth-switch">
      {mode === 'signin' && <>New to Xtension? <button onClick={() => changeMode('signup')}>Create an account</button></>}
      {mode === 'signup' && <>Already registered? <button onClick={() => changeMode('signin')}>Sign in</button></>}
      {mode === 'reset' && <button onClick={() => changeMode('signin')}>Back to sign in</button>}
    </div>}
    {mode==='signin' && <button className="auth-forgot" onClick={()=>changeMode('reset')}>Forgot password?</button>}
    <div className="auth-security"><ShieldCheck size={15}/> Your projects and files are private to your account.</div>
  </div></div>
}
