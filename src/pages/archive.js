import React, { useEffect } from 'react';
import { navigate } from 'gatsby';
import Head from '../components/head';

// The full project list now lives on the profile; old links still work.
const ArchivePage = () => {
  useEffect(() => {
    navigate('/profile/#projects', { replace: true });
  }, []);
  return <Head title="Projects | Dinh Hop" hidden />;
};

export default ArchivePage;
