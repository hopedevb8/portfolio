import React from 'react';
import '@fontsource/bungee/400.css';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/600.css';
import { Head } from '@components';
import { PortfolioProvider } from '../context/portfolio';
import ProfileStyle from '../components/profile/styles';
import Ride from '../components/ride/Ride';

const RidePage = () => (
  <PortfolioProvider>
    <Head
      title="Ride"
      description="Ride a loaded motorbike through a small Vietnamese river town and deliver my projects."
    />
    <ProfileStyle />
    <Ride />
  </PortfolioProvider>
);

export default RidePage;
