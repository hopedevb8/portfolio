import { withPrefix } from 'gatsby';
import { getApiBaseUrl } from '@utils';
import { useFeaturedData } from '@hooks/useFeaturedData';
import { useJobsData } from '@hooks/useJobsData';
import { useProjectsData } from '@hooks/useProjectsData';

// Products that have since been taken offline (checked 31 Dec 2026).
// The work still counts, but visitors shouldn't be sent to a dead page.
const OFFLINE_HOSTS = ['trustandsafety.magiceden.io', 'blog.magiceden.io', 'apps.apple.com'];

export const slug = text =>
  String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const liveUrl = url => {
  try {
    return OFFLINE_HOSTS.includes(new URL(url).hostname) ? '' : url;
  } catch (error) {
    return '';
  }
};

export const hostOf = url => new URL(url).hostname.replace(/^www\./, '');

const imageOf = url => {
  const src = String(url || '').trim();
  if (!src || /^(https?:)?\/\//i.test(src) || src.startsWith('data:')) {
    return src;
  }
  if (src.startsWith('/uploads/')) {
    return `${getApiBaseUrl()}${src}`;
  }
  return withPrefix(src);
};

/** Featured projects first, then the rest by date, with each project appearing once. */
export const useWork = () => {
  const { featuredProjects } = useFeaturedData();
  const { projects } = useProjectsData();
  const visible = projects.filter(project => project.showInProjects !== false);
  const byTitle = title => visible.find(project => slug(project.title) === slug(title)) || {};

  const featured = featuredProjects.map(project => ({
    ...byTitle(project.title),
    title: project.title,
    description: project.description,
    tech: project.tech,
    url: liveUrl(project.external || project.cta),
    image: imageOf(project.imageUrl),
    key: slug(project.title),
  }));
  const taken = featured.map(project => project.key);
  const others = visible
    .filter(project => !taken.includes(slug(project.title)))
    .map(project => ({
      ...project,
      url: liveUrl(project.external),
      key: slug(project.title),
      year: new Date(project.date).getFullYear(),
    }));

  return { featured, others, all: [...featured, ...others] };
};

export const useRoad = () => {
  const { jobs } = useJobsData();
  return jobs.map(job => ({
    ...job,
    start: (String(job.range).match(/\d{4}/) || [String(job.date).slice(0, 4)])[0],
  }));
};
