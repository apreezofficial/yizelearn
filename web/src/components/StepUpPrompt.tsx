'use client';
import {useEffect, useRef, useState} from 'react';
import {ApiProblem, apiRequest, onStepUp} from '@/lib/session';

/** Asks for the password (or an authenticator code) again before a sensitive action. */
export function StepUpPrompt() {
  const dialog = useRef<HTMLDialogElement>(null);
  const answer = useRef<(token: string | null) => void>(undefined);
  const [value, setValue] = useState('');
  const [useCode, setUseCode] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => onStepUp(() => new Promise(resolve => {
    answer.current = resolve;
    setValue('');
    setError('');
    dialog.current?.showModal();
  })), []);

  function finish(token: string | null) {
    answer.current?.(token);
    answer.current = undefined;
    dialog.current?.close();
  }

  return (
    <dialog ref={dialog} className="step-up" aria-labelledby="step-up-title" onClose={() => finish(null)}>
      <form
        className="support-form"
        onSubmit={async e => {
          e.preventDefault();
          setBusy(true);
          setError('');
          try {
            const r = await apiRequest<{stepUpToken: string}>('/auth/step-up', {auth: true, method: 'POST', body: useCode ? {totpCode: value} : {password: value}});
            finish(r.stepUpToken);
          } catch (e) {
            const code = e instanceof ApiProblem ? e.code : '';
            setError(code === 'invalid_credentials' ? 'That password is not right.' : code === 'mfa_not_enabled' ? 'Two-step sign-in is not on for this account. Use your password.' : e instanceof Error ? e.message : 'Could not confirm it is you.');
          } finally {
            setBusy(false);
          }
        }}
      >
        <h2 id="step-up-title">Confirm it is you</h2>
        <label>
          {useCode ? 'Six-digit code from your authenticator app' : 'Your password'}
          <input
            key={String(useCode)}
            type={useCode ? 'text' : 'password'}
            inputMode={useCode ? 'numeric' : undefined}
            pattern={useCode ? '[0-9]{6}' : undefined}
            autoComplete={useCode ? 'one-time-code' : 'current-password'}
            required
            value={value}
            onChange={e => setValue(e.target.value)}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="row-actions">
          <button className="primary" disabled={busy}>{busy ? 'Checking…' : 'Confirm'}</button>
          <button type="button" onClick={() => finish(null)}>Cancel</button>
          <button type="button" onClick={() => { setUseCode(!useCode); setValue(''); setError(''); }}>{useCode ? 'Use my password' : 'Use an authenticator code'}</button>
        </div>
        <p>Signed in with Google and never set a password? Log out, choose “Forgot password” and set one, then come back.</p>
      </form>
    </dialog>
  );
}
