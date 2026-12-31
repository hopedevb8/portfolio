import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'gatsby';
import { usePortfolio } from '../../context/portfolio';
import { useRoad, useWork } from '../profile/data';
import Panel from './Panel';
import TownMap from './TownMap';
import Touch from './Touch';
import { Hud, Intro, Stage } from './styles';

const read = (key, fallback) => {
  try {
    return JSON.parse(window.localStorage.getItem(key)) || fallback;
  } catch (error) {
    return fallback;
  }
};
const save = (key, value) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // Private windows may refuse; the ride just won't be remembered
  }
};
const list = value => (Array.isArray(value) ? value : []);
const clock = time => `${Math.floor(time / 60)}:${(time % 60).toFixed(1).padStart(4, '0')}`;

// Each sky, the one the button changes to, and its icon
const SKIES = {
  day: [
    'sunset',
    'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  ],
  sunset: [
    'night',
    'M3 17h18M6 21h12M7 17a5 5 0 0 1 10 0M12 5v3M4.5 9.5l1.8 1.8M19.5 9.5l-1.8 1.8',
  ],
  night: ['rain', 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z'],
  rain: [
    'day',
    'M7 14a4 4 0 0 1 .4-8 5.5 5.5 0 0 1 10.4 1.6A3.3 3.3 0 0 1 17.5 14H7ZM8 17l-1 3M12.5 17l-1 3M17 17l-1 3',
  ],
};

const ACTIONS = {
  job: 'Read the milestone',
  about: 'Stop for coffee',
  skills: 'Look at the boats',
  contact: 'Write to me',
  race: 'Race to the mountain top',
  bowling: 'Set the pins up',
  lantern: 'Let the lanterns go',
  bell: 'Ring the bell',
};

const Ride = () => {
  const { portfolio } = usePortfolio();
  const { all } = useWork();
  const jobs = useRoad();
  const latest = useRef(null);
  latest.current = {
    name: portfolio.profile?.name || '',
    role: portfolio.profile?.role || '',
    projects: all.slice(0, 12),
    jobs,
    skills: portfolio.about?.skills || [],
  };

  const canvas = useRef(null);
  const world = useRef(null);
  const [data, setData] = useState(null); // what the town was built from
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [near, setNear] = useState(null);
  const [open, setOpen] = useState(null);
  const [map, setMap] = useState(false);
  const [delivered, setDelivered] = useState([]);
  const [sky, setSky] = useState('day');
  const [treats, setTreats] = useState([]);
  const [race, setRace] = useState(null);
  const [sound, setSound] = useState(true);
  const [touch, setTouch] = useState(false);
  const [help, setHelp] = useState(true);
  const [note, setNote] = useState('');
  const noteTimer = useRef(0);

  const say = useCallback(text => {
    clearTimeout(noteTimer.current);
    setNote(text);
    noteTimer.current = setTimeout(() => setNote(''), 3200);
  }, []);

  useEffect(() => {
    let gone = false;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    setTouch(coarse);
    const start = async () => {
      try {
        // Give the CMS a moment to answer, so the houses carry its latest projects
        const [{ createWorld }] = await Promise.all([
          import('../../world'),
          new Promise(resolve => setTimeout(resolve, 700)),
        ]);
        if (gone) {
          return;
        }
        const snapshot = latest.current;
        const keys = snapshot.projects.map(project => project.key);
        const saved = list(read('ride-delivered')).filter(key => keys.includes(key));
        const made = await createWorld({
          canvas: canvas.current,
          data: snapshot,
          delivered: saved,
          treats: list(read('ride-treats')),
          small: coarse || window.innerWidth < 760,
          reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          on: {
            near: setNear,
            open: place => {
              setOpen(place);
              setHelp(false);
            },
            deliver: (key, keysDone) => {
              setDelivered(keysDone);
              save('ride-delivered', keysDone);
              if (keysDone.length === keys.length) {
                say('That was the last parcel. Every project delivered.');
              }
            },
            splash: () => say('Into the river. Back on the road in a second.'),
            goal: () => say('Goal!'),
            train: () => say('The train does not stop for parcels.'),
            pins: (hit, all) =>
              say(hit === all ? 'Strike! All ten down.' : `${hit} of ${all} pins down.`),
            treat: (ids, all) => {
              setTreats(ids);
              save('ride-treats', ids);
              say(
                ids.length === all
                  ? 'You found every bánh mì in town.'
                  : `Bánh mì found: ${ids.length} of ${all}.`,
              );
            },
            race: setRace,
            finish: time => {
              const best = read('ride-best', 0);
              if (!best || time < best) {
                save('ride-best', time);
              }
              say(
                best && time >= best
                  ? `Heaven’s Gate in ${clock(time)}. Your best is ${clock(best)}.`
                  : `Heaven’s Gate in ${clock(time)}. A new best!`,
              );
            },
            act: place => {
              setHelp(false);
              if (place.type === 'race') {
                say('Follow the yellow arches to the top.');
              }
            },
          },
        });
        if (gone) {
          made.dispose();
          return;
        }
        world.current = made;
        if (window.location.hash === '#debug') {
          window.ride = made;
        }
        setDelivered(saved);
        setSky(made.sky());
        setTreats(list(read('ride-treats')));
        setData(snapshot);
      } catch (error) {
        console.error(error);
        setFailed(true);
      }
    };
    start();
    return () => {
      gone = true;
      clearTimeout(noteTimer.current);
      if (world.current) {
        world.current.dispose();
        world.current = null;
      }
    };
  }, [say]);

  useEffect(() => {
    if (world.current) {
      world.current.setPanel(Boolean(open));
    }
  }, [open]);

  // Riding away from a place closes its panel
  useEffect(() => {
    if (open && (!near || near.id !== open.id)) {
      setOpen(null);
    }
  }, [near, open]);

  useEffect(() => {
    const onKey = event => {
      if (event.key === 'Escape') {
        setOpen(null);
        setMap(false);
      } else if (event.code === 'KeyM' && playing && !event.metaKey && !event.ctrlKey) {
        setMap(value => !value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playing]);

  useEffect(() => {
    if (!playing) {
      return undefined;
    }
    const timer = setTimeout(() => setHelp(false), 14000);
    return () => clearTimeout(timer);
  }, [playing]);

  const ride = () => {
    world.current.start(sound);
    setPlaying(true);
    if (document.activeElement) {
      document.activeElement.blur();
    }
  };
  const [nextSky] = SKIES[sky];
  const changeSky = event => {
    world.current.setSky(nextSky);
    setSky(nextSky);
    event.currentTarget.blur();
  };
  const toggleSound = event => {
    world.current.setSound(!sound);
    setSound(!sound);
    event.currentTarget.blur();
  };
  const pick = place => {
    world.current.goTo(place.id);
    setMap(false);
  };
  const again = () => {
    world.current.reload();
    setDelivered([]);
    save('ride-delivered', []);
    setOpen(null);
  };

  const ready = Boolean(data);
  const total = data ? data.projects.length : 0;
  const label = place => {
    if (place.type !== 'project') {
      return ACTIONS[place.type];
    }
    return delivered.includes(place.id) ? `Open ${place.title}` : `Deliver to ${place.title}`;
  };

  return (
    <Stage className={ready ? 'ready' : ''}>
      <canvas className="world" ref={canvas} aria-hidden="true" />

      {!playing && (
        <Intro>
          <h1>{portfolio.profile?.name}</h1>
          {failed ? (
            <p>
              This page draws a 3D town, and your browser couldn’t start it. Everything in it is on
              my profile too.
            </p>
          ) : (
            <p>
              I’m a {String(portfolio.profile?.role || '').toLowerCase()} in Vietnam. Every parcel
              on this bike is a project I worked on. Ride into town and deliver them.
            </p>
          )}
          <div className="go">
            {!failed && (
              <button className="ride" type="button" onClick={ride} disabled={!ready}>
                {ready ? 'Start riding' : 'Loading the town'}
              </button>
            )}
            <Link className="plain" to="/profile/">
              View my profile
            </Link>
          </div>
        </Intro>
      )}

      {playing && (
        <Hud className={touch ? 'touch' : ''}>
          <div className="plate" aria-live="polite">
            <b>
              {delivered.length}/{total}
            </b>
            <span>delivered</span>
            {treats.length > 0 && (
              <i>
                {treats.length}/{world.current.treats} bánh mì
              </i>
            )}
          </div>
          {delivered.length === total && total > 0 && (
            <button className="tool again" type="button" onClick={again}>
              Load up again
            </button>
          )}
          <div className="tools">
            <button className="tool" type="button" onClick={() => setMap(true)}>
              Map
            </button>
            <button
              className="tool icon"
              type="button"
              onClick={changeSky}
              aria-label={`Change to ${nextSky}`}
              title={`Change to ${nextSky}`}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={SKIES[sky][1]} />
              </svg>
            </button>
            <button
              className="tool icon"
              type="button"
              onClick={toggleSound}
              aria-label={sound ? 'Turn sound off' : 'Turn sound on'}
              title={sound ? 'Turn sound off' : 'Turn sound on'}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" />
                {sound ? (
                  <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />
                ) : (
                  <path d="m16 9.5 5 5M21 9.5l-5 5" />
                )}
              </svg>
            </button>
            <Link className="tool" to="/profile/">
              Profile
            </Link>
          </div>

          {race && (
            <div className="race">
              <b>{clock(race.time)}</b>
              <span>
                Arch {race.gate + 1} of {race.gates}
              </span>
            </div>
          )}
          {note && (
            <p className="note" role="status">
              {note}
            </p>
          )}
          {help && !touch && (
            <dl className="keys">
              <dt>W A S D or arrows</dt>
              <dd>Ride</dd>
              <dt>Shift</dt>
              <dd>Boost</dd>
              <dt>Space</dt>
              <dd>Brake and slide</dd>
              <dt>H</dt>
              <dd>Horn</dd>
              <dt>R</dt>
              <dd>Back to the gate</dd>
            </dl>
          )}
          {near && !race && !open && !map && (
            <button className="prompt" type="button" onClick={() => world.current.interact()}>
              {!touch && <kbd>Enter</kbd>}
              {label(near)}
            </button>
          )}
          {touch && world.current && <Touch world={world.current} />}
        </Hud>
      )}

      {open && data && (
        <Panel place={open} data={data} portfolio={portfolio} onClose={() => setOpen(null)} />
      )}
      {map && world.current && (
        <TownMap
          world={world.current}
          delivered={delivered}
          onPick={pick}
          onClose={() => setMap(false)}
        />
      )}
    </Stage>
  );
};

export default Ride;
