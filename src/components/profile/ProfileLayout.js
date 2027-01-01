import React from 'react';
import PropTypes from 'prop-types';
import { Link } from 'gatsby';
import styled from 'styled-components';
import '@fontsource/bungee/400.css';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import Head from '../head';
import { PortfolioProvider, usePortfolio } from '../../context/portfolio';
import ProfileStyle, { wrap } from './styles';

const Skip = styled.a`
  position: absolute;
  left: -999px;
  z-index: 20;
  padding: 12px 18px;
  background: var(--ink);
  color: var(--paper);

  &:focus {
    left: 12px;
    top: 12px;
  }
`;

const Bar = styled.header`
  position: sticky;
  top: 0;
  z-index: 10;
  background: var(--wall);

  nav {
    ${wrap};
    display: flex;
    align-items: center;
    gap: clamp(14px, 2.6vw, 34px);
    min-height: 72px;
  }

  ul {
    display: flex;
    gap: clamp(14px, 2.6vw, 34px);
    margin-left: auto;
  }

  a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    font-weight: 600;
    text-decoration: none;
  }

  a:not(.plate):hover {
    text-decoration: underline;
  }

  /* A Vietnamese motorbike plate */
  .plate {
    min-height: 44px;
    padding: 0 14px;
    border: 3px solid #fff;
    border-radius: 7px;
    background: #fff;
    box-shadow: inset 0 0 0 1.5px var(--ink);
    font: 400 1.05rem/1 var(--display);
    white-space: nowrap;
  }

  @media (max-width: 640px) {
    nav {
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0 16px;
      padding-block: 8px 2px;
    }

    ul {
      order: 3;
      width: 100%;
      margin: 0;
      justify-content: space-between;
      font-size: 0.95rem;
    }
  }

  @media print {
    display: none;
  }
`;

const Main = styled.main`
  min-height: calc(100vh - 160px);
  background: var(--wall);

  @media print {
    min-height: 0;
    background: none;
  }
`;

const Foot = styled.footer`
  background: var(--ink);
  color: var(--paper);

  div {
    ${wrap};
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 6px 32px;
    padding-block: 26px;
    font-size: 0.95rem;
  }

  @media print {
    display: none;
  }
`;

// The CMS stores section links as they were when this page was the homepage
const here = url => url.replace(/^\/#/, '/profile/#');

const Nav = () => {
  const { portfolio } = usePortfolio();
  const { name, navLinks = [] } = portfolio.profile || {};
  return (
    <Bar>
      <nav aria-label="Main">
        <Link className="plate" to="/profile/">
          {name}
        </Link>
        <ul>
          {navLinks.map(link => (
            <li key={link.url}>
              <Link to={here(link.url)}>{link.name}</Link>
            </li>
          ))}
        </ul>
        <Link to="/cv/">CV</Link>
        <Link to="/">Play</Link>
      </nav>
    </Bar>
  );
};

const Footer = () => {
  const { portfolio } = usePortfolio();
  const { name, location, email } = portfolio.profile || {};
  return (
    <Foot>
      <div>
        <span>
          {name}, {location}
        </span>
        <a href={`mailto:${email}`}>{email}</a>
      </div>
    </Foot>
  );
};

const ProfileLayout = ({ title, description, hidden, isProfile, children }) => (
  <PortfolioProvider>
    <Head title={title} description={description} hidden={hidden} isProfile={isProfile} />
    <ProfileStyle />
    <Skip href="#content">Skip to content</Skip>
    <Nav />
    <Main id="content">{children}</Main>
    <Footer />
  </PortfolioProvider>
);

ProfileLayout.propTypes = {
  title: PropTypes.string,
  description: PropTypes.string,
  hidden: PropTypes.bool,
  isProfile: PropTypes.bool,
  children: PropTypes.node.isRequired,
};

ProfileLayout.defaultProps = {
  title: null,
  description: null,
  hidden: false,
  isProfile: false,
};

export default ProfileLayout;
