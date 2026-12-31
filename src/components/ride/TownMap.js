import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { MapSheet } from './styles';
import { Cross, Tick } from './icons';

// The order here is the order of the numbers; projects come first, so they match their houses
const GROUPS = [
  ['project', 'Projects', ['project']],
  ['sight', 'Around Vietnam', ['landmark']],
  ['me', 'About me', ['job', 'about', 'skills', 'contact']],
  ['play', 'Things to do', ['race', 'bowling', 'lantern', 'bell', 'summit', 'view', 'pitch']],
];

// Neighbours on the same street would cover each other, so nudge them apart
const GAP = 0.043;
const spread = (pins, ratio) => {
  for (let round = 0; round < 120; round++) {
    pins.forEach((a, i) =>
      pins.slice(i + 1).forEach(b => {
        const dx = b.u - a.u || 0.001;
        const dy = (b.v - a.v) * ratio;
        const distance = Math.hypot(dx, dy);
        if (distance < GAP) {
          const push = (GAP - distance) / 2 / distance;
          a.u -= dx * push;
          b.u += dx * push;
          a.v -= (dy * push) / ratio;
          b.v += (dy * push) / ratio;
        }
      }),
    );
    pins.forEach(pin => {
      pin.v = Math.min(pin.v, 0.97);
    });
  }
  return pins;
};

const TownMap = ({ world, delivered, onPick, onClose }) => {
  const canvas = useRef(null);
  const card = useRef(null);
  const [hot, setHot] = useState(null);
  const you = world.where();

  useEffect(() => {
    world.drawMap(canvas.current);
    card.current.focus();
  }, [world]);

  let number = 0;
  const groups = GROUPS.map(([key, title, types]) => ({
    key,
    title,
    places: world.places
      .filter(place => types.includes(place.type))
      .sort((a, b) => types.indexOf(a.type) - types.indexOf(b.type))
      .map(place => {
        number += 1;
        return { ...place, number, ...world.spot(place) };
      }),
  }));
  spread(
    groups.flatMap(group => group.places),
    world.mapRatio,
  );
  const point = id => ({
    onMouseEnter: () => setHot(id),
    onMouseLeave: () => setHot(null),
  });

  return (
    <MapSheet onClick={event => event.target === event.currentTarget && onClose()}>
      <div
        className="card"
        ref={card}
        tabIndex={-1}
        role="dialog"
        aria-labelledby="map-title"
        aria-modal="true">
        <div className="head">
          <h2 id="map-title">Map</h2>
          <p>Pick a place to go straight there.</p>
          <button className="close" type="button" onClick={onClose} aria-label="Close">
            <Cross />
          </button>
        </div>
        <div className="chart" aria-hidden="true">
          <canvas ref={canvas} />
          {groups.map(group =>
            group.places.map(place => (
              <button
                key={place.id}
                type="button"
                tabIndex={-1}
                className={`pin ${group.key} ${hot === place.id ? 'hot' : ''}`}
                style={{ left: `${place.u * 100}%`, top: `${place.v * 100}%` }}
                title={place.title}
                onClick={() => onPick(place)}
                {...point(place.id)}>
                {place.number}
              </button>
            )),
          )}
          <i
            className="you"
            style={{
              left: `${you.u * 100}%`,
              top: `${you.v * 100}%`,
              transform: `rotate(${Math.PI - you.h}rad)`,
            }}
          />
        </div>
        {groups.map(group => (
          <section key={group.key} className={group.key}>
            <h3>{group.title}</h3>
            <ul>
              {group.places.map(place => (
                <li key={place.id} {...point(place.id)}>
                  <button
                    type="button"
                    className={hot === place.id ? 'hot' : ''}
                    onClick={() => onPick(place)}>
                    <b aria-hidden="true">{place.number}</b>
                    <span>{place.title}</span>
                    {delivered.includes(place.id) && (
                      <em title="Delivered">
                        <Tick />
                      </em>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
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
