import React from 'react';
import PropTypes from 'prop-types';
import { Helmet } from 'react-helmet';
import { useLocation } from '@reach/router';
import { withPrefix } from 'gatsby';
import portfolio from '../data/portfolio.json';

const { site, profile, about } = portfolio;
const PERSON = `${site.siteUrl}/#person`;
const SITE = `${site.siteUrl}/#website`;
const LOOKS = {
  width: '1200',
  height: '630',
  type: 'image/png',
  alt: 'Dinh Hop. A mint motorbike stacked with parcels, each named after a project.',
};
const KEYWORDS = [
  profile.name,
  profile.role,
  `${profile.role} ${profile.location}`,
  ...about.skills.slice(0, 6),
  'portfolio',
];

/** What search engines read to tell whose site this is. Only facts from portfolio.json. */
const facts = (url, title, description, isProfile) => {
  const person = {
    '@type': 'Person',
    '@id': PERSON,
    name: profile.name,
    jobTitle: profile.role,
    url: `${site.siteUrl}/`,
    address: { '@type': 'PostalAddress', addressCountry: 'VN' },
    knowsAbout: about.skills,
    sameAs: profile.socialMedia.map(link => link.url),
  };
  const website = {
    '@type': 'WebSite',
    '@id': SITE,
    url: `${site.siteUrl}/`,
    name: site.title,
    inLanguage: 'en',
    publisher: { '@id': PERSON },
  };
  const page = {
    '@type': isProfile ? 'ProfilePage' : 'WebPage',
    '@id': url,
    url,
    name: title,
    description,
    inLanguage: 'en',
    isPartOf: { '@id': SITE },
    [isProfile ? 'mainEntity' : 'about']: { '@id': PERSON },
  };
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [person, website, page] });
};

/** Everything in <head> that search engines and link previews read. */
const Head = ({ title, description, image, hidden, isProfile }) => {
  const { pathname } = useLocation();
  // Copies of the site kept elsewhere, such as under /portfolio/, all point to the main address
  const root = withPrefix('/');
  const path = pathname.startsWith(root) ? pathname.slice(root.length) : pathname.slice(1);
  const url = `${site.siteUrl}/${path}${path && !path.endsWith('/') ? '/' : ''}`;
  const name = title || `${profile.name} | ${profile.role} in ${profile.location}`;
  const text = description || site.description;
  const picture = `${site.siteUrl}${image || site.image}`;

  return (
    <Helmet title={name}>
      <html lang="en" />

      <meta name="description" content={text} />
      <meta name="author" content={profile.name} />
      <meta name="keywords" content={KEYWORDS.join(', ')} />
      <meta
        name="robots"
        content={hidden ? 'noindex, follow' : 'index, follow, max-image-preview:large'}
      />
      {!hidden && <link rel="canonical" href={url} />}
      <link rel="sitemap" type="application/xml" href={withPrefix('/sitemap-index.xml')} />

      <meta property="og:site_name" content={site.title} />
      <meta property="og:locale" content="en_US" />
      <meta property="og:type" content={isProfile ? 'profile' : 'website'} />
      <meta property="og:title" content={name} />
      <meta property="og:description" content={text} />
      {!hidden && <meta property="og:url" content={url} />}
      <meta property="og:image" content={picture} />
      {!image && <meta property="og:image:width" content={LOOKS.width} />}
      {!image && <meta property="og:image:height" content={LOOKS.height} />}
      {!image && <meta property="og:image:type" content={LOOKS.type} />}
      {!image && <meta property="og:image:alt" content={LOOKS.alt} />}

      <meta name="twitter:card" content="summary_large_image" />
      {site.twitterUsername && <meta name="twitter:creator" content={site.twitterUsername} />}
      <meta name="twitter:title" content={name} />
      <meta name="twitter:description" content={text} />
      <meta name="twitter:image" content={picture} />
      {!image && <meta name="twitter:image:alt" content={LOOKS.alt} />}

      {!hidden && <script type="application/ld+json">{facts(url, name, text, isProfile)}</script>}
    </Helmet>
  );
};

export default Head;

Head.propTypes = {
  title: PropTypes.string,
  description: PropTypes.string,
  image: PropTypes.string,
  hidden: PropTypes.bool, // keep the page out of search results
  isProfile: PropTypes.bool,
};

Head.defaultProps = {
  title: null,
  description: null,
  image: null,
  hidden: false,
  isProfile: false,
};
