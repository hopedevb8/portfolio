import React from 'react';
import PropTypes from 'prop-types';
import styled from 'styled-components';
import { hostOf, useWork } from './data';
import { wrap } from './styles';

const Section = styled.section`
  background: var(--paper);

  .inner {
    ${wrap};
    padding-block: clamp(64px, 9vw, 120px);
  }

  .featured {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: clamp(40px, 6vw, 72px) clamp(24px, 4vw, 56px);
    margin-top: clamp(32px, 5vw, 56px);
  }

  .featured article:first-child {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
    align-items: end;
    gap: clamp(24px, 4vw, 56px);
  }

  .shot {
    display: block;
    border: 2px solid var(--ink);
    border-radius: 6px;
    overflow: hidden;
    background: var(--wall);
  }

  .shot img {
    width: 100%;
    aspect-ratio: 16 / 9;
    object-fit: cover;
    object-position: top;
    transition: transform 0.4s ease-out;
  }

  a.shot:hover img {
    transform: scale(1.025);
  }

  .shot + div {
    padding-top: 20px;
  }

  h3 {
    font: 400 clamp(1.3rem, 2.3vw, 1.75rem) / 1.12 var(--display);
  }

  .about {
    margin-top: 10px;
    max-width: 58ch;
  }

  .tech {
    margin-top: 10px;
    color: var(--ink-soft);
    font-size: 0.95rem;
  }

  .visit {
    display: inline-block;
    margin-top: 12px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .visit:hover {
    color: var(--red);
  }

  .gone {
    display: inline-block;
    margin-top: 12px;
    color: var(--ink-soft);
    font-size: 0.95rem;
  }

  .others {
    margin-top: clamp(56px, 8vw, 96px);
    border-top: 2px solid var(--ink);
  }

  .others article {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
    gap: 8px clamp(24px, 4vw, 56px);
    padding: 26px 0;
    border-bottom: 2px solid var(--ink);
  }

  .others .where {
    margin-top: 6px;
    color: var(--ink-soft);
    font-size: 0.95rem;
  }

  .others .about {
    margin-top: 0;
  }

  article {
    scroll-margin-top: 96px;
  }

  article:target h3 {
    background: var(--yellow);
    box-shadow: 0 0 0 8px var(--yellow);
  }

  @media (max-width: 760px) {
    .featured,
    .featured article:first-child,
    .others article {
      grid-template-columns: minmax(0, 1fr);
    }

    .featured article:first-child {
      gap: 0;
    }
  }
`;

const Visit = ({ url }) =>
  url ? (
    <a className="visit" href={url} target="_blank" rel="noopener noreferrer">
      {hostOf(url)}
    </a>
  ) : (
    <span className="gone">No longer online</span>
  );

Visit.propTypes = { url: PropTypes.string };
Visit.defaultProps = { url: '' };

const Work = () => {
  const { featured, others } = useWork();
  return (
    <Section id="projects">
      <div className="inner">
        <h2>What I&rsquo;ve delivered</h2>
        <div className="featured">
          {featured.map(({ key, title, description, tech, url, image }) => (
            <article id={key} key={key}>
              {image &&
                (url ? (
                  <a className="shot" href={url} target="_blank" rel="noopener noreferrer">
                    <img src={image} alt={`${title} website`} loading="lazy" />
                  </a>
                ) : (
                  <div className="shot">
                    <img src={image} alt={`${title} website`} loading="lazy" />
                  </div>
                ))}
              <div>
                <h3>{title}</h3>
                <p className="about">{description}</p>
                <p className="tech">{(tech || []).join(', ')}</p>
                <Visit url={url} />
              </div>
            </article>
          ))}
        </div>
        <div className="others">
          {others.map(({ key, title, description, tech, url, company, year }) => (
            <article id={key} key={key}>
              <div>
                <h3>{title}</h3>
                <p className="where">{[company, year].filter(Boolean).join(', ')}</p>
              </div>
              <div>
                <p className="about">{description}</p>
                <p className="tech">{(tech || []).join(', ')}</p>
                <Visit url={url} />
              </div>
            </article>
          ))}
        </div>
      </div>
    </Section>
  );
};

export default Work;
