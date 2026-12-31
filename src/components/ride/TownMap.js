import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { MapSheet } from './styles';

const WORLD_W = 200;
const WORLD_D = 144;

const TownMap = ({ world, delivered, onPick, onClose }) => {
  const canvas = useRef(null);
  const card = useRef(null);
  const you = world.where();

  useEffect(() => {
    world.drawMap(canvas.current);
    card.current.focus();
  }, [world]);

  const order = ['project', 'job', 'about', 'skills', 'contact', 'pitch'];
  const places = [...world.places].sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));

  return (
    <MapSheet onClick={event => event.target === event.currentTarget && onClose()}>
      <div
        className="card"
        ref={card}
        tabIndex={-1}
        role="dialog"
        aria-label="Map"
        aria-modal="true">
        <div className="chart">
          <canvas ref={canvas} aria-hidden="true" />
          <i
            className="you"
            style={{
              left: `${(you.x / WORLD_W + 0.5) * 100}%`,
              top: `${(you.z / WORLD_D + 0.5) * 100}%`,
              transform: `rotate(${Math.PI - you.h}rad)`,
            }}
          />
        </div>
        <div className="side">
          <div className="head">
            <h2>Jump to</h2>
            <button className="close" type="button" onClick={onClose}>
              Close
            </button>
          </div>
          <ul>
            {places.map(place => (
              <li key={place.id}>
                <button type="button" onClick={() => onPick(place)}>
                  {place.title}
                  {delivered.includes(place.id) && <span>Delivered</span>}
                </button>
              </li>
            ))}
          </ul>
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
