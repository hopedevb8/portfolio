import React from 'react';
import PropTypes from 'prop-types';

export const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);
Icon.propTypes = { d: PropTypes.string.isRequired };

export const Cross = () => <Icon d="M6 6l12 12M18 6 6 18" />;

export const Tick = () => (
  <svg viewBox="0 0 24 24" role="img" aria-label="Delivered">
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
