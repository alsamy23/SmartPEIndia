import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { SEOConfig, DEFAULT_SEO_CONFIG, loadSEOConfig, CANONICAL_ORIGIN } from '../services/seoService.ts';
import { PAGE_EDITORIAL_GUIDES } from './seo/pageGuidesData.ts';
import {
  SEO_TOOL_PAGES_BY_SLUG,
  SEO_SHARE_IMAGE_WIDTH,
  SEO_SHARE_IMAGE_HEIGHT,
  SeoToolPageSlug
} from './seo/seoToolPagesData.ts';
import { RESOURCE_PAGES_BY_SLUG, RESOURCES_HUB, ResourceSlug } from './seo/resourcesData.ts';
import { buildTournamentEventJsonLd, EVENTS_HUB, TOURNAMENT_EVENT } from '../utils/eventsData.ts';

interface SEOHeadProps {
  activeTab?: string;
  customTitle?: string;
  customDescription?: string;
  schoolId?: string;
  /** Explicit canonical path (e.g. /academy/<slug>). */
  canonicalPath?: string;
  /** Force robots value (academy profile: noindex until published fetch). */
  robotsOverride?: string;
}

const DUPLICATE_HOME_PATHS = new Set(['/home', '/index', '/index.html', '/dashboard']);

export const SEOHead: React.FC<SEOHeadProps> = ({
  activeTab = 'dashboard',
  customTitle,
  customDescription,
  schoolId,
  canonicalPath,
  robotsOverride
}) => {
  const [config, setConfig] = useState<SEOConfig>(DEFAULT_SEO_CONFIG);

  useEffect(() => {
    let isMounted = true;
    loadSEOConfig(schoolId).then(loaded => {
      if (isMounted && loaded) {
        setConfig(loaded);
      }
    });

    const handleUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<SEOConfig>;
      if (customEvent.detail) {
        setConfig(customEvent.detail);
      }
    };

    window.addEventListener('seo_config_updated', handleUpdated);
    return () => {
      isMounted = false;
      window.removeEventListener('seo_config_updated', handleUpdated);
    };
  }, [schoolId]);

  const seoToolPage = SEO_TOOL_PAGES_BY_SLUG[activeTab as SeoToolPageSlug];
  const resourcePage = activeTab.startsWith('resources/')
    ? RESOURCE_PAGES_BY_SLUG[activeTab.replace('resources/', '') as ResourceSlug]
    : undefined;
  const isResourcesHub = activeTab === 'resources';
  const eventMeta = activeTab === 'events' ? EVENTS_HUB : activeTab === 'events/inter-school-football-tournament-2026' ? { path: TOURNAMENT_EVENT.path, title: TOURNAMENT_EVENT.title, description: TOURNAMENT_EVENT.description, keywords: EVENTS_HUB.keywords } : undefined;
  const routeOverride = config.routeOverrides?.[activeTab] || DEFAULT_SEO_CONFIG.routeOverrides[activeTab] || {};
  const currentPathname = typeof window !== 'undefined' ? window.location.pathname.toLowerCase() : '/';
  const isDuplicateHome = DUPLICATE_HOME_PATHS.has(currentPathname);

  const subPath = canonicalPath || (isDuplicateHome
    ? '/'
    : activeTab === 'live-tournament'
      ? '/school-tournament-fixture-generator'
      : seoToolPage?.path || resourcePage?.path || eventMeta?.path || (isResourcesHub ? RESOURCES_HUB.path : routeOverride.canonicalPath) || (activeTab === 'dashboard' ? '/' : `/${activeTab}`));
  const normalizedSubPath = subPath === '/' ? '/' : subPath.startsWith('/') ? subPath : `/${subPath}`;
  const canonicalFullUrl = `${CANONICAL_ORIGIN}${normalizedSubPath}`;

  const pageTitlePart = customTitle || (activeTab === 'not-found' ? 'Page Not Found — Ye Page Nahi Mila | SmartPE India' : undefined) || seoToolPage?.title || resourcePage?.title || eventMeta?.title || (isResourcesHub ? RESOURCES_HUB.title : routeOverride.title);
  let fullTitle: string;
  if (!pageTitlePart) {
    fullTitle = 'SmartPE India: CBSE PE Lesson Planner, Khelo India & Practical 30M Tools';
  } else if (pageTitlePart.includes('SmartPE India')) {
    fullTitle = pageTitlePart;
  } else {
    fullTitle = `${pageTitlePart} | SmartPE India`;
  }

  const metaDescription = customDescription || seoToolPage?.description || resourcePage?.description || eventMeta?.description || (isResourcesHub ? RESOURCES_HUB.description : routeOverride.description) || config.metaDescription;
  const keywords = seoToolPage?.keywords
    ? `${seoToolPage.keywords}, ${config.keywords}`
    : resourcePage?.keywords
      ? `${resourcePage.keywords}, ${config.keywords}`
      : eventMeta?.keywords
        ? `${eventMeta.keywords}, ${config.keywords}`
      : isResourcesHub
        ? `${RESOURCES_HUB.keywords}, ${config.keywords}`
        : routeOverride.keywords
      ? `${routeOverride.keywords}, ${config.keywords}`
      : config.keywords;
  const ogTitle = seoToolPage?.title || routeOverride.ogTitle || fullTitle;
  const ogDescription = seoToolPage?.description || routeOverride.ogDescription || metaDescription;
  const ogImage = seoToolPage?.shareImage || routeOverride.ogImage || `${CANONICAL_ORIGIN}/og-image.png`;
  const ogImageAlt = seoToolPage?.shareImageAlt || 'SmartPE India Logo - Plan Smarter. Teach Better.';

  const isPrivateTab = [
    'school-students',
    'school-results',
    'school-admin',
    'logs',
    'fitness-reports',
    'school-teams',
    'super-admin-dashboard',
    'brand-welcome',
    'login',
    'live-tournament',
    'parent-report',
    'not-found'
  ].includes(activeTab);

  const robotsSetting = robotsOverride || (!isPrivateTab && config.allowCrawling ? 'index, follow' : 'noindex, nofollow');

  // Ensure strictly single canonical/meta tags in <head> and immediate title sync without detaching React-managed nodes
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (fullTitle) {
      document.title = fullTitle;
    }
    const existingCanonicals = Array.from(document.querySelectorAll('link[rel="canonical"]'));
    let canonicalLink = existingCanonicals[0] as HTMLLinkElement | undefined;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    if (canonicalLink.getAttribute('href') !== canonicalFullUrl) {
      canonicalLink.setAttribute('href', canonicalFullUrl);
    }
    // Remove only genuine duplicate canonicals beyond the primary tag (and never React-hoisted tags)
    for (let i = 1; i < existingCanonicals.length; i++) {
      const dup = existingCanonicals[i];
      if (dup.parentNode && !Object.keys(dup).some((k) => k.startsWith('__react'))) {
        dup.parentNode.removeChild(dup);
      }
    }
  }, [fullTitle, canonicalFullUrl]);

  const guideForPage = PAGE_EDITORIAL_GUIDES[activeTab];
  const defaultHomeFaqs = [
    {
      question: 'What is SmartPE India?',
      answer:
        'SmartPE India is Your Digital PE Department for CBSE schools in India. Built by L Samy (PE Teacher, 15+ years), it lets PE Teachers, HODs, and Principals generate lesson plans in 60 seconds, run Khelo India fitness calculations, score Class 11-12 30-mark practicals, and create inspection-ready reports.'
    },
    {
      question: 'How does SmartPE India support CBSE Health & Physical Education (HPE + SEWA)?',
      answer:
        'SmartPE India aligns daily lesson plans and term records with CBSE HPE Strands 1 to 4 (Games & Sports, Health & Fitness, SEWA, and Health Cards) as well as Class 11 and 12 30-mark practical award sheets.'
    },
    {
      question: 'Can schools test the Khelo India Calculator and Lesson Planner for free?',
      answer:
        'Yes. PE teachers can try 1 free lesson plan and calculate BMI, 50m dash, and 600m run percentiles free on SmartPE India, and schools can activate a Free 1-Term Pilot across their whole PE department.'
    },
    {
      question: 'Does SmartPE India create inspection-ready reports for CBSE Principals?',
      answer:
        'Yes. The Principal Dashboard aggregates fitness coverage, CBSE 30-mark practical status, and HPE strand records into 1-click printable PDF and CSV inspection summaries.'
    },
    {
      question: 'Is SmartPE India a payment, recharge, or wallet app?',
      answer:
        'No. SmartPE India is a Physical Education platform for schools. Not a payment, recharge or wallet app.'
    }
  ];

  const faqEntities = (seoToolPage?.faqs || resourcePage?.faqs || guideForPage?.faqs || defaultHomeFaqs).map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.answer
    }
  }));

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${CANONICAL_ORIGIN}/#organization`,
        name: 'SmartPE India',
        slogan: 'Plan Smarter. Teach Better.',
        url: CANONICAL_ORIGIN,
        logo: `${CANONICAL_ORIGIN}/logo.png`,
        image: `${CANONICAL_ORIGIN}/logo.png`,
        founder: {
          '@id': `${CANONICAL_ORIGIN}/#founder`
        },
        description:
          'SmartPE India is a Physical Education platform for CBSE schools, not a payment or wallet app. Free PE lesson planner, Khelo India calculator & practical tools.'
      },
      {
        '@type': 'Person',
        '@id': `${CANONICAL_ORIGIN}/#founder`,
        name: 'L. Samy',
        jobTitle: 'Founder & Physical Education Lead',
        worksFor: {
          '@id': `${CANONICAL_ORIGIN}/#organization`
        },
        hasCredential: [
          { '@type': 'EducationalOccupationalCredential', name: 'B.P.E.S' },
          { '@type': 'EducationalOccupationalCredential', name: 'M.P.Ed' },
          { '@type': 'EducationalOccupationalCredential', name: 'M.Phil' },
          { '@type': 'EducationalOccupationalCredential', name: 'PG Diploma in Yoga' }
        ],
        description:
          'PE Teacher with 15+ years experience, holding B.P.E.S, M.P.Ed, M.Phil, and PG Diploma in Yoga.'
      },
      {
        '@type': 'WebSite',
        '@id': `${CANONICAL_ORIGIN}/#website`,
        url: `${CANONICAL_ORIGIN}/`,
        name: 'SmartPE India',
        description:
          'SmartPE India is a Physical Education platform for CBSE schools, not a payment or wallet app.',
        publisher: {
          '@id': `${CANONICAL_ORIGIN}/#organization`
        }
      },
      ...(normalizedSubPath === '/'
        ? [
            {
              '@type': 'SoftwareApplication',
              name: 'SmartPE India',
              applicationCategory: 'EducationalApplication',
              operatingSystem: 'Web, Android, iOS',
              url: CANONICAL_ORIGIN,
              image: `${CANONICAL_ORIGIN}/logo.png`,
              description:
                'SmartPE India is a Physical Education platform for CBSE schools, not a payment or wallet app. Free PE lesson planner, Khelo India calculator & practical tools.',
              publisher: {
                '@id': `${CANONICAL_ORIGIN}/#organization`
              },
              offers: [
                {
                  '@type': 'Offer',
                  name: 'Founding Educator Pass',
                  price: '0',
                  priceCurrency: 'INR',
                  description: 'Free for 1 year for individual PE teachers, active automatically on signup, no card or payment needed'
                },
                {
                  '@type': 'Offer',
                  name: 'PE Teacher Pro (Annual)',
                  price: '299',
                  priceCurrency: 'INR',
                  description: 'Optional individual Pro pass at 299 INR per year after the free founding year'
                },
                {
                  '@type': 'Offer',
                  name: 'School / Institution Pass (Annual)',
                  price: '1999',
                  priceCurrency: 'INR',
                  description: 'Whole-school pass at 1999 INR per year after a free 1-term pilot, purchase order and invoice available'
                }
              ]
            }
          ]
        : []),
      ...(eventMeta ? [buildTournamentEventJsonLd(CANONICAL_ORIGIN)] : []),
      ...(seoToolPage
        ? [
            {
              '@type': 'WebApplication',
              name: seoToolPage.navLabel,
              url: canonicalFullUrl,
              description: seoToolPage.description,
              applicationCategory: seoToolPage.applicationCategory,
              operatingSystem: 'All',
              image: ogImage,
              isAccessibleForFree: true,
              offers: {
                '@type': 'Offer',
                price: '0',
                priceCurrency: 'INR'
              },
              publisher: {
                '@id': `${CANONICAL_ORIGIN}/#organization`
              }
            }
          ]
        : []),
      {
        '@type': 'FAQPage',
        mainEntity: faqEntities
      },
      ...(normalizedSubPath !== '/'
        ? [
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: 'Home',
                  item: `${CANONICAL_ORIGIN}/`
                },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: seoToolPage?.navLabel || fullTitle,
                  item: canonicalFullUrl
                }
              ]
            }
          ]
        : [])
    ]
  };

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={metaDescription} />
      <meta name="keywords" content={keywords} />
      <meta name="author" content="L. Samy, Founder & Physical Education Lead, SmartPE India" />
      <meta name="robots" content={robotsSetting} />
      <meta name="googlebot" content={robotsSetting} />

      <meta name="theme-color" content="#0D2B52" />
      <meta property="og:site_name" content="SmartPE India" />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={ogTitle} />
      <meta property="og:description" content={ogDescription} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:secure_url" content={ogImage} />
      <meta property="og:image:type" content="image/png" />
      <meta property="og:image:width" content={String(SEO_SHARE_IMAGE_WIDTH)} />
      <meta property="og:image:height" content={String(SEO_SHARE_IMAGE_HEIGHT)} />
      <meta property="og:image:alt" content={ogImageAlt} />
      <meta property="og:url" content={canonicalFullUrl} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content="@smartpeindia" />
      <meta name="twitter:title" content={ogTitle} />
      <meta name="twitter:description" content={ogDescription} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:image:alt" content={ogImageAlt} />

      <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
    </Helmet>
  );
};

export default SEOHead;
