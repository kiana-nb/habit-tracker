import { useState } from 'react'
import { View } from 'react-native'
import { t } from '../lib/i18n'
import { useAuth } from '../lib/auth'
import { useSync } from '../lib/sync'
import { Btn, Field, Hint, Row, Tap, Txt } from './kit'
import { useTheme } from './theme'

/** Sign in, create an account or continue with Google; once signed in, the sync state and how to leave. */
export function AccountPanel({ onGuest }: { onGuest?: () => void }) {
  const { c } = useTheme()
  const auth = useAuth()
  const sync = useSync()
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  if (!auth.configured) return <Hint>{t('accountNotConfigured')}</Hint>

  if (auth.session) {
    const stateText = { off: '', syncing: t('syncSyncing'), synced: t('syncDone'), offline: t('syncOffline'), error: t('syncError') }[sync.state]
    return (
      <View style={{ gap: 10 }}>
        <Txt color={c.muted} size={13}>{t('accountSignedInAs')}</Txt>
        <Txt w={700}>{auth.session.user.email}</Txt>
        {!!stateText && <Txt color={sync.state === 'error' ? c.danger : c.muted}>{stateText}</Txt>}
        <Btn kind="soft" label={t('syncNow')} onPress={() => void sync.syncNow()} />
        <Btn kind="ghostDanger" label={t('signOut')} onPress={() => void auth.signOut()} />
      </View>
    )
  }

  const run = async (go: () => ReturnType<typeof auth.signIn>) => {
    setBusy(true)
    setMsg('')
    const r = await go()
    setBusy(false)
    if (!r.ok) setMsg(r.message)
    else if (r.needsConfirm) setMsg(t('accountCheckEmail'))
  }
  const ready = /\S+@\S+\.\S+/.test(email) && password.length >= 6

  return (
    <View style={{ gap: 10 }}>
      <Btn kind="soft" label={t('continueGoogle')} disabled={busy} onPress={() => void run(auth.signInWithGoogle)} />
      <Row gap={10}><View style={{ flex: 1, height: 0.5, backgroundColor: c.line2 }} /><Txt size={12} color={c.muted}>{t('orWord')}</Txt><View style={{ flex: 1, height: 0.5, backgroundColor: c.line2 }} /></Row>
      <Field value={email} onChangeText={setEmail} placeholder={t('email')} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" autoComplete="email" />
      <Field value={password} onChangeText={setPassword} placeholder={t('password')} secureTextEntry autoCapitalize="none" textContentType={mode === 'up' ? 'newPassword' : 'password'} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} />
      <Btn label={mode === 'in' ? t('signIn') : t('signUp')} disabled={!ready || busy} onPress={() => void run(() => (mode === 'in' ? auth.signIn(email, password) : auth.signUp(email, password)))} />
      {!!msg && <Txt size={13} color={c.danger}>{msg}</Txt>}
      <Tap onPress={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg('') }} style={{ paddingVertical: 8 }}><Txt color={c.accentInk} w={600} style={{ textAlign: 'center' }}>{mode === 'in' ? t('accountNew') : t('accountHave')}</Txt></Tap>
      {onGuest && <Btn kind="soft" label={t('accountSkip')} onPress={onGuest} />}
    </View>
  )
}
