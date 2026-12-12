#!/usr/bin/env bash
# Instala na TV LG, pelo modo desenvolvedor:
#   1. Stream Hub (a pasta ../lg-tv-hub deste repositório)
#   2. Homebrew Channel  (loja de apps da comunidade webOS Brew)       [opcional]
#   3. YouTube sem anúncios (webosbrew/youtube-webos, com SponsorBlock) [opcional]
#
# Requisitos no computador: Node.js, curl e a CLI da LG (npm install -g @webos-tools/cli),
# com a TV já cadastrada como "tv" (veja o README). No Windows, rode no Git Bash ou no WSL.
#
# Uso:  ./instalar.sh            -> instala tudo
#       ./instalar.sh hub        -> só o Stream Hub
set -euo pipefail

DEVICE="${DEVICE:-tv}"
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
WHAT="${1:-tudo}"

need() { command -v "$1" >/dev/null 2>&1 || { echo "Falta '$1'. $2"; exit 1; }; }
need ares-install "Instale com: npm install -g @webos-tools/cli"
need curl "Instale o curl."

latest_ipk() { # $1 = dono/repo no GitHub, $2 = padrão preferido no nome do arquivo .ipk
  local urls
  urls="$(curl -fsSL "https://api.github.com/repos/$1/releases/latest" \
    | grep -o '"browser_download_url": *"[^"]*\.ipk"' | sed 's/.*"\(https[^"]*\)"/\1/')" || return 0
  { echo "$urls" | grep -- "$2" || echo "$urls"; } | head -n1
}

install_remote() { # $1 = nome amigável, $2 = repo, $3 = padrão
  echo "==> Baixando $1 (última versão em github.com/$2)"
  local url; url="$(latest_ipk "$2" "$3")"
  [ -n "$url" ] || { echo "   Não achei o .ipk de $1. Baixe manualmente em https://github.com/$2/releases"; return 1; }
  curl -fsSL -o "$WORK/$(basename "$url")" "$url"
  ares-install --device "$DEVICE" "$WORK/$(basename "$url")"
  echo "   $1 instalado."
}

echo "==> Empacotando o Stream Hub"
if ! grep -q 'TMDB_API_KEY: "[^"]' "$HERE/../lg-tv-hub/config.js"; then
  echo "   Aviso: sem TMDB_API_KEY em lg-tv-hub/config.js. O hub funciona, mas sem as fileiras 'Em alta'."
fi
ares-package --outdir "$WORK" "$HERE/../lg-tv-hub" >/dev/null
ares-install --device "$DEVICE" "$WORK"/com.briam.streamhub_*.ipk
echo "   Stream Hub instalado."

if [ "$WHAT" = "tudo" ]; then
  install_remote "Homebrew Channel" "webosbrew/webos-homebrew-channel" "org.webosbrew.hbchannel" || true
  echo
  echo "Para o YouTube sem anúncios: o app da comunidade usa o mesmo ID do YouTube oficial,"
  echo "então o oficial precisa ser removido antes (segure OK sobre o ícone dele > Excluir)."
  read -r -p "Já removeu o YouTube oficial e quer instalar o YouTube sem anúncios? [s/N] " ans
  if [[ "$ans" =~ ^[sS] ]]; then
    install_remote "YouTube sem anúncios" "webosbrew/youtube-webos" "youtube" || true
  fi
fi

ares-launch --device "$DEVICE" com.briam.streamhub >/dev/null 2>&1 || true
echo
echo "Pronto. Lembre de renovar o modo desenvolvedor (./renovar-devmode.sh) para não perder os apps."
