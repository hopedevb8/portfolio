import { useEffect } from 'react';
import { navigate } from 'gatsby';

// The full project list now lives on the profile; old links still work.
const ArchivePage = () => {
  useEffect(() => {
    navigate('/profile/#projects', { replace: true });
  }, []);
  return null;
};

export default ArchivePage;
