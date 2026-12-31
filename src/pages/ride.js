import { useEffect } from 'react';
import { navigate } from 'gatsby';

// The game is the homepage now; old links still work.
const RidePage = () => {
  useEffect(() => {
    navigate(`/${window.location.hash}`, { replace: true });
  }, []);
  return null;
};

export default RidePage;
