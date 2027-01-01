import React, { useEffect } from 'react';
import { navigate } from 'gatsby';
import '@fontsource/bungee/400.css';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import Head from '../components/head';
import { PortfolioProvider } from '../context/portfolio';
import ProfileStyle from '../components/profile/styles';
import Ride from '../components/ride/Ride';

// Sections that used to be on this page and may still be linked to
const MOVED = ['#projects', '#jobs', '#about', '#contact'];

/** The game is the front door. Everything to read is on /profile/. */
const IndexPage = () => {
  useEffect(() => {
    const { hash } = window.location;
    if (MOVED.includes(hash)) {
      navigate(`/profile/${hash}`, { replace: true });
    }
  }, []);

  return (
    <PortfolioProvider>
      <Head description="Ride a motorbike through a small Vietnamese town in 3D and see the work of Dinh Hop, a frontend developer: Shopify stores, Next.js dashboards, React apps." />
      <ProfileStyle />
      <Ride />
    </PortfolioProvider>
  );
};

export default IndexPage;
