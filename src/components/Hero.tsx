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

      <div className="relative mx-auto w-full max-w-7xl px-4 pb-16 pt-24 sm:px-6 sm:pb-24 sm:pt-28 lg:px-8 lg:py-32">
        <div className="grid items-center gap-10 lg:grid-cols-[0.9fr,1.1fr] lg:gap-16">
          <div
            className={`min-w-0 transition-all duration-1000 ${
              isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
            }`}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-3.5 py-1.5 text-xs font-medium text-blue-700 shadow-sm backdrop-blur sm:px-4 sm:py-2 sm:text-sm">
              Curated inventory
            </div>
            <h1 className="mt-5 text-4xl font-bold leading-[1.1] tracking-tight text-gray-900 sm:mt-6 sm:text-5xl md:text-6xl lg:text-7xl">
              Premium Mobile
              <br />
              <span className="bg-gradient-to-r from-blue-600 via-sky-500 to-slate-900 bg-clip-text text-transparent">
                Parts & Accessories
              </span>
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-gray-600 sm:mt-6 sm:text-lg sm:leading-8 md:text-xl">
              Discover top-quality spare parts, accessories, and fast-moving essentials that keep
              your customers&apos; devices looking sharp and working perfectly.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <a
                href="#products"
                className="group inline-flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-gray-900 px-6 py-3.5 text-sm font-medium text-white transition-all hover:bg-gray-800 sm:w-auto sm:min-h-[3.5rem] sm:hover:scale-105 md:px-8 md:text-base"
              >
                Shop Now
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </a>
              <a
                href="#categories"
                className="inline-flex min-h-[48px] w-full items-center justify-center whitespace-nowrap rounded-full border border-gray-200 bg-white px-6 py-3.5 text-sm font-medium text-gray-900 transition-all hover:bg-gray-50 sm:w-auto sm:min-h-[3.5rem] sm:hover:scale-105 md:px-8 md:text-base"
              >
                Browse Categories
              </a>
              {user && isAdmin && (
                <Link
                  to="/admin/home-carousel"
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-blue-600 px-6 py-3.5 text-sm font-medium text-white transition-all hover:bg-blue-700 sm:w-auto sm:min-h-[3.5rem] sm:hover:scale-105 md:px-8 md:text-base"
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
            className={`min-w-0 transition-all duration-1000 delay-200 ${
              isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
            }`}
          >
            <div className="relative">
              <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-r from-blue-300/30 via-white/40 to-slate-300/30 blur-3xl sm:-inset-6 sm:rounded-[2.75rem]" />
              <div className="relative overflow-hidden rounded-[1.5rem] border border-white/60 bg-white/70 p-2 shadow-[0_40px_120px_-40px_rgba(15,23,42,0.45)] backdrop-blur-xl sm:rounded-[2.5rem] sm:p-3">
                <div className="absolute inset-x-10 top-2 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent sm:inset-x-14 sm:top-3" />

                {slidesLoading ? (
                  <div className="aspect-[4/3] animate-pulse rounded-[1.25rem] bg-gradient-to-br from-slate-200 to-slate-100 sm:rounded-[2rem]" />
                ) : (
                  <div className="relative">
                    <div className="overflow-hidden rounded-[1.25rem] sm:rounded-[2rem]" ref={emblaRef}>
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
                                <div className="absolute left-3 top-3 rounded-full border border-white/35 bg-white/20 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white backdrop-blur-md sm:left-5 sm:top-5 sm:px-4 sm:py-2 sm:text-xs sm:tracking-[0.25em]">
                                  {String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                                </div>

                                <div
                                  className={`absolute inset-x-0 bottom-0 p-3 transition-all duration-700 sm:p-5 md:p-7 ${
                                    isActive ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-75'
                                  }`}
                                >
                                  <div className="max-w-lg rounded-2xl border border-white/20 bg-black/35 p-3.5 text-white shadow-2xl backdrop-blur-xl sm:rounded-[1.75rem] sm:bg-black/20 sm:p-5 md:p-6">
                                    {slide.eyebrow && (
                                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-blue-200 sm:mb-2 sm:text-xs sm:tracking-[0.28em]">
                                        {slide.eyebrow}
                                      </p>
                                    )}
                                    <h2 className="line-clamp-2 text-lg font-semibold leading-snug sm:text-2xl md:text-3xl">
                                      {slide.title}
                                    </h2>
                                    {slide.description && (
                                      <p className="mt-1.5 line-clamp-2 max-w-md text-xs leading-5 text-white/85 sm:mt-3 sm:text-sm sm:leading-6 sm:text-white/80 md:line-clamp-3 md:text-base">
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
                      <div className="mt-3 flex items-center justify-between px-1">
                        <div className="flex items-center gap-2">
                          {slides.map((slide, index) => (
                            <button
                              key={slide.id}
                              type="button"
                              onClick={() => scrollTo(index)}
                              aria-label={`Go to slide ${index + 1}`}
                              className={`h-2.5 rounded-full transition-all duration-500 ${
                                index === selectedIndex
                                  ? 'w-8 bg-gray-900 sm:w-10'
                                  : 'w-2.5 bg-gray-300 hover:bg-gray-400'
                              }`}
                            />
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={scrollPrev}
                            aria-label="Previous slide"
                            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-gray-200 bg-white text-gray-900 transition hover:bg-gray-100"
                          >
                            <ArrowLeft className="h-5 w-5" />
                          </button>
                          <button
                            type="button"
                            onClick={scrollNext}
                            aria-label="Next slide"
                            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-gray-200 bg-white text-gray-900 transition hover:bg-gray-100"
                          >
                            <ArrowRight className="h-5 w-5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between gap-4 px-2 pb-1">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-blue-600">
                      Signature Highlights
                    </p>
                    <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                      Explore fresh arrivals, premium accessories, and repair-ready picks curated for the storefront.
                    </p>
                  </div>
                  <div className="hidden flex-shrink-0 rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white sm:block">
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
