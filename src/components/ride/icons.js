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

/** The yellow triangle with a red edge from the roadside. */
export const Warning = () => (
  <svg className="sign" viewBox="0 0 28 25" aria-hidden="true">
    <path d="M14 2.2 25.8 22.6H2.2Z" fill="#ffc62e" stroke="#d8232a" strokeWidth="3.4" />
    <path d="M14 9.2v6.2M14 18.6v.6" stroke="#101a2f" strokeWidth="2.6" />
  </svg>
);
