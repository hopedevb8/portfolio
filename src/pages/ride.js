import React, { useEffect } from 'react';
import { navigate } from 'gatsby';
import Head from '../components/head';

// The game is the homepage now; old links still work.
const RidePage = () => {
  useEffect(() => {
    navigate(`/${window.location.hash}`, { replace: true });
  }, []);
  return <Head title="Dinh Hop" hidden />;
};

export default RidePage;
