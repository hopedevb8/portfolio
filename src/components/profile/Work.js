import React from 'react';
import styled from 'styled-components';
import Facts from './Facts';
import { useWork } from './data';
import { factList, wrap } from './styles';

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
    border-radius: 8px;
    overflow: hidden;
    background: var(--wall);
    box-shadow: 0 0 0 1px var(--rule);
  }

  .shot img {
    width: 100%;
    aspect-ratio: 16 / 9;
    object-fit: cover;
    object-position: top;
    transition: transform 0.4s ease-out;
  }

  a.shot:hover img {
    transform: scale(1.02);
  }

  .shot + div {
    padding-top: 20px;
  }

  .featured h3 {
    font-size: clamp(1.35rem, 2vw, 1.65rem);
  }

  .about {
    margin-top: 8px;
    max-width: 60ch;
  }

  .facts {
    ${factList};
    margin-top: 16px;
  }

  .facts a:hover {
    color: var(--sign);
  }

  .offline {
    color: var(--ink-soft);
    font-weight: 400;
  }

  .others {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: clamp(36px, 5vw, 56px) clamp(24px, 4vw, 56px);
    margin-top: clamp(48px, 7vw, 80px);
    padding-top: clamp(36px, 5vw, 56px);
    border-top: 1px solid var(--rule);
  }

  /* Facts line up along the bottom of each row */
  .others article {
    display: flex;
    flex-direction: column;
  }

  .others .facts {
    margin-top: auto;
    padding-top: 16px;
  }

  article {
    scroll-margin-top: 96px;
  }

  article:target h3 {
    background: var(--yellow);
    box-shadow: 0 0 0 6px var(--yellow);
  }

  @media (max-width: 760px) {
    .featured,
    .featured article:first-child,
    .others {
      grid-template-columns: minmax(0, 1fr);
    }

    .featured article:first-child {
      gap: 0;
    }
  }
`;

const Work = () => {
  const { featured, others } = useWork();
  return (
    <Section id="projects">
      <div className="inner">
        <h2>Projects</h2>
        <div className="featured">
          {featured.map(({ key, title, description, url, image, ...rest }) => (
            <article id={key} key={key}>
              {image &&
                (url ? (
                  <a className="shot" href={url} target="_blank" rel="noopener noreferrer">
                    <img src={image} alt={`Home page of ${title}`} loading="lazy" />
                  </a>
                ) : (
                  <div className="shot">
                    <img src={image} alt={`Home page of ${title}`} loading="lazy" />
                  </div>
                ))}
              <div>
                <h3>{title}</h3>
                <p className="about">{description}</p>
                <Facts project={{ url, ...rest }} />
              </div>
            </article>
          ))}
        </div>
        <div className="others">
          {others.map(project => (
            <article id={project.key} key={project.key}>
              <h3>{project.title}</h3>
              <p className="about">{project.description}</p>
              <Facts project={project} />
            </article>
          ))}
        </div>
      </div>
    </Section>
  );
};

export default Work;
