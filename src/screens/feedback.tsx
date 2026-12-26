import { useState, type FormEvent } from 'react';
import { Card } from '../ui/index.ts';

export function FeedbackScreen() {
  const account = window.ACCOUNT;
  const [kind, setKind] = useState('Bug report');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');
  const signedIn = !!account?.user();
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!account || state === 'sending') return;
    setState('sending');
    setError('');
    try {
      await account.sendFeedback({ kind, subject: subject.trim(), message: message.trim() });
      setState('sent');
      setSubject('');
      setMessage('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Feedback could not be sent. Try again.');
      setState('error');
    }
  };
  return (
    <section className="feedback-page">
      <h1>Send feedback</h1>
      <p className="muted">Report a bug or share an idea to help improve Procademy.</p>
      {!signedIn ? (
        <Card variant="tight">
          <h2>Sign in to Procademy</h2>
          <p>Your feedback is stored with your Procademy account. Sign in first, then come back here to send it.</p>
          <a className="btn primary" href="#/profile">
            Go to Profile
          </a>
        </Card>
      ) : (
        <Card as="form" className="feedback-form" onSubmit={submit}>
          <label htmlFor="feedback-kind">What would you like to share?</label>
          <select id="feedback-kind" value={kind} onChange={(event) => setKind(event.target.value)}>
            <option>Bug report</option>
            <option>Suggestion</option>
            <option>Question</option>
            <option>Other</option>
          </select>
          <label htmlFor="feedback-subject">Short summary</label>
          <input
            id="feedback-subject"
            required
            maxLength={120}
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
          />
          <label htmlFor="feedback-message">Details</label>
          <textarea
            id="feedback-message"
            required
            minLength={10}
            maxLength={5000}
            rows={7}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="What happened, or what would you like to see?"
          />
          <p className="small muted">
            Sent with your Procademy account to help us follow up. Please don’t include passwords or private
            information.
          </p>
          {state === 'sent' && (
            <p className="feedback good" role="status">
              Thanks. Your feedback was sent.
            </p>
          )}
          {state === 'error' && (
            <p className="feedback bad" role="alert">
              {error}
            </p>
          )}
          <button className="btn primary" type="submit" disabled={state === 'sending'}>
            {state === 'sending' ? 'Sending…' : 'Send feedback'}
          </button>
        </Card>
      )}
    </section>
  );
}
