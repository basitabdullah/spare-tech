import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, LayoutDashboard } from 'lucide-react';
import { Link } from 'react-router-dom';
import { collection, getDocs } from 'firebase/firestore';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase/config';
import { getActiveHeroSlides, sortHeroSlides } from '../lib/heroSlides';
import { HeroSlide } from '../lib/types';

export default function Hero() {
  const [isVisible, setIsVisible] = useState(false);
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [slidesLoading, setSlidesLoading] = useState(true);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const autoplay = useRef(
    Autoplay({
      delay: 5200,
      stopOnInteraction: false,
      stopOnMouseEnter: true,
    })
  );
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { align: 'start', loop: slides.length > 1 },
    slides.length > 1 ? [autoplay.current] : []
  );
  const { user, isAdmin } = useAuth();

  useEffect(() => {
    setIsVisible(true);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const fetchSlides = async () => {
      try {
        const snapshot = await getDocs(collection(db, 'heroSlides'));
        const heroSlides = sortHeroSlides(
          snapshot.docs.map((slideDoc) => ({
            id: slideDoc.id,
            ...slideDoc.data(),
            createdAt: slideDoc.data().createdAt?.toDate?.(),
            updatedAt: slideDoc.data().updatedAt?.toDate?.(),
          })) as HeroSlide[]
        );

        if (!isMounted) {
          return;
        }

        setSlides(getActiveHeroSlides(heroSlides));
      } catch (error) {
        console.error('Error loading hero slides:', error);

        if (isMounted) {
          setSlides(getActiveHeroSlides([]));
        }
      } finally {
        if (isMounted) {
          setSlidesLoading(false);
        }
      }
    };

    void fetchSlides();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!emblaApi) {
      return;
    }

    const updateSelectedIndex = () => {
      setSelectedIndex(emblaApi.selectedScrollSnap());
    };

    updateSelectedIndex();
    emblaApi.on('select', updateSelectedIndex);
    emblaApi.on('reInit', updateSelectedIndex);
    emblaApi.plugins().autoplay?.play();

    return () => {
      emblaApi.off('select', updateSelectedIndex);
      emblaApi.off('reInit', updateSelectedIndex);
    };
  }, [emblaApi]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [slides.length]);

  const scrollPrev = () => {
    emblaApi?.scrollPrev();
  };

  const scrollNext = () => {
    emblaApi?.scrollNext();
  };

  const scrollTo = (index: number) => {
    emblaApi?.scrollTo(index);
  };

  return (
    <section className="relative flex min-h-screen items-center overflow-hidden bg-[radial-gradient(circle_at_top,_rgba(191,219,254,0.55),_transparent_35%),linear-gradient(135deg,_#f8fafc_0%,_#eef2ff_45%,_#f8fafc_100%)]">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -right-24 top-16 h-96 w-96 rounded-full bg-blue-200/40 blur-3xl animate-float" />
        <div className="absolute -left-24 bottom-10 h-[28rem] w-[28rem] rounded-full bg-slate-200/60 blur-3xl animate-float-delayed" />
        <div className="absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full bg-white/70 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-6 py-28 lg:px-8">
        <div className="grid items-center gap-16 lg:grid-cols-[0.9fr,1.1fr]">
          <div
            className={`transition-all duration-1000 ${
              isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
            }`}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-4 py-2 text-sm font-medium text-blue-700 shadow-sm backdrop-blur">
              Curated inventory
            </div>
            <h1 className="mt-6 text-5xl font-bold tracking-tight text-gray-900 md:text-6xl lg:text-7xl">
              Premium Mobile
              <br />
              <span className="bg-gradient-to-r from-blue-600 via-sky-500 to-slate-900 bg-clip-text text-transparent">
                Parts & Accessories
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-gray-600 md:text-xl">
              Discover top-quality spare parts, accessories, and fast-moving essentials that keep
              your customers&apos; devices looking sharp and working perfectly.
            </p>

            <div className="mt-10 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <a
                href="#products"
                className="group inline-flex min-h-[3.75rem] items-center justify-center gap-2 whitespace-nowrap rounded-full bg-gray-900 px-6 py-4 text-sm font-medium text-white transition-all hover:scale-105 hover:bg-gray-800 md:px-8 md:text-base"
              >
                Shop Now
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </a>
              <a
                href="#categories"
                className="inline-flex min-h-[3.75rem] items-center justify-center whitespace-nowrap rounded-full border border-gray-200 bg-white px-6 py-4 text-sm font-medium text-gray-900 transition-all hover:scale-105 hover:bg-gray-50 md:px-8 md:text-base"
              >
                Browse Categories
              </a>
              {user && isAdmin && (
                <Link
                  to="/admin/home-carousel"
                  className="inline-flex min-h-[3.75rem] items-center justify-center gap-2 whitespace-nowrap rounded-full bg-blue-600 px-6 py-4 text-sm font-medium text-white transition-all hover:scale-105 hover:bg-blue-700 md:px-8 md:text-base"
                >
                  <LayoutDashboard className="h-5 w-5" />
                  Manage Carousel
                </Link>
              )}
            </div>

            {user && isAdmin && (
              <p className="mt-4 text-sm font-medium text-blue-700">
                Signed in as admin. Update the home carousel, products, and sales from the admin
                area.
              </p>
            )}
          </div>

          <div
            className={`transition-all duration-1000 delay-200 ${
              isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
            }`}
          >
            <div className="relative">
              <div className="absolute -inset-6 rounded-[2.75rem] bg-gradient-to-r from-blue-300/30 via-white/40 to-slate-300/30 blur-3xl" />
              <div className="relative overflow-hidden rounded-[2.5rem] border border-white/60 bg-white/70 p-3 shadow-[0_40px_120px_-40px_rgba(15,23,42,0.45)] backdrop-blur-xl">
                <div className="absolute inset-x-14 top-3 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent" />

                {slidesLoading ? (
                  <div className="aspect-[4/3] animate-pulse rounded-[2rem] bg-gradient-to-br from-slate-200 to-slate-100" />
                ) : (
                  <div className="relative">
                    <div className="overflow-hidden rounded-[2rem]" ref={emblaRef}>
                      <div className="flex">
                        {slides.map((slide, index) => {
                          const isActive = index === selectedIndex;

                          return (
                            <div key={slide.id} className="min-w-0 flex-[0_0_100%]">
                              <div className="group relative aspect-[4/3] overflow-hidden bg-slate-100">
                                <img
                                  src={slide.image}
                                  alt={slide.altText || slide.title}
                                  className={`h-full w-full object-cover transition-transform duration-[1400ms] ${
                                    isActive ? 'scale-100' : 'scale-105'
                                  }`}
                                />
                                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.08)_0%,rgba(15,23,42,0.05)_35%,rgba(2,6,23,0.78)_100%)]" />
                                <div className="absolute left-5 top-5 rounded-full border border-white/35 bg-white/20 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-white backdrop-blur-md">
                                  {String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                                </div>

                                <div
                                  className={`absolute inset-x-0 bottom-0 p-5 transition-all duration-700 md:p-7 ${
                                    isActive ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-75'
                                  }`}
                                >
                                  <div className="max-w-lg rounded-[1.75rem] border border-white/20 bg-black/20 p-5 text-white shadow-2xl backdrop-blur-xl md:p-6">
                                    {slide.eyebrow && (
                                      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.28em] text-blue-200">
                                        {slide.eyebrow}
                                      </p>
                                    )}
                                    <h2 className="text-2xl font-semibold md:text-3xl">{slide.title}</h2>
                                    {slide.description && (
                                      <p className="mt-3 max-w-md text-sm leading-6 text-white/80 md:text-base">
                                        {slide.description}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {slides.length > 1 && (
                      <div className="pointer-events-none absolute inset-x-0 bottom-6 flex items-center justify-between px-5 md:bottom-7 md:px-7">
                        <div className="pointer-events-auto flex items-center gap-2">
                          {slides.map((slide, index) => (
                            <button
                              key={slide.id}
                              type="button"
                              onClick={() => scrollTo(index)}
                              aria-label={`Go to slide ${index + 1}`}
                              className={`h-2.5 rounded-full transition-all duration-500 ${
                                index === selectedIndex
                                  ? 'w-10 bg-white shadow-lg'
                                  : 'w-2.5 bg-white/45 hover:bg-white/70'
                              }`}
                            />
                          ))}
                        </div>

                        <div className="pointer-events-auto flex items-center gap-2">
                          <button
                            type="button"
                            onClick={scrollPrev}
                            aria-label="Previous slide"
                            className="rounded-full border border-white/30 bg-black/20 p-3 text-white backdrop-blur-md transition hover:bg-black/35"
                          >
                            <ArrowLeft className="h-5 w-5" />
                          </button>
                          <button
                            type="button"
                            onClick={scrollNext}
                            aria-label="Next slide"
                            className="rounded-full border border-white/30 bg-white/20 p-3 text-white backdrop-blur-md transition hover:bg-white/30"
                          >
                            <ArrowRight className="h-5 w-5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between gap-4 px-2 pb-1">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-blue-600">
                      Signature Highlights
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      Explore fresh arrivals, premium accessories, and repair-ready picks curated for the storefront.
                    </p>
                  </div>
                  <div className="hidden rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white sm:block">
                    {String(selectedIndex + 1).padStart(2, '0')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
