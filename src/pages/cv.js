import React from 'react';
import { withPrefix } from 'gatsby';
import styled, { createGlobalStyle } from 'styled-components';
import ProfileLayout from '../components/profile/ProfileLayout';
import { hostOf, useRoad, useWork } from '../components/profile/data';
import { button, solidButton } from '../components/profile/styles';
import { usePortfolio } from '../context/portfolio';

const PrintStyle = createGlobalStyle`
  @page { size: A4; margin: 0; }

  @media print {
    html { font-size: 10.6px; }
    body { background: #fff; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
`;

const Page = styled.div`
  padding: 16px clamp(12px, 4vw, 48px) 72px;

  .tools {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    max-width: 920px;
    margin: 0 auto 20px;
  }

  .tools a {
    ${solidButton};
  }

  .tools button {
    ${button};
  }

  article {
    max-width: 920px;
    margin: 0 auto;
    background: #fff;
    border-radius: 6px;
    overflow: hidden;
    font-size: 1rem;
    line-height: 1.55;
  }

  header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: end;
    gap: 16px 40px;
    padding: 40px clamp(22px, 5vw, 52px) 34px;
    background: var(--yellow);
  }

  h1 {
    font: 400 clamp(2.4rem, 7vw, 3.9rem) / 0.95 var(--display);
  }

  .role {
    margin-top: 8px;
    font-weight: 600;
    font-size: 1.2rem;
  }

  address {
    font-style: normal;
    overflow-wrap: anywhere;
  }

  address a {
    display: block;
    text-decoration: none;
  }

  .body {
    display: grid;
    gap: 30px;
    padding: 34px clamp(22px, 5vw, 52px) 44px;
  }

  h2 {
    margin-bottom: 12px;
    font-size: 1.25rem;
    line-height: 1.1;
    color: var(--red);
  }

  .body p + p {
    margin-top: 10px;
  }

  .projects h3 + p {
    margin-top: 0;
  }

  .job {
    display: grid;
    grid-template-columns: 13em minmax(0, 1fr);
    gap: 4px 24px;
  }

  .job + .job {
    margin-top: 18px;
  }

  .when {
    color: var(--ink-soft);
  }

  h3 {
    font-size: 1.0625rem;
    font-weight: 600;
    line-height: 1.4;
  }

  .job li {
    position: relative;
    padding-left: 16px;
  }

  .job li::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0.62em;
    width: 6px;
    height: 6px;
    background: var(--leaf);
  }

  .projects {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px 32px;
  }

  .projects p {
    color: var(--ink-soft);
  }

  @media screen and (max-width: 640px) {
    .job,
    .projects {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  @media print {
    padding: 0;

    a {
      text-decoration-thickness: 1px;
    }

    .tools {
      display: none;
    }

    article {
      max-width: none;
      border-radius: 0;
    }

    header {
      padding: 36px 52px 28px;
    }

    .body {
      gap: 24px;
      padding: 28px 52px 0;
    }

    .job,
    .projects li {
      break-inside: avoid;
    }
  }
`;

const CV = () => {
  const { portfolio } = usePortfolio();
  const { all } = useWork();
  const jobs = useRoad();
  const { name, role, location, email, socialMedia = [] } = portfolio.profile || {};
  const links = socialMedia.filter(({ name: site }) => /github|linkedin/i.test(site));

  return (
    <Page>
      <PrintStyle />
      <div className="tools">
        <a href={withPrefix('/dinh-hop-cv.pdf')} download>
          Download PDF
        </a>
        <button type="button" onClick={() => window.print()}>
          Print
        </button>
      </div>
      <article>
        <header>
          <div>
            <h1>{name}</h1>
            <p className="role">
              {role}, {location}
            </p>
          </div>
          <address>
            <a href={`mailto:${email}`}>{email}</a>
            <a href={portfolio.site?.siteUrl}>{hostOf(portfolio.site?.siteUrl)}</a>
            {links.map(({ url }) => (
              <a key={url} href={url}>
                {url.replace(/^https?:\/\/(www\.)?|\/$/g, '')}
              </a>
            ))}
          </address>
        </header>
        <div className="body">
          <section>
            {(portfolio.about?.paragraphs || []).slice(0, 2).map(paragraph => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </section>
          <section>
            <h2>Experience</h2>
            {jobs.map(({ id, title, company, range, highlights }) => (
              <div className="job" key={id || company}>
                <p className="when">{range}</p>
                <div>
                  <h3>
                    {title}, {company}
                  </h3>
                  <ul>
                    {(highlights || []).map(point => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </section>
          <section>
            <h2>Projects</h2>
            <ul className="projects">
              {all.slice(0, 8).map(({ key, title, tech, url }) => (
                <li key={key}>
                  <h3>{url ? <a href={url}>{title}</a> : title}</h3>
                  <p>{(tech || []).join(', ')}</p>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2>Skills</h2>
            <p>{(portfolio.about?.skills || []).join(', ')}</p>
          </section>
        </div>
      </article>
    </Page>
  );
};

// usePortfolio needs the provider that ProfileLayout sets up
const CVPage = () => (
  <ProfileLayout
    title="CV"
    description="Experience, projects and skills of Dinh Hop, frontend developer.">
    <CV />
  </ProfileLayout>
);

export default CVPage;
