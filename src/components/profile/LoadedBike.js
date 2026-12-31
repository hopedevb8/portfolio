import React from 'react';
import PropTypes from 'prop-types';
import styled, { keyframes } from 'styled-components';

const ROW = 38;
const RACK_Y = 446;
const CENTER = 404;
const FILLS = ['#dba968', '#e6bb80', '#cf9852'];
// Offsets are fixed so the pile looks careless but never changes between visits
const SHIFT = [0, 5, -7, 4, -3, 9, -5, 3, -9, 6, -2, 7];
const EXTRA = [34, 14, 26, 8, 30, 18, 6, 28, 12, 22, 10, 16];

const settle = keyframes`
  0% { transform: rotate(0deg); }
  22% { transform: rotate(-1.6deg); }
  48% { transform: rotate(1.1deg); }
  72% { transform: rotate(-0.5deg); }
  100% { transform: rotate(0deg); }
`;

const Svg = styled.svg`
  width: 100%;
  height: auto;
  overflow: visible;

  .pile {
    transform-box: view-box;
    transform-origin: ${CENTER}px ${RACK_Y}px;
    animation: ${settle} 1.5s ease-out 0.35s both;
  }

  a {
    cursor: pointer;
    outline: none;
  }

  .parcel {
    transition: transform 0.18s ease-out;
  }

  a:hover .parcel,
  a:focus-visible .parcel {
    transform: translateX(-14px);
  }

  a:hover rect.box,
  a:focus-visible rect.box {
    fill: var(--yellow);
  }

  a:focus-visible rect.box {
    stroke: var(--red);
    stroke-width: 4;
  }

  text {
    font: 600 16px 'Be Vietnam Pro', system-ui, sans-serif;
    fill: #10192f;
  }

  .plate-text {
    font: 400 12px 'Bungee', sans-serif;
  }
`;

const Wheel = ({ x }) => (
  <g transform={`translate(${x} 556)`}>
    <circle r="54" fill="#10192f" />
    <circle r="41" fill="#c9e6dc" />
    <circle r="41" fill="none" stroke="#dfe6ea" strokeWidth="5" />
    <g stroke="#8c98a8" strokeWidth="1.6">
      {[0, 20, 40, 60, 80, 100, 120, 140, 160].map(a => (
        <line key={a} x1="-40" x2="40" transform={`rotate(${a})`} />
      ))}
    </g>
    <circle r="13" fill="#8c98a8" />
    <circle r="5" fill="#10192f" />
  </g>
);

Wheel.propTypes = { x: PropTypes.number.isRequired };

/** The projects, stacked on the back of a step-through motorbike. Each parcel links to its project. */
const LoadedBike = ({ parcels }) => {
  const stack = parcels.slice(0, 11);
  return (
    <Svg viewBox="40 0 520 612" role="group" aria-label="A motorbike stacked with my projects">
      {/* rear wheel, fender, exhaust */}
      <Wheel x={404} />
      <Wheel x={128} />
      <path d="M338 548 A 68 68 0 0 1 468 532 L 455 536 A 56 56 0 0 0 350 550 Z" fill="#2fb9aa" />
      <path
        d="M262 578 L 330 580 L 470 566"
        fill="none"
        stroke="#dfe6ea"
        strokeWidth="13"
        strokeLinecap="round"
      />
      <path
        d="M372 577 L 470 566"
        fill="none"
        stroke="#a9b4c0"
        strokeWidth="17"
        strokeLinecap="round"
      />

      {/* engine and swing arm */}
      <path d="M300 548 L 404 556" stroke="#4b566b" strokeWidth="15" strokeLinecap="round" />
      <path d="M232 520 h74 q12 0 12 12 v22 q0 18 -18 18 h-58 q-20 0 -20 -20 z" fill="#8c98a8" />
      <g stroke="#5f6b7d" strokeWidth="4">
        <path d="M222 530 h28 M221 540 h30 M222 550 h28" />
      </g>
      <circle cx="288" cy="548" r="17" fill="#c3ccd5" />
      <path d="M246 574 h-22" stroke="#10192f" strokeWidth="9" strokeLinecap="round" />

      {/* rack */}
      <path
        d="M330 452 H 478 M 346 452 L 372 498 M 462 452 L 444 500"
        fill="none"
        stroke="#10192f"
        strokeWidth="8"
        strokeLinecap="round"
      />

      {/* frame and body */}
      <path
        d="M176 420 C 186 486 206 512 246 514 C 268 514 274 500 282 480 L 446 474 C 466 474 474 484 468 500 C 452 508 432 510 414 512 C 386 516 362 530 346 548 L 262 540 C 206 536 172 506 160 430 Z"
        fill="#3fcfc0"
      />
      <path
        d="M284 492 C 330 486 400 486 452 486"
        fill="none"
        stroke="#fdf9ee"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M466 482 h14 q6 0 6 7 v8 q0 6 -6 6 h-16 z" fill="#cf3a24" />

      {/* seat */}
      <path
        d="M262 462 C 262 446 276 442 296 444 L 334 446 V 482 L 282 482 C 268 482 262 474 262 462 Z"
        fill="#10192f"
      />

      {/* front fork and fender */}
      <path d="M168 418 L 128 556" stroke="#4b566b" strokeWidth="14" strokeLinecap="round" />
      <path d="M66 546 A 64 64 0 0 1 188 530 L 176 536 A 52 52 0 0 0 79 549 Z" fill="#3fcfc0" />

      {/* leg shield */}
      <path
        d="M152 404 C 168 398 184 400 188 414 C 194 462 206 500 240 526 C 248 534 242 544 230 542 C 184 534 152 486 146 424 C 145 414 146 407 152 404 Z"
        fill="#fdf9ee"
      />
      <path
        d="M160 420 C 166 470 186 510 222 530"
        fill="none"
        stroke="#c9d3d0"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* headset, lamp, bars, mirror */}
      <path
        d="M136 372 C 150 356 186 356 194 376 L 190 408 C 176 414 154 414 142 408 Z"
        fill="#3fcfc0"
      />
      <circle cx="136" cy="389" r="19" fill="#dfe6ea" />
      <circle cx="132" cy="389" r="14" fill="#fbbc2a" />
      <path
        d="M176 368 C 196 356 212 358 226 366"
        fill="none"
        stroke="#dfe6ea"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path d="M204 361 L 230 367" stroke="#10192f" strokeWidth="12" strokeLinecap="round" />
      <path d="M182 364 L 176 322" stroke="#4b566b" strokeWidth="4" />
      <ellipse cx="175" cy="312" rx="13" ry="16" fill="#10192f" />
      <circle cx="152" cy="420" r="7" fill="#f59a2f" />

      {/* stand */}
      <path d="M306 568 L 326 608" stroke="#4b566b" strokeWidth="8" strokeLinecap="round" />

      <g className="pile">
        {stack.map((parcel, i) => {
          const label = parcel.title;
          const width = Math.min(280, Math.max(118, label.length * 9.2 + 46 + EXTRA[i] * 0.6));
          const x = CENTER - width / 2 + SHIFT[i];
          const y = RACK_Y - (i + 1) * ROW;
          return (
            <a key={parcel.key} href={`#${parcel.key}`} aria-label={label}>
              <g className="parcel">
                <rect
                  className="box"
                  x={x}
                  y={y}
                  width={width}
                  height={ROW - 1.5}
                  rx="3"
                  fill={FILLS[i % 3]}
                  stroke="#7c5426"
                  strokeWidth="1.5"
                />
                <path
                  d={`M${x + 9} ${y} v${ROW - 1.5} M${x + width - 9} ${y} v${ROW - 1.5}`}
                  stroke="#7c5426"
                  strokeOpacity="0.35"
                  strokeWidth="4"
                />
                <text x={x + width / 2} y={y + 24} textAnchor="middle">
                  {label}
                </text>
              </g>
            </a>
          );
        })}
      </g>
    </Svg>
  );
};

LoadedBike.propTypes = {
  parcels: PropTypes.arrayOf(PropTypes.shape({ key: PropTypes.string, title: PropTypes.string }))
    .isRequired,
};

export default LoadedBike;
