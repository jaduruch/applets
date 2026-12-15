import { resolve } from '$app/paths';

export type IconName = 'atom' | 'led' | 'circuit' | 'github' | 'instagram' | 'tiktok' | 'globe' | 'sun' | 'moon' | 'monitor' | 'pin';
export type ExternalUrl = `https://${string}`;
export interface Project {
  id: string;
  title: string;
  description: string;
  icon?: IconName;
  image?: { src: string; alt: string };
  pageUrl?: `/${string}`;
  websiteUrl?: ExternalUrl;
  githubUrl?: ExternalUrl;
  demoUrl?: ExternalUrl;
  featured?: boolean;
  category?: 'current' | 'other';
  visible?: boolean;
  order: number;
}
export interface SocialLink { label: string; icon: IconName; url?: ExternalUrl }
export const profile = {
  name: 'Jana Ruch',
  bio: 'Discover my projects',
  location: 'Switzerland',
  // Add a local image to static/ and set its path here, e.g. '/profile.webp'.
  image: undefined as string | undefined
};
// Leave a URL undefined to hide its social link.
export const socials: SocialLink[] = [
  { label: 'GitHub', icon: 'github', url: 'https://github.com/jaduruch' }
];
export const projects: Project[] = [
  { id: 'matrix-playground', title: 'Matrix playground', description: 'Explore linear transformations, matrix powers and rotations on an interactive grid.', icon: 'atom', pageUrl: '/matrix-playground', visible: true, order: -2 },
  { id: 'scientific-calculator', title: 'Scientific calculator', description: 'Calculate with trigonometry, logarithms, powers and more.', icon: 'circuit', pageUrl: '/scientific-calculator', visible: true, order: -1 },
  { id: 'color-spaces', title: 'Color spaces in 3D', description: 'Explore RGB, HSL and OKLCH as interactive 3D color models.', icon: 'atom', pageUrl: '/color-spaces', visible: true, order: 0 },
  { id: 'bubble-sort-leds', title: 'Bubble Sort LEDs', description: 'Visualizing sorting algorithms using programmable LEDs.', icon: 'led', pageUrl: '/sorting-algorithm-visualisation', githubUrl: undefined, visible: true, order: 1 }
];
export function projectLinks(project: Project) {
  return [
    { label: 'Visualisation', url: project.pageUrl ? `${resolve('/')}${project.pageUrl.slice(1)}` as `/${string}` : undefined, icon: 'led' as IconName },
    { label: 'Website', url: project.websiteUrl, icon: 'globe' as IconName },
    { label: 'Interactive demo', url: project.demoUrl, icon: 'led' as IconName },
    { label: 'Source code', url: project.githubUrl, icon: 'github' as IconName }
  ].filter((link): link is typeof link & { url: ExternalUrl | `/${string}` } => Boolean(link.url));
}
