import React from 'react';
import { StaticImage } from 'gatsby-plugin-image';
import styled from 'styled-components';
import { usePortfolio } from '../../context/portfolio';
import { wrap } from './styles';

const Section = styled.section`
  background: var(--sign);
  color: #fff;

  .inner {
    ${wrap};
    display: grid;
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
    gap: clamp(28px, 6vw, 88px);
    align-items: center;
    padding-block: clamp(64px, 9vw, 120px);
  }

  .photo {
    border: 8px solid #fff;
    border-radius: 8px;
    overflow: hidden;
  }

  .text p {
    max-width: 60ch;
    margin-top: 16px;
    font-size: 1.125rem;
  }

  .skills {
    margin-top: 32px;
  }

  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 0 24px;
    margin-top: 10px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.4);
  }

  li {
    padding: 9px 0;
    border-top: 1px solid rgba(255, 255, 255, 0.4);
    font-weight: 600;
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
            {(about.skills || []).map(skill => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
};

export default About;
