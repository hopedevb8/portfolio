import React, { useState } from 'react';
import styled from 'styled-components';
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

  .address {
    margin: 32px 0 22px;
    font-size: clamp(1.2rem, 4.2vw, 2.9rem);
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
    ${solidButton};
  }

  button {
    ${button};
    min-width: 9.5em;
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
        <p className="address">{email}</p>
        <div className="actions">
          <a className="mail" href={`mailto:${email}`}>
            {contact.ctaLabel}
          </a>
          <button type="button" onClick={copy}>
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
    </Section>
  );
};

export default Contact;
