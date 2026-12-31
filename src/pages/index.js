import React from 'react';
import ProfileLayout from '../components/profile/ProfileLayout';
import Hero from '../components/profile/Hero';
import Work from '../components/profile/Work';
import Road from '../components/profile/Road';
import About from '../components/profile/About';
import Contact from '../components/profile/Contact';

const IndexPage = () => (
  <ProfileLayout>
    <Hero />
    <Work />
    <Road />
    <About />
    <Contact />
  </ProfileLayout>
);

export default IndexPage;
