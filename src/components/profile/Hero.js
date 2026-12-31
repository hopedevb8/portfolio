import React from 'react';
import styled from 'styled-components';
import { Link } from 'gatsby';
import { usePortfolio } from '../../context/portfolio';
import LoadedBike from './LoadedBike';
import { useWork } from './data';
import { button, solidButton, wrap } from './styles';

const Section = styled.section`
  position: relative;

  /* the street the bike is parked on */
  &::after {
    content: '';
    position: absolute;
    inset: auto 0 0;
    height: 64px;
    background: linear-gradient(var(--paper) 0 7px, transparent 0),
      repeating-linear-gradient(90deg, var(--yellow) 0 46px, transparent 0 92px) 0 36px / 100% 5px
        no-repeat,
      var(--road);
  }

  .inner {
    ${wrap};
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 0.92fr);
    align-items: center;
    gap: clamp(16px, 4vw, 56px);
    padding-bottom: 50px;
  }

  .words {
    padding-bottom: 40px;
  }

  .hello {
    font-size: 1.25rem;
  }

  h1 {
    margin: 4px 0 16px;
    font: 400 clamp(3.6rem, 10.4vw, 9rem) / 0.88 var(--display);
  }

  .line {
    margin-bottom: 14px;
    font-size: clamp(1.25rem, 2vw, 1.6rem);
    font-weight: 700;
    line-height: 1.25;
    letter-spacing: -0.01em;
  }

  .intro {
    max-width: 34em;
    font-size: 1.125rem;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 28px;
  }

  .mail {
    ${solidButton};
  }

  .cv {
    ${button};
  }

  .ride {
    ${button};
    border-color: var(--yellow);
    background: var(--yellow);
  }

  .bike {
    width: min(100%, calc((100vh - 130px) * 0.85));
    min-width: min(100%, 420px);
    justify-self: end;
  }

  @media (max-width: 860px) {
    .inner {
      grid-template-columns: minmax(0, 1fr);
      gap: 12px;
    }

    .words {
      padding: 20px 0 8px;
    }

    .bike {
      width: min(100%, 460px);
      min-width: 0;
      justify-self: center;
    }
  }
`;

const Hero = () => {
  const { portfolio } = usePortfolio();
  const { all } = useWork();
  const hero = portfolio.hero || {};
  // One word per line, so the name reads as a shop sign
  const name = String(portfolio.profile?.name || '').split(' ');

  return (
    <Section>
      <div className="inner">
        <div className="words">
          <p className="hello">{hero.greeting}</p>
          <h1>
            {name.map((word, i) => (
              <React.Fragment key={word}>
                {i > 0 && ' '}
                {i > 0 && <br />}
                {word}
              </React.Fragment>
            ))}
          </h1>
          <p className="line">{hero.subheadline}</p>
          <p className="intro">
            {hero.description} Each parcel on the bike is one of my projects, so pick one to jump to
            it.
          </p>
          <div className="actions">
            <a className="mail" href={`mailto:${portfolio.profile?.email}`}>
              {hero.ctaLabel}
            </a>
            <Link className="cv" to="/cv/">
              Read my CV
            </Link>
            <Link className="ride" to="/">
              Ride this bike
            </Link>
          </div>
        </div>
        <div className="bike">
          <LoadedBike parcels={all} />
        </div>
      </div>
    </Section>
  );
};

export default Hero;
