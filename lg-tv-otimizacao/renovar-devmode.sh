#!/usr/bin/env bash
# Renova a sessão do modo desenvolvedor da TV LG por mais 50 horas, sem precisar abrir o app
# "Developer Mode" e apertar "Extend". Sem renovação, a TV apaga os apps instalados por ele
# (Stream Hub, Homebrew Channel, YouTube sem anúncios).
#
# A TV precisa estar ligada e na mesma rede. Agende para rodar uma vez por dia:
#   Linux/Mac (crontab -e):   0 20 * * *  /caminho/para/renovar-devmode.sh >> ~/renovar-tv.log 2>&1
#   Windows: Agendador de Tarefas chamando "C:\Program Files\Git\bin\bash.exe" com este arquivo.
set -euo pipefail
DEVICE="${DEVICE:-tv}"

command -v ares-novacom >/dev/null || { echo "Instale a CLI: npm install -g @webos-tools/cli"; exit 1; }

# O app Developer Mode guarda o token da sessão neste arquivo da TV.
TOKEN="$(ares-novacom --device "$DEVICE" --run 'cat /var/luna/preferences/devmode_enabled' 2>/dev/null | tr -d '[:space:]')"
if [ -z "$TOKEN" ]; then
  echo "$(date '+%F %T') Não consegui ler o token. A TV está ligada e com o modo desenvolvedor ativo?"
  exit 1
fi

RESP="$(curl -fsS "https://developer.lge.com/secure/ResetDevModeSession.dev?sessionToken=${TOKEN}")" || {
  echo "$(date '+%F %T') Falha ao falar com o servidor da LG."; exit 1; }
echo "$(date '+%F %T') Resposta da LG: $RESP"
