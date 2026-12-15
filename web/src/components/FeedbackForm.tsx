'use client';
import {CustomSelect} from './CustomSelect';
import { useState } from 'react';
import { apiRequest } from '@/lib/session';
import { AccountFrame } from './AccountFrame';
export function FeedbackForm() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  return (
    <AccountFrame title="Share your feedback" allowAnyRole>
      <form
        className="support-form"
        onSubmit={async e => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          setBusy(true);
          setMessage('');
          try {
            await apiRequest('/feedback', {
              auth: true,
              method: 'POST',
              body: {
                category: f.get('category'),
                message: String(f.get('message')).trim(),
                source: 'app_settings',
                contactOk: f.get('contact') === 'on',
              },
            });
            form.reset();
            setMessage('Thank you. Your feedback has been submitted.');
          } catch (e) {
            setMessage(
              e instanceof Error ? e.message : 'Could not submit feedback.',
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <h2>Help make yizelearn better</h2>
        <label>
          What would you like to share?
          <CustomSelect name="category">
            <option value="bug">Report a problem</option>
            <option value="idea">Suggest a feature</option>
            <option value="praise">Share something you like</option>
            <option value="other">Something else</option>
          </CustomSelect>
        </label>
        <label>
          Your feedback
          <textarea
            name="message"
            required
            minLength={1}
            maxLength={2000}
            rows={6}
          />
        </label>
        <label>
          <input name="contact" type="checkbox" /> The team can contact me about
          this feedback
        </label>
        <button disabled={busy}>Send feedback</button>
        {message && <p role="status">{message}</p>}
      </form>
    </AccountFrame>
  );
}
