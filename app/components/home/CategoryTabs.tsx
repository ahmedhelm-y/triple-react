import { Suspense, memo, useCallback, useState, type ReactNode } from 'react';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import type { HomeComponentConfig } from '@salla.sa/twilight-theme-engine/routes/home';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { product as productApi } from '@salla.sa/twilight-theme-engine/api/product';
import { SallaProductsList, ProductsListSkeleton } from '@salla.sa/twilight-components-react';
import { ProductCard } from '../product';
import { pickLang, resolveOption, type MultiLang } from '../../lib/homeBlockData';

/**
 * `category-tabs` home block — a banner with category tabs; tapping a tab swaps
 * the banner and shows that category's products. Port of
 * `triple_twig/src/views/components/home/category-tabs.twig` (the Twig
 * `<triple-category-tabs>` web component becomes React state here). Only the
 * active tab's products are mounted; each other tab loads the first time it
 * opens. Styling: `04-components/category-tabs.scss`.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
type TabRaw = Record<string, any>;

function tabField(tab: TabRaw, key: string): unknown {
  return tab[key] ?? tab[`tabs.${key}`];
}

function categoryId(cat: unknown): number | null {
  if (cat == null) return null;
  if (Array.isArray(cat)) return cat.length ? categoryId(cat[0]) : null;
  if (typeof cat === 'object') {
    const o = cat as Record<string, unknown>;
    if (o.id != null) return Number(o.id);
    if (o.value != null) return Number(o.value);
    return null;
  }
  const n = Number(cat);
  return Number.isNaN(n) ? null : n;
}

/**
 * In-store link to a tab's category. A relative `url` on the picked value is used as-is;
 * otherwise the path is built from the id — the storefront resolves `/<slug>/c<id>` by the
 * id (any slug works), and the engine `Link` adds the store base + locale. An absolute
 * store URL is not used directly, since `Link` would treat it as an external link.
 */
export function categoryPath(id: number | null, label: string, rawUrl: unknown): string {
  if (typeof rawUrl === 'string' && rawUrl.startsWith('/')) return rawUrl;
  if (id != null) {
    const slug = label.trim().replace(/[\s/?#%&]+/g, '-').replace(/^-+|-+$/g, '') || 'category';
    return `/${slug}/c${id}`;
  }
  return '';
}

interface ResolvedCatTab {
  title: string;
  icon?: string;
  banner?: string;
  catId: number | null;
  url: string;
  bannerEyebrow?: string;
  bannerTitle?: string;
  bannerSubtitle?: string;
  bannerButton?: string;
  bannerTextTheme: 'light' | 'dark';
}

export interface CategoryTabsData {
  tabs?: TabRaw[];
  products_limit?: number;
  sticky_tabs?: boolean;
  /** «عرض الكل» button under each tab's products, opening the full category. Default on. */
  show_all_button?: unknown;
  custom_classes?: string;
  position?: number;
  [key: string]: unknown;
}

export const categoryTabsConfig: HomeComponentConfig = {
  className: (data) => {
    const d = data as CategoryTabsData;
    const c = ['s-block', 'category-tabs-block', `category-tabs-${d.position ?? 0}`];
    if (d.custom_classes) c.push(String(d.custom_classes));
    return c.join(' ');
  },
};

/** One tab's products list (mounted the first time the tab opens). */
function CatPanel({ catId, limit }: { catId: number; limit: number }) {
  const loader = useCallback(
    () => productApi.list({ source: 'categories', sourceValue: [catId], perPage: limit }),
    [catId, limit]
  );
  return (
    <Suspense fallback={<ProductsListSkeleton />}>
      <SallaProductsList mode="once" loader={loader}>
        {(items: Product[]) => items.map((item) => <ProductCard key={item.id} product={item} />)}
      </SallaProductsList>
    </Suspense>
  );
}

export const CategoryTabs = memo(function CategoryTabs({ data }: { data: CategoryTabsData }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const limit = data.products_limit ?? 6;
  const sticky = data.sticky_tabs ?? true;
  const showAll = data.show_all_button !== false && data.show_all_button !== 'false';

  const [active, setActive] = useState(0);
  const [opened, setOpened] = useState<Set<number>>(() => new Set([0]));

  const tabs: ResolvedCatTab[] = (data.tabs ?? []).map((item): ResolvedCatTab => {
    const cat = tabField(item, 'category');
    const catObj = (Array.isArray(cat) ? cat[0] : cat) as Record<string, unknown> | undefined;
    const catId = categoryId(cat);
    const title =
      pickLang(tabField(item, 'title') as MultiLang, lang) ||
      String(catObj?.name ?? catObj?.label ?? '');
    const bannerEn = tabField(item, 'banner_en');
    const banner = (lang === 'en' && bannerEn ? bannerEn : tabField(item, 'banner')) as
      | string
      | undefined;
    const url = categoryPath(catId, title, catObj?.url);
    return {
      title,
      icon: tabField(item, 'icon') as string | undefined,
      banner,
      catId,
      url,
      bannerEyebrow: pickLang(tabField(item, 'banner_eyebrow') as MultiLang, lang) || undefined,
      bannerTitle: pickLang(tabField(item, 'banner_title') as MultiLang, lang) || undefined,
      bannerSubtitle: pickLang(tabField(item, 'banner_subtitle') as MultiLang, lang) || undefined,
      bannerButton: pickLang(tabField(item, 'banner_button') as MultiLang, lang) || undefined,
      bannerTextTheme: resolveOption(tabField(item, 'banner_text_theme'), ['light', 'dark'] as const, 'light'),
    };
  });

  if (!tabs.length) return null;

  const activeTab = tabs[active] ?? tabs[0];

  const select = (i: number) => {
    setActive(i);
    setOpened((prev) => (prev.has(i) ? prev : new Set(prev).add(i)));
  };

  const bannerClass = `category-tabs__banner-link category-tabs__banner-link--${activeTab.bannerTextTheme}`;
  // With a banner button, only the button is the link; an image-only banner stays fully
  // clickable (it has nothing else to click).
  const buttonLink = !!(activeTab.url && activeTab.bannerButton);
  const bannerLink = (children: ReactNode) =>
    activeTab.url && !buttonLink ? (
      <Link className={bannerClass} to={activeTab.url}>
        {children}
      </Link>
    ) : (
      <div className={bannerClass}>{children}</div>
    );

  return (
    <div className="container">
      <div className={`category-tabs${sticky ? ' is-sticky' : ''}`} {...(sticky ? { 'data-sticky': '' } : {})}>
        <div className="category-tabs__area">
          <div className="category-tabs__banner">
            {bannerLink(
              <>
              {activeTab.banner ? (
                <img
                  className="category-tabs__banner-img"
                  src={activeTab.banner}
                  alt={activeTab.title}
                  loading="lazy"
                />
              ) : null}
              {activeTab.bannerEyebrow ||
              activeTab.bannerTitle ||
              activeTab.bannerSubtitle ||
              activeTab.bannerButton ? (
                <div className="category-tabs__banner-overlay">
                  {activeTab.bannerEyebrow ? (
                    <span className="category-tabs__banner-eyebrow">{activeTab.bannerEyebrow}</span>
                  ) : null}
                  {activeTab.bannerTitle ? (
                    <span className="category-tabs__banner-title">{activeTab.bannerTitle}</span>
                  ) : null}
                  {activeTab.bannerSubtitle ? (
                    <span className="category-tabs__banner-subtitle">{activeTab.bannerSubtitle}</span>
                  ) : null}
                  {activeTab.bannerButton ? (
                    buttonLink ? (
                      <Link className="category-tabs__banner-btn" to={activeTab.url}>
                        {activeTab.bannerButton}
                      </Link>
                    ) : (
                      <span className="category-tabs__banner-btn">{activeTab.bannerButton}</span>
                    )
                  ) : null}
                </div>
              ) : null}
              </>
            )}
          </div>

          <div className="category-tabs__tabs">
            <div className="category-tabs__list" role="tablist">
              {tabs.map((tab, i) => (
                <button
                  key={i}
                  type="button"
                  className={`category-tabs__tab ${active === i ? 'is-active' : ''}`}
                  role="tab"
                  aria-selected={active === i ? 'true' : 'false'}
                  onClick={() => select(i)}
                >
                  {tab.icon ? (
                    /^(sicon|ri)-[\w-]+$/.test(tab.icon) ? (
                      // Icon fields hold a sallaicon / Remix class (e.g. `sicon-spray`),
                      // not an image URL -- render the glyph, not a broken <img>.
                      <i className={`category-tabs__icon ${tab.icon}`} aria-hidden="true" />
                    ) : (
                      <img className="category-tabs__icon" src={tab.icon} alt="" loading="lazy" />
                    )
                  ) : null}
                  <span>{tab.title}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="category-tabs__placeholder" hidden />

        <div className="category-tabs__content">
          {tabs.map((tab, i) => (
            <div key={i} className="category-tabs__panel" role="tabpanel" hidden={active !== i}>
              {tab.catId != null && opened.has(i) ? (
                <CatPanel catId={tab.catId} limit={limit} />
              ) : null}
              {showAll && tab.url && opened.has(i) ? (
                <div className="category-tabs__more">
                  <Link className="category-tabs__more-btn" to={tab.url}>
                    <span>{t('blocks.home.display_all', 'عرض الكل')}</span>
                    <i className="sicon-arrow-left ltr:rotate-180" aria-hidden="true" />
                  </Link>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
