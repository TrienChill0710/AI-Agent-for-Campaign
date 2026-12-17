import type { StarMapCatalog } from '@makeit-pod/core/artwork/layers/starmap/engine/catalog';

/** Serves `node_modules/d3-celestial/data`, the files a star map draws. */
const CELESTIAL_DATA_PATH = '/api/d3-celestial-data/';

let catalogPromise: Promise<StarMapCatalog> | null = null;

/** The d3-celestial data star maps bake from, fetched once; a failed load is retried next call. */
export function loadStarMapCatalog(): Promise<StarMapCatalog> {
  const load = (file: string) =>
    fetch(`${CELESTIAL_DATA_PATH}${file}`).then((response) => {
      if (!response.ok) throw new Error(`d3-celestial data ${file}: ${response.status}`);
      return response.json();
    });
  catalogPromise ??= Promise.all([
    load('stars.6.json'),
    load('mw.json'),
    load('constellations.lines.json'),
  ]).then(
    ([stars, milkyWay, constellationLines]) => ({ stars, milkyWay, constellationLines }),
    (error: unknown) => {
      catalogPromise = null;
      throw error;
    },
  );
  return catalogPromise;
}

/** Starts loading the catalog before a star map is added, so the first one draws sooner. */
export function preloadStarMapCatalog() {
  void loadStarMapCatalog().catch(() => {});
}
