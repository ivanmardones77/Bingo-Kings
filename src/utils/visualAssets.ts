const image = (filename: string) =>
  `${import.meta.env.BASE_URL}src/assets/images/${filename}`;

export const GAME_ASSETS = {
  arenaBackdrop: image('medieval_arena_backdrop_1796934007805.jpg'),
  championTrophy: image('medieval_hero_crest_1796934008131.jpg'),
  fxBingoExplosion: image('medieval_fx_arcane_burst_1796934009710.jpg'),
  fxFreezeFrost: image('fx_freeze_frost_1796933084056.jpg'),
  fxInkSplatter: image('fx_ink_splatter_1796933083227.jpg'),
  fxCursedEmber: image('fx_cursed_ember_1796933084918.jpg'),
  bingoCardFrame: image('medieval_card_frame_1796934008270.jpg'),
  bingoTileEnamel: image('medieval_tile_slate_1796934008993.jpg'),
  bingoFreeEmblem: image('medieval_free_crest_1796934009105.jpg'),
  relicChalice: image('relic_chalice_mana_1796934712934.jpg'),
  relicCrown: image('relic_dragon_crown_1796934713225.jpg'),
  relicHourglass: image('relic_hourglass_rune_1796934713379.jpg'),
  relicPhoenix: image('relic_phoenix_aegis_1796934713860.jpg'),
  splashHero: image('medieval_splash_hero_1796935334376.jpg'),
  fxRunicSparkle: image('fx_runic_sparkle_1796935333666.jpg'),
  fxParchmentGlyphs: image('fx_parchment_glyphs_1796935334543.jpg'),
} as const;
