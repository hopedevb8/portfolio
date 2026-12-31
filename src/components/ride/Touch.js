import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';

const REACH = 48;

const Touch = ({ world }) => {
  const base = useRef(null);
  const active = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const move = event => {
    if (active.current !== event.pointerId) {
      return;
    }
    const box = base.current.getBoundingClientRect();
    let x = (event.clientX - box.left - box.width / 2) / REACH;
    let y = (event.clientY - box.top - box.height / 2) / REACH;
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    setKnob({ x, y });
    world.setStick(length < 0.18 ? null : { x, y: -y });
  };
  const down = event => {
    active.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    move(event);
  };
  const up = () => {
    active.current = null;
    setKnob({ x: 0, y: 0 });
    world.setStick(null);
  };

  return (
    <>
      <div
        className="stick"
        ref={base}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        aria-hidden="true">
        <i style={{ transform: `translate(${knob.x * REACH}px, ${knob.y * REACH}px)` }} />
      </div>
      <button
        className="boost"
        type="button"
        onPointerDown={() => world.setBoost(true)}
        onPointerUp={() => world.setBoost(false)}
        onPointerCancel={() => world.setBoost(false)}
        onPointerLeave={() => world.setBoost(false)}
        onContextMenu={event => event.preventDefault()}>
        Boost
      </button>
    </>
  );
};
Touch.propTypes = { world: PropTypes.object.isRequired };

export default Touch;
