/*
 * Configuração do Stream Hub. Edite antes de rodar `ares-package`.
 *
 * TMDB_API_KEY: chave gratuita do The Movie Database, usada para mostrar o que está em alta
 * em cada streaming no Brasil. Crie em https://www.themoviedb.org/settings/api
 * (conta grátis → "API" → "Chave da API (v3 auth)"). Sem chave, o hub mostra só os apps,
 * "Minha lista" e "Todos os apps".
 */
var HUB_CONFIG = {
  TMDB_API_KEY: "",
  REGION: "BR",
  LANGUAGE: "pt-BR",

  // Modo leve: sem animações nem sombras. Deixa a navegação mais fluida na UN7310.
  LITE_MODE: true,

  // Quantos títulos por fileira (menos = mais rápido para carregar).
  ITEMS_PER_ROW: 16,

  // Por quantas horas reaproveitar o catálogo baixado antes de buscar de novo.
  CACHE_HOURS: 12
};
