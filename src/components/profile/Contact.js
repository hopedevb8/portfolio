import React, { useState } from 'react';
import styled from 'styled-components';
import { getApiBaseUrl } from '@utils';
import { usePortfolio } from '../../context/portfolio';
import { button, solidButton, wrap } from './styles';

const Section = styled.section`
  background: var(--yellow);

  .inner {
    ${wrap};
    padding-block: clamp(64px, 9vw, 120px);
  }

  p {
    max-width: 54ch;
    margin-top: 16px;
    font-size: 1.125rem;
  }

  .columns {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    gap: clamp(40px, 6vw, 88px);
    margin-top: clamp(28px, 4vw, 44px);
  }

  form {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 18px;
  }

  label {
    display: grid;
    gap: 6px;
    font-weight: 600;
  }

  .wide,
  .send {
    grid-column: 1 / -1;
  }

  input,
  textarea {
    width: 100%;
    min-height: 48px;
    padding: 10px 14px;
    border: 2px solid var(--ink);
    border-radius: 6px;
    background: var(--paper);
    color: var(--ink);
    font: 400 1rem/1.5 'Be Vietnam Pro', system-ui, sans-serif;
  }

  textarea {
    min-height: 150px;
    resize: vertical;
  }

  .send {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 18px;
  }

  .send p {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
  }

  h3 {
    font-size: 1.0625rem;
    font-weight: 600;
  }

  @media (max-width: 860px) {
    .columns {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  @media (max-width: 480px) {
    form {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .address {
    margin: 4px 0 18px;
    font-size: clamp(1.2rem, 2.4vw, 1.75rem);
    font-weight: 600;
    line-height: 1.2;
    max-width: none;
    overflow-wrap: anywhere;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }

  .mail {
    ${button};
  }

  .copy {
    ${button};
    min-width: 9.5em;
  }

  .submit {
    ${solidButton};
    min-width: 9.5em;

    &:disabled {
      opacity: 0.7;
      cursor: progress;
    }
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 28px;
    margin-top: 30px;
  }

  li a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    font-weight: 600;
  }
`;

const EMPTY = { name: '', email: '', subject: '', message: '' };

/** Messages land in the inbox tab of /admin. */
const MessageForm = () => {
  const [values, setValues] = useState(EMPTY);
  const [status, setStatus] = useState('idle');

  const change = ({ target }) =>
    setValues(current => ({ ...current, [target.name]: target.value }));

  const submit = async event => {
    event.preventDefault();
    setStatus('sending');
    try {
      const response = await fetch(`${getApiBaseUrl()}/api/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      if (!response.ok) {
        throw new Error(`Unexpected status code: ${response.status}`);
      }
      setValues(EMPTY);
      setStatus('sent');
    } catch (error) {
      console.warn('Failed to send message.', error);
      setStatus('failed');
    }
  };

  const field = (name, label, props = {}) => (
    <label htmlFor={`contact-${name}`}>
      {label}
      <input
        id={`contact-${name}`}
        name={name}
        value={values[name]}
        onChange={change}
        required
        {...props}
      />
    </label>
  );

  return (
    <form onSubmit={submit}>
      {field('name', 'Your name', { autoComplete: 'name' })}
      {field('email', 'Your email', { type: 'email', autoComplete: 'email' })}
      <label className="wide" htmlFor="contact-subject">
        Subject
        <input
          id="contact-subject"
          name="subject"
          value={values.subject}
          onChange={change}
          required
        />
      </label>
      <label className="wide" htmlFor="contact-message">
        Message
        <textarea
          id="contact-message"
          name="message"
          value={values.message}
          onChange={change}
          required
        />
      </label>
      <div className="send">
        <button className="submit" type="submit" disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending' : 'Send message'}
        </button>
        <p role="status">
          {status === 'sent' && 'Message sent. I’ll reply by email.'}
          {status === 'failed' && 'That didn’t send. Please try again, or email me directly.'}
        </p>
      </div>
    </form>
  );
};

const Contact = () => {
  const { portfolio } = usePortfolio();
  const [copied, setCopied] = useState(false);
  const { email, socialMedia = [] } = portfolio.profile || {};
  const contact = portfolio.contact || {};

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      window.prompt('Copy my email address', email);
    }
  };

  return (
    <Section id="contact">
      <div className="inner">
        <h2>{contact.title}</h2>
        <p>{contact.description}</p>
        <div className="columns">
          <MessageForm />
          <div>
            <h3>Prefer email?</h3>
            <p className="address">{email}</p>
            <div className="actions">
              <a className="mail" href={`mailto:${email}`}>
                {contact.ctaLabel}
              </a>
              <button className="copy" type="button" onClick={copy}>
                <span aria-live="polite">{copied ? 'Copied' : 'Copy address'}</span>
              </button>
            </div>
            <ul>
              {socialMedia.map(({ name, url }) => (
                <li key={name}>
                  <a href={url} target="_blank" rel="noopener noreferrer">
                    {name === 'Linkedin' ? 'LinkedIn' : name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Section>
  );
};

export default Contact;
