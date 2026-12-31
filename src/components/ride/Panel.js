import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'gatsby';
import { Sheet } from './styles';

const Project = ({ project }) => (
  <>
    <h2>{project.title}</h2>
    {project.image && <img src={project.image} alt={`${project.title} on screen`} />}
    <p>{project.description}</p>
    <h3>Built with</h3>
    <ul className="tags">
      {(project.tech || []).map(tech => (
        <li key={tech}>{tech}</li>
      ))}
    </ul>
    {project.url && (
      <div className="actions">
        <a className="main" href={project.url} target="_blank" rel="noopener noreferrer">
          Visit the site
        </a>
      </div>
    )}
  </>
);
Project.propTypes = { project: PropTypes.object.isRequired };

const Job = ({ job }) => (
  <>
    <h2>{job.company}</h2>
    <p>
      <strong>{job.title}</strong>, {job.location}. {job.range}
    </p>
    <h3>What I did</h3>
    <ul className="points">
      {(job.highlights || []).map(point => (
        <li key={point}>{point}</li>
      ))}
    </ul>
    {job.url && (
      <div className="actions">
        <a className="other" href={job.url} target="_blank" rel="noopener noreferrer">
          {job.company} website
        </a>
      </div>
    )}
  </>
);
Job.propTypes = { job: PropTypes.object.isRequired };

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
      <h2>{portfolio.contact?.title}</h2>
      <p>{portfolio.contact?.description}</p>
      <p className="address">{email}</p>
      <div className="actions">
        <a className="main" href={`mailto:${email}`}>
          Email me
        </a>
        <button className="other" type="button" onClick={copy}>
          <span aria-live="polite">{copied ? 'Copied' : 'Copy address'}</span>
        </button>
        <Link className="other" to="/profile/#contact">
          Use the form
        </Link>
      </div>
      <h3>Elsewhere</h3>
      <div className="actions" style={{ marginTop: 0 }}>
        {socialMedia.map(({ name, url }) => (
          <a key={name} className="other" href={url} target="_blank" rel="noopener noreferrer">
            {name === 'Linkedin' ? 'LinkedIn' : name}
          </a>
        ))}
      </div>
    </>
  );
};
Contact.propTypes = { portfolio: PropTypes.object.isRequired };

const LABELS = {
  project: 'Delivered',
  job: 'Milestone',
  about: 'Coffee stop',
  skills: 'Floating market',
  contact: 'Post office',
};

const Panel = ({ place, data, portfolio, onClose }) => {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.focus();
    ref.current.scrollTop = 0;
  }, [place.id]);

  return (
    <Sheet ref={ref} tabIndex={-1} role="dialog" aria-label={place.title}>
      <div className="top">
        <span>{LABELS[place.type]}</span>
        <button className="close" type="button" onClick={onClose}>
          Close
        </button>
      </div>
      {place.type === 'project' && <Project project={data.projects[place.index]} />}
      {place.type === 'job' && <Job job={data.jobs[place.index]} />}
      {place.type === 'about' && (
        <>
          <h2>About me</h2>
          {(portfolio.about?.paragraphs || []).map(text => (
            <p key={text}>{text}</p>
          ))}
          <div className="actions">
            <Link className="main" to="/cv/">
              View my CV
            </Link>
          </div>
        </>
      )}
      {place.type === 'skills' && (
        <>
          <h2>{portfolio.about?.skillsIntro}</h2>
          <p>Each boat sells one of the tools I use at work.</p>
          <h3>On sale today</h3>
          <ul className="tags">
            {data.skills.map(skill => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
        </>
      )}
      {place.type === 'contact' && <Contact portfolio={portfolio} />}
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
