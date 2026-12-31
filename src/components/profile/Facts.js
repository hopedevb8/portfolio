import React from 'react';
import PropTypes from 'prop-types';
import { hostOf } from './data';

/** Who a project was for, what it was built with and where to see it. */
const Facts = ({ project, link }) => {
  const { company, year, tech, url } = project;
  const rows = [
    ['Worked at', [company, year].filter(Boolean).join(', ')],
    ['Built with', (tech || []).join(', ')],
    [
      'Website',
      url ? (
        link && (
          <a href={url} target="_blank" rel="noopener noreferrer">
            {hostOf(url)}
          </a>
        )
      ) : (
        <span className="offline">Taken offline since</span>
      ),
    ],
  ];
  return (
    <dl className="facts">
      {rows
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <React.Fragment key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </React.Fragment>
        ))}
    </dl>
  );
};
Facts.propTypes = {
  project: PropTypes.object.isRequired,
  link: PropTypes.bool,
};
Facts.defaultProps = { link: true };

export default Facts;
