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
    font: 400 clamp(2.4rem, 7vw, 5rem) / 1 var(--display);
  }

  a {
    ${solidButton};
    margin-top: 10px;
  }
`;

const NotFoundPage = () => (
  <ProfileLayout title="Page not found">
    <Section>
      <h1>Wrong address</h1>
      <p>There&rsquo;s no page here. It may have moved, or the link has a typo.</p>
      <Link to="/">Go to the homepage</Link>
    </Section>
  </ProfileLayout>
);

export default NotFoundPage;
