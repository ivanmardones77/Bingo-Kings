// Vite resolves these assets at build time, including their production base path.
// Original illustrations remain in src/assets/images; only decorative FX are replaced.
import arenaBackdrop from '../assets/images/medieval_arena_backdrop_1796934007805.jpg';
import championTrophy from '../assets/images/medieval_hero_crest_1796934008131.jpg';
import bingoCardFrame from '../assets/images/medieval_card_frame_1796934008270.jpg';
import bingoTileEnamel from '../assets/images/medieval_tile_slate_1796934008993.jpg';
import bingoFreeEmblem from '../assets/images/medieval_free_crest_1796934009105.jpg';
import relicChalice from '../assets/images/relic_chalice_mana_1796934712934.jpg';
import relicCrown from '../assets/images/relic_dragon_crown_1796934713225.jpg';
import relicHourglass from '../assets/images/relic_hourglass_rune_1796934713379.jpg';
import relicPhoenix from '../assets/images/relic_phoenix_aegis_1796934713860.jpg';
import splashHero from '../assets/images/medieval_splash_hero_1796935334376.jpg';
import fxBingoExplosion from '../assets/royal-fx/burst.webp';
import fxFreezeFrost from '../assets/royal-fx/frost.webp';
import fxInkSplatter from '../assets/royal-fx/ink.webp';
import fxCursedEmber from '../assets/royal-fx/curse.webp';
import fxRunicSparkle from '../assets/royal-fx/spark.webp';
import fxParchmentGlyphs from '../assets/royal-fx/glyphs.webp';

export const GAME_ASSETS = {
  arenaBackdrop, championTrophy, fxBingoExplosion, fxFreezeFrost, fxInkSplatter,
  fxCursedEmber, bingoCardFrame, bingoTileEnamel, bingoFreeEmblem, relicChalice,
  relicCrown, relicHourglass, relicPhoenix, splashHero, fxRunicSparkle, fxParchmentGlyphs,
} as const;
