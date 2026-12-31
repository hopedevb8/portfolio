import { useEffect } from 'react';
import { navigate } from 'gatsby';

// The full project list now lives on the homepage; old links still work.
const ArchivePage = () => {
  useEffect(() => {
    navigate('/#projects', { replace: true });
  }, []);
  return null;
};

export default ArchivePage;
