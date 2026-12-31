import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'gatsby';
import landmarks from '../../data/landmarks.json';
import Facts from '../profile/Facts';
import { hostOf } from '../profile/data';
import { Sheet } from './styles';
import { Cross } from './icons';

const Project = ({ project }) => (
  <>
    {project.image && (
      <img src={project.image} alt={`Home page of ${project.title}`} width="1600" height="1000" />
    )}
    <p>{project.description}</p>
    <Facts project={project} link={false} />
    {project.url && (
      <div className="actions">
        <a className="main" href={project.url} target="_blank" rel="noopener noreferrer">
          Open {hostOf(project.url)}
        </a>
      </div>
    )}
  </>
);
Project.propTypes = { project: PropTypes.object.isRequired };

const Job = ({ job }) => (
  <>
    <dl className="facts first">
      <dt>Company</dt>
      <dd>
        {job.url ? (
          <a href={job.url} target="_blank" rel="noopener noreferrer">
            {job.company}
          </a>
        ) : (
          job.company
        )}
      </dd>
      <dt>Dates</dt>
      <dd>{job.range}</dd>
      <dt>Place</dt>
      <dd>{job.location}</dd>
    </dl>
    <ul className="points">
      {(job.highlights || []).map(point => (
        <li key={point}>{point}</li>
      ))}
    </ul>
  </>
);
Job.propTypes = { job: PropTypes.object.isRequired };

const Landmark = ({ sight }) => (
  <>
    <dl className="facts first">
      <dt>Name</dt>
      <dd lang="vi">{sight.name}</dd>
      <dt>Place</dt>
      <dd>{sight.place}</dd>
      {sight.since && (
        <>
          <dt>Date</dt>
          <dd>{sight.since}</dd>
        </>
      )}
    </dl>
    <p>{sight.text}</p>
  </>
);
Landmark.propTypes = { sight: PropTypes.object.isRequired };

const About = ({ portfolio }) => (
  <>
    {(portfolio.about?.paragraphs || []).map(text => (
      <p key={text}>{text}</p>
    ))}
    <div className="actions">
      <Link className="main" to="/cv/">
        Read my CV
      </Link>
    </div>
  </>
);
About.propTypes = { portfolio: PropTypes.object.isRequired };

const Skills = ({ skills }) => (
  <>
    <p>One boat for each tool I use at work.</p>
    <ul className="rows two">
      {skills.map(skill => (
        <li key={skill}>{skill}</li>
      ))}
    </ul>
  </>
);
Skills.propTypes = { skills: PropTypes.arrayOf(PropTypes.string).isRequired };

const Contact = ({ portfolio }) => {
  const [copied, setCopied] = useState(false);
  const { email, socialMedia = [] } = portfolio.profile || {};
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      window.prompt('Copy my email address', email);
    }
  };
  return (
    <>
      <p>{portfolio.contact?.description}</p>
      <p className="address">{email}</p>
      <div className="actions">
        <a className="main" href={`mailto:${email}`}>
          Write an email
        </a>
        <button className="other" type="button" onClick={copy}>
          <span aria-live="polite">{copied ? 'Copied' : 'Copy address'}</span>
        </button>
      </div>
      <ul className="rows links">
        <li>
          <Link to="/profile/#contact">Contact form</Link>
        </li>
        {socialMedia.map(({ name, url }) => (
          <li key={name}>
            <a href={url} target="_blank" rel="noopener noreferrer">
              {name === 'Linkedin' ? 'LinkedIn' : name}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
};
Contact.propTypes = { portfolio: PropTypes.object.isRequired };

const Panel = ({ place, data, portfolio, onClose }) => {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.focus();
    ref.current.scrollTop = 0;
  }, [place.id]);

  const project = place.type === 'project' && data.projects[place.index];
  const sight = place.type === 'landmark' && landmarks[place.id];
  const job = place.type === 'job' && data.jobs[place.index];
  // The plate at the top: a house number for projects, a kilometre stone for jobs
  const [mark, title] = (project && [place.index + 1, project.title]) ||
    (job && [job.start, job.title]) ||
    (sight && [null, place.title]) ||
    { about: [null, 'About me'], skills: [null, 'What I work with'] }[place.type] || [
      null,
      portfolio.contact?.title,
    ];

  return (
    <Sheet ref={ref} tabIndex={-1} role="dialog" aria-labelledby="panel-title">
      <div className={job ? 'top stone' : 'top'}>
        {mark && <b aria-hidden="true">{mark}</b>}
        <h2 id="panel-title">{title}</h2>
        <button className="close" type="button" onClick={onClose} aria-label="Close">
          <Cross />
        </button>
      </div>
      <div className="body">
        {project && <Project project={project} />}
        {job && <Job job={job} />}
        {sight && <Landmark sight={sight} />}
        {place.type === 'about' && <About portfolio={portfolio} />}
        {place.type === 'skills' && <Skills skills={data.skills} />}
        {place.type === 'contact' && <Contact portfolio={portfolio} />}
      </div>
    </Sheet>
  );
};
Panel.propTypes = {
  place: PropTypes.object.isRequired,
  data: PropTypes.object.isRequired,
  portfolio: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default Panel;
