import type { CollectionEntry } from "astro:content";

export type Locale = "en" | "ja" | "zh";
export type WorkSection = "research" | "writing";

type LocalizedText = Record<Locale, string>;
type WorkEntry = CollectionEntry<"works">;

export const projectRoutes: Record<Locale, string> = {
  en: "/projects",
  ja: "/ja/projects",
  zh: "/zh/projects",
};

export const workSectionTitles: Record<Locale, Record<WorkSection, string>> = {
  en: {
    research: "Research and projects",
    writing: "Writing and notes",
  },
  ja: {
    research: "研究・開発",
    writing: "文章作成とノート",
  },
  zh: {
    research: "研究与开发",
    writing: "写作与笔记",
  },
};

export const localizedText = (value: LocalizedText, locale: Locale) => value[locale] ?? value.en;

export const visibleWorks = (works: WorkEntry[], locale: Locale) =>
  works
    .filter((work) => !work.data.visibleIn || work.data.visibleIn.includes(locale))
    .sort((a, b) => {
      // Featured items always sort first
      if (a.data.featured && !b.data.featured) return -1;
      if (!a.data.featured && b.data.featured) return 1;
      if (a.data.featured && b.data.featured) {
        const rank = (a.data.order ?? 999) - (b.data.order ?? 999);
        if (rank !== 0) return rank;
      }
      // For other entries keep the most recent first.
      const diff = b.data.pubDate.valueOf() - a.data.pubDate.valueOf();
      if (diff !== 0) return diff;
      return (a.data.order ?? 0) - (b.data.order ?? 0);
    });

export const worksBySection = (works: WorkEntry[], locale: Locale, section: WorkSection) =>
  visibleWorks(works, locale).filter((work) => work.data.section === section);

export const featuredWorks = (works: WorkEntry[], locale: Locale) =>
  visibleWorks(works, locale).filter((work) => work.data.featured);

// Expand a single string projectUrl into a locale-aware URL.
// Rules:
//   "/blog/foo"     -> en:/blog/foo, ja:/ja/blog/foo, zh:/zh/blog/foo
//   "/projects"     -> en:/projects, ja:/ja/projects, zh:/zh/projects (and similar /cv, /contact)
//   "https://..."   -> same external URL for all locales
//   anything else   -> used as-is
const localizeStringUrl = (url: string, locale: Locale): string => {
  if (locale === "en" || /^https?:\/\//.test(url) || url.startsWith("#") || url.startsWith("mailto:")) {
    return url;
  }
  if (url.startsWith("/blog/") || url === "/blog" || url === "/projects" || url === "/cv") {
    return `/${locale}${url}`;
  }
  return url;
};

const resolveProjectUrl = (
  projectUrl: string | Record<Locale, string> | undefined,
  locale: Locale,
): string | undefined => {
  if (!projectUrl) return undefined;
  if (typeof projectUrl === "string") return localizeStringUrl(projectUrl, locale);
  return projectUrl[locale] ?? projectUrl.en;
};

export const workCard = (work: WorkEntry, locale: Locale, options?: { useSummary?: boolean; url?: string }) => {
  const title = options?.useSummary && work.data.summaryTitle ? work.data.summaryTitle : work.data.title;
  const description = options?.useSummary && work.data.summary ? work.data.summary : work.data.description;

  return {
    title: localizedText(title, locale),
    img: work.data.heroImage,
    desc: localizedText(description, locale),
    url: options?.url ?? (resolveProjectUrl(work.data.projectUrl, locale) ?? projectRoutes[locale]),
    badge: work.data.badge,
  };
};
