'use client';
import { useActionState } from 'react';
import { login } from '@/app/admin/actions';

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action}>
      <h1 style={{ font: '900 30px var(--fd)', textTransform: 'uppercase' }}>Тавтай морил</h1>
      <p className="muted" style={{ marginTop: -6 }}>Админ самбарт нэвтрэх</p>
      <input type="text" name="username" autoComplete="username" value="admin" readOnly hidden />
      <div className="fl"><label htmlFor="pw">Нууц үг</label><input id="pw" className="in" type="password" name="password" autoComplete="current-password" required autoFocus style={{ height: 48 }} /></div>
      {state?.error && <p className="err">{state.error}</p>}
      <button className="btn pri" style={{ height: 50 }} disabled={pending}>{pending ? 'Нэвтэрч байна…' : 'Нэвтрэх →'}</button>
      <p className="hint">Нууц үгээ мартсан бол хөгжүүлэгч серверээс (ADMIN_PASSWORD) шинэчилнэ.</p>
    </form>
  );
}
