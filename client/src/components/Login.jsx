import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { clearAuthError, loginUser, registerUser } from '../redux/Slices/AuthSlice';
import { Dialog, Notice } from './UI';

export default function Login({ close }) {
  const [registering, setRegistering] = useState(false);
  const { loading, error } = useSelector(state => state.auth);
  const dispatch = useDispatch();

  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const action = registering ? registerUser : loginUser;
    const result = await dispatch(action(data));
    if (action.fulfilled.match(result)) close();
  }

  return <Dialog title={registering ? 'Create your account' : 'Welcome back'} onClose={close}>
    <p className="muted">Sign in to book a car and manage your trips.</p>
    <form className="stack form" onSubmit={submit}>
      {registering && <label className="field">Full name<input name="name" required autoComplete="name" maxLength={100} /></label>}
      <label className="field">Email address<input name="email" type="email" required autoComplete="email" maxLength={254} /></label>
      <label className="field">Password<input name="password" type="password" required minLength={registering ? 8 : undefined} autoComplete={registering ? 'new-password' : 'current-password'} /></label>
      {registering && <label className="field">Account type<select name="role"><option value="user">Renter</option><option value="owner">Car owner</option></select></label>}
      <Notice>{error}</Notice>
      <button className="button primary" disabled={loading}>{loading ? 'Please wait…' : registering ? 'Create account' : 'Sign in'}</button>
    </form>
    <button className="text-button auth-switch" onClick={() => { dispatch(clearAuthError()); setRegistering(!registering); }}>
      {registering ? 'Already have an account? Sign in' : 'New to Apex Drive? Create an account'}
    </button>
  </Dialog>;
}
