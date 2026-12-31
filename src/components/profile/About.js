import React from 'react';
import { StaticImage } from 'gatsby-plugin-image';
import styled from 'styled-components';
import { usePortfolio } from '../../context/portfolio';
import { wrap } from './styles';

// Painted shop-sign colours, each with text that stays readable on it
const SIGNS = [
  ['#cf3a24', '#fff'],
  ['#fbbc2a', '#10192f'],
  ['#146052', '#fff'],
  ['#5be2d4', '#10192f'],
  ['#10192f', '#fbbc2a'],
];

const Section = styled.section`
  background: var(--leaf);
  color: var(--paper);

  .inner {
    ${wrap};
    display: grid;
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
    gap: clamp(28px, 6vw, 88px);
    align-items: center;
    padding-block: clamp(64px, 9vw, 120px);
  }

  .photo {
    border: 10px solid var(--paper);
    border-radius: 6px;
    overflow: hidden;
  }

  .text p {
    max-width: 60ch;
    margin-top: 18px;
    font-size: 1.125rem;
  }

  .skills {
    margin-top: 36px;
    font-weight: 600;
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 14px;
  }

  li {
    padding: 9px 14px 8px;
    border: 2px solid var(--paper);
    border-radius: 4px;
    font: 400 1rem/1.2 var(--display);
  }

  @media (max-width: 760px) {
    .inner {
      grid-template-columns: minmax(0, 1fr);
    }

    .photo {
      max-width: 300px;
    }
  }
`;

const About = () => {
  const { portfolio } = usePortfolio();
  const about = portfolio.about || {};
  return (
    <Section id="about">
      <div className="inner">
        <StaticImage
          className="photo"
          src="../../images/me.JPG"
          width={520}
          quality={90}
          formats={['AUTO', 'WEBP']}
          alt="Dinh Hop, smiling, in glasses and a white shirt"
        />
        <div className="text">
          <h2>About me</h2>
          {(about.paragraphs || []).map(paragraph => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <h3 className="skills">{about.skillsIntro}</h3>
          <ul>
            {(about.skills || []).map((skill, i) => {
              const [background, color] = SIGNS[i % SIGNS.length];
              return (
                <li key={skill} style={{ background, color }}>
                  {skill}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Section>
  );
};

export default About;
