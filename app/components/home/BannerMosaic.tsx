import { memo, useMemo, type CSSProperties } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { asUrl, collectionField, pickLang, resolveOption, type MultiLang } from '../../lib/homeBlockData';

/**
 * Banner mosaic (home component: home.banner-mosaic) — `.tr-mosaic`.
 * Port of triple_twig `views/components/home/banner-mosaic.twig` + `04-components/banner-mosaic.scss`.
 * 1–6 banners in one block arranged by a CSS grid preset (row / lead / bento). CSS-only.
 * The section wrapper classes (`tr-mosaic-block banner-mosaic-{position}`) are set in router.tsx.
 */

type Arrangement = 'row' | 'lead' | 'bento';
type Corner = 'sharp' | 'soft' | 'round';
type Gutter = 'none' | 'narrow' | 'wide';
type Flow = 'stack' | 'swipe';

interface TileRaw {
  [key: string]: unknown;
}

export interface BannerMosaicProps {
  data: {
    tiles?: TileRaw[];
    arrangement?: unknown;
    corner?: unknown;
    gutter?: unknown;
    phone_flow?: unknown;
    position?: number;
    [key: string]: unknown;
  };
}

/** Wrapper `<section>` classes for `home.banner-mosaic` (matches the Twig section). */
export const bannerMosaicConfig = {
  className: (data: BannerMosaicProps['data']) =>
    ['s-block', 'tr-mosaic-block', `banner-mosaic-${data.position ?? 0}`, data.custom_classes as string | undefined]
      .filter(Boolean)
      .join(' '),
};

export const BannerMosaic = memo(function BannerMosaic({ data }: BannerMosaicProps) {
  const { i18n } = useTranslation();
  const lang = i18n.language;

  const tiles = useMemo(() => {
    const raw = (data.tiles as TileRaw[]) || [];
    const field = (item: TileRaw, key: string) => collectionField(item, 'tiles', key);
    const str = (item: TileRaw, key: string) => {
      const v = field(item, key);
      return typeof v === 'string' ? v : '';
    };
    const out: {
      picture: string;
      bgColor: string;
      bgColor2: string;
      textTheme: 'light' | 'dark';
      eyebrow: string;
      title: string;
      subtitle: string;
      buttonLabel: string;
      caption: string;
      target: string;
    }[] = [];
    for (const item of raw) {
      const english = str(item, 'picture_english');
      const picture = lang === 'en' && english ? english : str(item, 'picture');
      const bgColor = str(item, 'bg_color');
      const eyebrow = pickLang(field(item, 'eyebrow') as MultiLang, lang);
      const title = pickLang(field(item, 'title') as MultiLang, lang);
      const caption = pickLang(field(item, 'caption') as MultiLang, lang);
      // A tile needs something to show: an image, a background colour, or text.
      if (!picture && !bgColor && !title && !eyebrow && !caption) continue;
      out.push({
        picture,
        bgColor,
        bgColor2: str(item, 'bg_color_2'),
        textTheme: resolveOption(field(item, 'text_theme'), ['light', 'dark'] as const, 'light'),
        eyebrow,
        title,
        subtitle: pickLang(field(item, 'subtitle') as MultiLang, lang),
        buttonLabel: pickLang(field(item, 'button_label') as MultiLang, lang),
        caption,
        target: asUrl(field(item, 'target')),
      });
    }
    return out;
  }, [data.tiles, lang]);

  if (!tiles.length) return null;

  const n = tiles.length;
  const corner = resolveOption(data.corner, ['sharp', 'soft', 'round'] as const, 'soft');
  const gutter = resolveOption(data.gutter, ['none', 'narrow', 'wide'] as const, 'narrow');
  const flow = resolveOption(data.phone_flow, ['stack', 'swipe'] as const, 'stack');
  const picked = resolveOption<Arrangement>(data.arrangement, ['row', 'lead', 'bento'], 'row');
  // A lead needs 2 tiles and a bento 4 — fewer fall back to the simpler arrangement.
  const arrangement: Arrangement = n === 1 ? 'row' : picked === 'bento' && n < 4 ? 'lead' : picked;

  return (
    <div className="container">
      <div
        className={`tr-mosaic tr-mosaic--${arrangement} tr-mosaic--n${n} tr-mosaic--${corner} tr-mosaic--gap-${gutter} tr-mosaic--${flow}`}
        style={{ '--tiles': n } as CSSProperties}
      >
        {tiles.map((tile, i) => {
          const rich = !!(tile.eyebrow || tile.title || tile.subtitle || tile.buttonLabel);
          const fillStyle: CSSProperties | undefined = tile.bgColor
            ? {
                background: tile.bgColor2
                  ? `linear-gradient(135deg, ${tile.bgColor}, ${tile.bgColor2})`
                  : tile.bgColor,
              }
            : undefined;
          // With a button, only the button is the link; without one the whole tile is
          // (an image-only / caption banner would otherwise not be clickable at all).
          const buttonLink = !!(tile.target && tile.buttonLabel);
          const className =
            `tr-mosaic__tile tr-mosaic__tile--${tile.textTheme}` +
            (rich ? ' tr-mosaic__tile--rich' : '') +
            (tile.picture ? '' : ' tr-mosaic__tile--plain') +
            (tile.target ? ' tr-mosaic__tile--linked' : '');
          const inner = (
            <>
              {tile.picture ? (
                <img
                  className="tr-mosaic__img"
                  src={tile.picture}
                  alt={tile.title || tile.caption}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <span className="tr-mosaic__fill" style={fillStyle} aria-hidden="true" />
              )}
              {rich ? (
                <span className="tr-mosaic__overlay">
                  {tile.eyebrow && <span className="tr-mosaic__eyebrow">{tile.eyebrow}</span>}
                  {tile.title && <span className="tr-mosaic__title">{tile.title}</span>}
                  {tile.subtitle && <span className="tr-mosaic__subtitle">{tile.subtitle}</span>}
                  {tile.buttonLabel &&
                    (buttonLink ? (
                      <Link className="tr-mosaic__btn" to={tile.target}>
                        {tile.buttonLabel}
                      </Link>
                    ) : (
                      <span className="tr-mosaic__btn">{tile.buttonLabel}</span>
                    ))}
                </span>
              ) : tile.caption ? (
                <span className="tr-mosaic__caption">
                  <span>{tile.caption}</span>
                  {tile.target && <i className="sicon-arrow-left ltr:rotate-180" aria-hidden="true" />}
                </span>
              ) : null}
            </>
          );
          return tile.target && !buttonLink ? (
            <Link key={i} className={className} to={tile.target}>
              {inner}
            </Link>
          ) : (
            <div key={i} className={className}>
              {inner}
            </div>
          );
        })}
      </div>
    </div>
  );
});
