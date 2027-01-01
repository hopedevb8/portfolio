import React from 'react';
import ProfileLayout from '../components/profile/ProfileLayout';
import Hero from '../components/profile/Hero';
import Work from '../components/profile/Work';
import Road from '../components/profile/Road';
import About from '../components/profile/About';
import Contact from '../components/profile/Contact';

const ProfilePage = () => (
  <ProfileLayout
    title="Dinh Hop, Frontend Developer | Projects and Experience"
    description="Projects, jobs and skills of Dinh Hop, a frontend developer in Vietnam. Shopify, React and Next.js work for EVISU, Mothercare Hong Kong and 9Proxy."
    isProfile>
    <Hero />
    <Work />
    <Road />
    <About />
    <Contact />
  </ProfileLayout>
);

export default ProfilePage;
