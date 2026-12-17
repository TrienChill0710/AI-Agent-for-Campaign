/* biome-ignore-all lint/performance/noImgElement: reference images are preview assets */
import styles from './ReferencePreview.module.css';

/** A text region on the image, in percent of its width / height. */
export interface PreviewRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ReferencePreviewProps {
  src: string;
  alt?: string;
  regions?: PreviewRegion[];
  /** none: just the image · one: `active` strong, others dashed · all: every region strong. */
  mode?: 'none' | 'one' | 'all';
  /** 0-based region shown strong in `one` mode. */
  active?: number;
}

/** Fiora/Reference preview — the reference image with numbered text regions. */
export function ReferencePreview({
  src,
  alt = 'Reference image',
  regions = [],
  mode = 'none',
  active = 0,
}: ReferencePreviewProps) {
  return (
    <div className={styles.root}>
      <img className={styles.image} src={src} alt={alt} />
      {mode !== 'none' &&
        regions.map((region, index) => {
          const strong = mode === 'all' || index === active;
          return (
            <span
              key={index}
              className={styles.region}
              data-strong={strong || undefined}
              style={{
                left: `${region.x}%`,
                top: `${region.y}%`,
                width: `${region.width}%`,
                height: `${region.height}%`,
              }}
            >
              <span className={styles.number}>{index + 1}</span>
            </span>
          );
        })}
    </div>
  );
}
