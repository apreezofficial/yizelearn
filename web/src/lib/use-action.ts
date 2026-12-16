'use client';
import {useState} from 'react';

/** One server action at a time, with what went wrong (or right) to show next to the buttons. */
export function useAction(done: () => void) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function run(job: () => Promise<unknown>, saved = 'Saved.') {
    setBusy(true);
    setMessage('');
    try {
      await job();
      setMessage(saved);
      done();
      return true;
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'That did not work. Please try again.');
      return false;
    } finally {
      setBusy(false);
    }
  }
  return {busy, message, run};
}
