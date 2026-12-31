import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { MapSheet } from './styles';

const TownMap = ({ world, delivered, onPick, onClose }) => {
  const canvas = useRef(null);
  const card = useRef(null);
  const you = world.where();

  useEffect(() => {
    world.drawMap(canvas.current);
    card.current.focus();
  }, [world]);

  const group = (title, types) => (
    <section>
      <h3>{title}</h3>
      <ul>
        {world.places
          .filter(place => types.includes(place.type))
          .sort((a, b) => types.indexOf(a.type) - types.indexOf(b.type))
          .map(place => (
            <li key={place.id}>
              <button type="button" onClick={() => onPick(place)}>
                {place.title}
                {delivered.includes(place.id) && <span>Delivered</span>}
              </button>
            </li>
          ))}
      </ul>
    </section>
  );

  return (
    <MapSheet onClick={event => event.target === event.currentTarget && onClose()}>
      <div
        className="card"
        ref={card}
        tabIndex={-1}
        role="dialog"
        aria-label="Map"
        aria-modal="true">
        <div className="head">
          <h2>Jump to</h2>
          <button className="close" type="button" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="fold">
          <div className="chart">
            <canvas ref={canvas} aria-hidden="true" />
            <i
              className="you"
              style={{
                left: `${you.u * 100}%`,
                top: `${you.v * 100}%`,
                transform: `rotate(${Math.PI - you.h}rad)`,
              }}
            />
          </div>
          {group('Things to do', ['race', 'bowling', 'lantern', 'bell', 'summit', 'view', 'pitch'])}
        </div>
        <div>
          {group('Projects', ['project'])}
          {group('About me', ['about', 'job', 'skills', 'contact'])}
        </div>
      </div>
    </MapSheet>
  );
};
TownMap.propTypes = {
  world: PropTypes.object.isRequired,
  delivered: PropTypes.arrayOf(PropTypes.string).isRequired,
  onPick: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default TownMap;
