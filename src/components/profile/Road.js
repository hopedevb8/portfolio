import React from 'react';
import styled from 'styled-components';
import { useRoad } from './data';
import { wrap } from './styles';

const Section = styled.section`
  .inner {
    ${wrap};
    padding-block: clamp(64px, 9vw, 120px);
  }

  ol {
    position: relative;
    margin-top: clamp(32px, 5vw, 56px);
    padding-left: 108px;
  }

  /* the road, with a kerb on both sides */
  ol::before {
    content: '';
    position: absolute;
    inset: 0 auto 0 0;
    width: 72px;
    border-inline: 5px solid var(--paper);
    background: repeating-linear-gradient(var(--yellow) 0 34px, transparent 0 68px) center / 5px
        100% no-repeat,
      var(--road);
  }

  li {
    display: grid;
    grid-template-columns: 112px minmax(0, 1fr);
    gap: clamp(20px, 3.4vw, 44px);
    padding: 28px 0 44px;
  }

  /* a Vietnamese kilometre stone: red cap, white body */
  .stone {
    align-self: start;
    display: grid;
    grid-template-rows: 62px 1fr;
    height: 136px;
    border: 2px solid var(--ink);
    border-radius: 56px 56px 4px 4px;
    overflow: hidden;
    background: #fff;
    text-align: center;
    font-family: var(--display);
  }

  .stone span {
    display: grid;
    place-items: center;
    background: var(--red);
    color: #fff;
    font-size: 1.05rem;
    padding-top: 12px;
  }

  .stone b {
    display: grid;
    place-items: center;
    font-weight: 400;
    font-size: 1.7rem;
  }

  h3 {
    font: 400 clamp(1.3rem, 2.3vw, 1.75rem) / 1.12 var(--display);
  }

  .when {
    margin: 6px 0 14px;
    font-weight: 600;
  }

  .points li {
    display: block;
    position: relative;
    max-width: 66ch;
    padding: 0 0 8px 22px;
  }

  .points li::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0.62em;
    width: 9px;
    height: 9px;
    background: var(--leaf);
  }

  @media (max-width: 640px) {
    ol {
      padding-left: 44px;
    }

    ol::before {
      width: 28px;
      border-inline-width: 3px;
      background-size: 3px 100%, auto;
    }

    li {
      grid-template-columns: minmax(0, 1fr);
      gap: 16px;
      padding: 16px 0 36px;
    }

    .stone {
      width: 88px;
      height: 104px;
      grid-template-rows: 48px 1fr;
    }

    .stone b {
      font-size: 1.35rem;
    }
  }
`;

const Road = () => {
  const jobs = useRoad();
  return (
    <Section id="jobs">
      <div className="inner">
        <h2>The road so far</h2>
        <ol>
          {jobs.map(({ id, title, company, range, location, url, start, highlights }) => (
            <li key={id || company}>
              <div className="stone" aria-hidden="true">
                <span>KM</span>
                <b>{start}</b>
              </div>
              <div>
                <h3>{title}</h3>
                <p className="when">
                  {url ? (
                    <a href={url} target="_blank" rel="noopener noreferrer">
                      {company}
                    </a>
                  ) : (
                    company
                  )}
                  , {location}. {range}
                </p>
                <ul className="points">
                  {(highlights || []).map(point => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
};

export default Road;
