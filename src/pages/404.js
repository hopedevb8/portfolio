import React from 'react';
import { Link } from 'gatsby';
import styled from 'styled-components';
import ProfileLayout from '../components/profile/ProfileLayout';
import { solidButton, wrap } from '../components/profile/styles';

const Section = styled.section`
  ${wrap};
  min-height: 72vh;
  display: grid;
  align-content: center;
  justify-items: start;
  gap: 18px;

  h1 {
    font: 700 clamp(2rem, 5vw, 3.2rem) / 1.1 var(--text);
    letter-spacing: -0.02em;
  }

  a {
    ${solidButton};
    margin-top: 10px;
  }
`;

const NotFoundPage = () => (
  <ProfileLayout
    title="Page not found | Dinh Hop"
    description="There is no page at this address."
    hidden>
    <Section>
      <h1>No house at this address</h1>
      <p>The page may have moved, or the link is mistyped.</p>
      <Link to="/">Back to the town</Link>
    </Section>
  </ProfileLayout>
);

export default NotFoundPage;
