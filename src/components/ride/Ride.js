import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'gatsby';
import { usePortfolio } from '../../context/portfolio';
import { useRoad, useWork } from '../profile/data';
import Panel from './Panel';
import TownMap from './TownMap';
import Touch from './Touch';
import { Hud, Intro, Stage } from './styles';

const STORE = 'ride-delivered';
const readDelivered = () => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORE));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return [];
  }
};
const saveDelivered = keys => {
  try {
    window.localStorage.setItem(STORE, JSON.stringify(keys));
  } catch (error) {
    // Private windows may refuse; the ride just won't be remembered
  }
};

const ACTIONS = {
  job: 'Read the milestone',
  about: 'Stop for coffee',
  skills: 'Look at the boats',
  contact: 'Write to me',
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
  const [night, setNight] = useState(false);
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
        const saved = readDelivered().filter(key => keys.includes(key));
        const made = await createWorld({
          canvas: canvas.current,
          data: snapshot,
          delivered: saved,
          small: coarse || window.innerWidth < 760,
          reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          on: {
            near: setNear,
            open: place => {
              setOpen(place);
              setHelp(false);
            },
            deliver: (key, list) => {
              setDelivered(list);
              saveDelivered(list);
              if (list.length === keys.length) {
                say('That was the last parcel. Every project delivered.');
              }
            },
            splash: () => say('Into the river. Back on the road in a second.'),
            goal: () => say('Goal!'),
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
        setNight(made.isNight());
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
  const toggleNight = event => {
    world.current.setNight(!night);
    setNight(!night);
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
    saveDelivered([]);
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
              the regular page too.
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
            <Link className="plain" to="/">
              See the regular page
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
              onClick={toggleNight}
              aria-label={night ? 'Switch to day' : 'Switch to night'}
              title={night ? 'Switch to day' : 'Switch to night'}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {night ? (
                  <path d="M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                ) : (
                  <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
                )}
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
            <Link className="tool" to="/">
              Exit
            </Link>
          </div>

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
          {near && !open && !map && (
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
