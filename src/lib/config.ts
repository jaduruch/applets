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
  name: 'Interactive applets',
  bio: 'Explore mathematics, science and computing through interactive visualisations.',
  location: 'Switzerland',
  // Add a local image to static/ and set its path here, e.g. '/profile.webp'.
  image: undefined as string | undefined
};
// Leave a URL undefined to hide its social link.
export const socials: SocialLink[] = [
  { label: 'GitHub', icon: 'github', url: 'https://github.com/jaduruch/applets' }
];
export const projects: Project[] = [
  { id: 'matrix-playground', title: 'Matrix playground', description: 'See how matrices transform grids, vectors and volumes in two and three dimensions.', icon: 'atom', pageUrl: '/matrix-playground', visible: true, order: -2 },
  { id: 'scientific-calculator', title: 'Scientific calculator', description: 'Evaluate expressions, solve equations and calculate with vectors and matrices.', icon: 'circuit', pageUrl: '/scientific-calculator', visible: true, order: -1 },
  { id: 'color-spaces', title: 'Color spaces in 3D', description: 'Compare RGB, HSL, OKLCH, HWB and HSV using three-dimensional color models.', icon: 'atom', pageUrl: '/color-spaces', visible: true, order: 0 },
  { id: 'led-sorting-algorithms', title: 'LED Sorting Algorithms', description: 'Compare Bubble Sort, Bogosort and Merge Sort by following their steps on a strip of LEDs.', icon: 'led', pageUrl: '/led-sorting-algorithms', visible: true, order: 1 }
];
export const sortingProjects: Project[] = [
  { id: 'bubble-sort', title: 'Bubble Sort', description: 'Compare neighbouring LEDs and swap them into order, one pair at a time.', icon: 'led', pageUrl: '/sorting-algorithm-visualisation', order: 0 },
  { id: 'bogosort', title: 'Bogosort', description: 'Investigate randomised sorting by shuffling hue values until they are in order.', icon: 'led', pageUrl: '/led-sorting-algorithms/bogosort', order: 1 },
  { id: 'merge-sort', title: 'Merge Sort', description: 'Merge small sorted runs into a complete colour spectrum.', icon: 'led', pageUrl: '/led-sorting-algorithms/merge-sort', order: 2 }
];
export function projectLinks(project: Project) {
  return [
    { label: 'Open applet', url: project.pageUrl ? `${resolve('/')}${project.pageUrl.slice(1)}` as `/${string}` : undefined, icon: 'led' as IconName },
    { label: 'Website', url: project.websiteUrl, icon: 'globe' as IconName },
    { label: 'Interactive applet', url: project.demoUrl, icon: 'led' as IconName },
    { label: 'Source code', url: project.githubUrl, icon: 'github' as IconName }
  ].filter((link): link is typeof link & { url: ExternalUrl | `/${string}` } => Boolean(link.url));
}
