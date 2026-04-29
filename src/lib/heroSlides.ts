import { HeroSlide } from './types';

export const defaultHeroSlides: HeroSlide[] = [
  {
    id: 'default-premium-displays',
    eyebrow: 'Fresh arrivals',
    title: 'Flagship Displays & OLED Panels',
    description: 'Premium replacement screens and display assemblies for the devices customers ask for most.',
    altText: 'Premium phone display assembly and repair parts',
    image: 'https://images.pexels.com/photos/788946/pexels-photo-788946.jpeg?auto=compress&cs=tinysrgb&w=1400',
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'default-audio-accessories',
    eyebrow: 'Accessory spotlight',
    title: 'Audio Gear That Actually Looks Premium',
    description: 'Wireless earbuds, charging essentials, and small tech accessories presented with a cleaner retail feel.',
    altText: 'Wireless earbuds and mobile accessories on a clean background',
    image: 'https://images.pexels.com/photos/3780681/pexels-photo-3780681.jpeg?auto=compress&cs=tinysrgb&w=1400',
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 'default-repair-bench',
    eyebrow: 'Repair-ready stock',
    title: 'Tools, Parts, and Bench Essentials',
    description: 'Show customers and walk-ins that your store carries the practical repair inventory they need right now.',
    altText: 'Phone repair tools and small electronic parts arranged on a workbench',
    image: 'https://images.pexels.com/photos/3825581/pexels-photo-3825581.jpeg?auto=compress&cs=tinysrgb&w=1400',
    sortOrder: 3,
    isActive: true,
  },
];

export function sortHeroSlides(slides: HeroSlide[]) {
  return [...slides].sort((left, right) => {
    if (left.sortOrder !== right.sortOrder) {
      return left.sortOrder - right.sortOrder;
    }

    const leftTime = left.createdAt?.getTime() ?? 0;
    const rightTime = right.createdAt?.getTime() ?? 0;
    return leftTime - rightTime;
  });
}

export function getActiveHeroSlides(slides: HeroSlide[]) {
  const activeSlides = sortHeroSlides(
    slides.filter((slide) => slide.isActive !== false && slide.image.trim())
  );

  return activeSlides.length > 0 ? activeSlides : defaultHeroSlides;
}
