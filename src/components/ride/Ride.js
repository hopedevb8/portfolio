import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'gatsby';
import { usePortfolio } from '../../context/portfolio';
import { useRoad, useWork } from '../profile/data';
import Panel from './Panel';
import TownMap from './TownMap';
import Touch from './Touch';
import { Icon, Warning } from './icons';
import { Hud, Intro, Stage } from './styles';

// The town is a large download, so it starts as soon as this file is read
const getWorld = () => import('../../world');
if (typeof window !== 'undefined') {
  getWorld().catch(() => {}); // a failure is dealt with where the town is started
}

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

// How far back the camera stays, what it's called, and the frame its icon draws round the bike
const VIEWS = [
  [1, 'Normal view', 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5'],
  [1.7, 'Wide view', 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5M12 9v6M9 12h6'],
  [2.25, 'Widest view', 'M10 10H5M10 10V5M14 10h5M14 10V5M10 14H5M10 14v5M14 14h5M14 14v5'],
];

// What Enter does at each kind of place
const ACTIONS = {
  job: 'Read this stone',
  about: 'Stop for a coffee',
  skills: 'Look at the boats',
  contact: 'Go in',
  race: 'Start the race',
  bowling: 'Set up the pins',
  lantern: 'Let the lanterns go',
  bell: 'Ring the bell',
  landmark: 'Read about it',
};

const KEYS = [
  [['W', 'A', 'S', 'D'], 'Ride (or arrow keys)'],
  [['Shift'], 'Go faster'],
  [['Space'], 'Brake'],
  [['V'], 'Wider view'],
  [['H'], 'Horn'],
  [['R'], 'Back to the gate'],
];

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
  const [playing, setPlaying] = useState(false); // from the first move on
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
  const [view, setView] = useState(0);
  const [note, setNote] = useState('');
  const [warning, setWarning] = useState(false);
  const noteTimer = useRef(0);

  const say = useCallback((text, time = 3200, warn = false) => {
    clearTimeout(noteTimer.current);
    setNote(text);
    setWarning(warn);
    noteTimer.current = setTimeout(() => setNote(''), time);
  }, []);

  useEffect(() => {
    let gone = false;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    setTouch(coarse);
    const start = async () => {
      try {
        // Give the CMS a moment to answer, so the houses carry its latest projects
        const answered = new Promise(resolve => setTimeout(resolve, 700));
        const { createWorld } = await getWorld();
        if (gone) {
          return;
        }
        let snapshot = null;
        let keys = [];
        const made = await createWorld({
          canvas: canvas.current,
          getData: async () => {
            await answered;
            snapshot = latest.current;
            keys = snapshot.projects.map(project => project.key);
            return snapshot;
          },
          delivered: list(read('ride-delivered')),
          treats: list(read('ride-treats')),
          small: coarse || window.innerWidth < 760,
          reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          on: {
            begin: () => {
              setPlaying(true);
              say('Each parcel is a project. Find its shop and drop it off.', 5200);
            },
            near: setNear,
            open: place => {
              setOpen(place);
              setHelp(false);
            },
            deliver: (key, keysDone) => {
              setDelivered(keysDone);
              save('ride-delivered', keysDone);
              if (keysDone.length === keys.length) {
                say('That was the last parcel. All delivered.');
              }
            },
            splash: () => say('Splash! You’ll be back on the road in a second.'),
            ward: () => say('Please stay outside. This is the Ho Chi Minh Mausoleum.', 3600, true),
            goal: () => say('Goal!'),
            train: () => say('Careful, the train won’t stop.'),
            pins: (hit, all) => say(hit === all ? 'Strike!' : `${hit} of ${all} pins down`),
            treat: (ids, all) => {
              setTreats(ids);
              save('ride-treats', ids);
              say(
                ids.length === all
                  ? 'That’s every bánh mì in town.'
                  : `Bánh mì ${ids.length} of ${all}`,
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
                  ? `Finished in ${clock(time)}. Your best is ${clock(best)}.`
                  : `Finished in ${clock(time)}, your best so far.`,
              );
            },
            act: place => {
              setHelp(false);
              if (place.type === 'race') {
                say('Follow the yellow arches up the mountain.');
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
        const wide = VIEWS[read('ride-view', 0)] ? read('ride-view', 0) : 0;
        made.setView(VIEWS[wide][0]);
        setView(wide);
        setDelivered(list(read('ride-delivered')).filter(key => keys.includes(key)));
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

  const nextView = (view + 1) % VIEWS.length;
  const changeView = useCallback(() => {
    world.current.setView(VIEWS[nextView][0]);
    setView(nextView);
    save('ride-view', nextView);
    say(VIEWS[nextView][1], 1600);
  }, [nextView, say]);

  useEffect(() => {
    const onKey = event => {
      if (event.key === 'Escape') {
        setOpen(null);
        setMap(false);
      } else if (event.code === 'KeyM' && playing && !event.metaKey && !event.ctrlKey) {
        setMap(value => !value);
      } else if (event.code === 'KeyV' && playing && !event.metaKey && !event.ctrlKey) {
        changeView();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playing, changeView]);

  useEffect(() => {
    if (!playing) {
      return undefined;
    }
    const timer = setTimeout(() => setHelp(false), 14000);
    return () => clearTimeout(timer);
  }, [playing]);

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
  const action = place => {
    if (place.type !== 'project') {
      return ACTIONS[place.type];
    }
    return delivered.includes(place.id) ? 'See the project' : 'Deliver the parcel';
  };

  return (
    <Stage className={ready ? 'ready' : ''}>
      <canvas className="world" ref={canvas} aria-hidden="true" />

      {!playing && (
        <Intro className={ready && sky === 'night' ? 'night' : ''}>
          <h1>{portfolio.profile?.name}</h1>
          <p>{[portfolio.profile?.role, portfolio.profile?.location].filter(Boolean).join(', ')}</p>
          {failed && (
            <p className="failed">
              Your browser can’t run the 3D town on this page. My projects and contact details are
              all on my <Link to="/profile/">profile</Link>.
            </p>
          )}
          {ready && (
            <p className="hint">
              {touch ? (
                'Push the stick to ride'
              ) : (
                <>
                  <span>
                    {KEYS[0][0].map(key => (
                      <kbd key={key}>{key}</kbd>
                    ))}
                  </span>
                  or the arrow keys to ride
                </>
              )}
            </p>
          )}
        </Intro>
      )}

      <Hud className={touch ? 'touch' : ''}>
        {playing && (
          <div className="count">
            <div className="plate" aria-live="polite">
              <span>Delivered</span>
              <b>
                {delivered.length}/{total}
              </b>
            </div>
            {treats.length > 0 && (
              <p>
                Bánh mì {treats.length}/{world.current.treats}
              </p>
            )}
            {delivered.length === total && total > 0 && (
              <button className="again" type="button" onClick={again}>
                Load up again
              </button>
            )}
          </div>
        )}
        <div className="tools">
          {ready && (
            <>
              <button className="tool" type="button" onClick={() => setMap(true)}>
                Map
              </button>
              <button
                className="tool icon"
                type="button"
                onClick={event => {
                  changeView();
                  event.currentTarget.blur();
                }}
                aria-label={`Change to ${VIEWS[nextView][1].toLowerCase()}`}
                title={`Change to ${VIEWS[nextView][1].toLowerCase()}`}>
                <Icon d={VIEWS[nextView][2]} />
              </button>
              <button
                className="tool icon"
                type="button"
                onClick={changeSky}
                aria-label={`Change to ${nextSky}`}
                title={`Change to ${nextSky}`}>
                <Icon d={SKIES[sky][1]} />
              </button>
              <button
                className="tool icon"
                type="button"
                onClick={toggleSound}
                aria-label={sound ? 'Turn sound off' : 'Turn sound on'}
                title={sound ? 'Turn sound off' : 'Turn sound on'}>
                <Icon
                  d={`M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z${
                    sound
                      ? 'M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11'
                      : 'M16 9.5l5 5M21 9.5l-5 5'
                  }`}
                />
              </button>
            </>
          )}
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
          <p className={warning ? 'note warning' : 'note'} role={warning ? 'alert' : 'status'}>
            {warning && <Warning />}
            {note}
          </p>
        )}
        {playing && help && !touch && (
          <dl className="keys">
            {KEYS.map(([keys, what]) => (
              <div key={what}>
                <dt>
                  {keys.map(key => (
                    <kbd key={key}>{key}</kbd>
                  ))}
                </dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        )}
        {near && !race && !open && !map && (
          <button className="prompt" type="button" onClick={() => world.current.interact()}>
            {!touch && <kbd>Enter</kbd>}
            <span>
              <b>{action(near)}</b>
              {near.title}
            </span>
          </button>
        )}
        {touch && ready && <Touch world={world.current} />}
      </Hud>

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
