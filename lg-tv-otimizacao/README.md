# Otimização da TV LG 50UN7310PSC (webOS 5)

Guia em quatro etapas para deixar a TV mais rápida, sem anúncios do sistema e com uma tela
única para os streamings. Cada etapa funciona sozinha. Faça na ordem: as primeiras são as mais
fáceis e as que mais aliviam o processador.

| Etapa | O que resolve | Precisa de computador? |
|---|---|---|
| [1. Ajustes no menu da TV](#1-ajustes-no-menu-da-tv-15-minutos) | Rastreamento (ACR), banners e recomendações; deixa a TV mais leve | Não |
| [2. Bloqueio por DNS](#2-bloqueio-de-anúncios-por-dns) | Anúncios e telemetria da LG em toda a TV | Não (opção A) |
| [3. Stream Hub](#3-stream-hub-a-tela-única-dos-seus-streamings) | Hub com todos os streamings, o que está em alta em cada um e a sua lista | Sim, uma vez |
| [4. YouTube sem anúncios](#4-youtube-sem-anúncios) | Propagandas e patrocínios dentro do YouTube | Sim, uma vez |

## O que dá e o que não dá para fazer

- **Dá** para bloquear os anúncios **da LG**: banners da tela inicial, "sugestões", LG Channels
  promovido, e o rastreamento do que você assiste (ACR/Live Plus), que roda o tempo todo em
  segundo plano e consome processador.
- **Dá** para tirar os anúncios **do YouTube**, trocando o app oficial por um da comunidade.
- **Não dá** para tirar anúncios de dentro de Netflix, Prime Video, Max, Globoplay e Disney+ nos
  planos com anúncio. Eles vêm pelo mesmo servidor do vídeo: bloquear um derruba o outro. A única
  saída é o plano sem anúncios de cada serviço.
- **Não dá** para trocar a tela inicial (launcher) da LG sem root. O Stream Hub vira um app
  fixado no primeiro lugar da barra, a um clique do botão Home.

---

## 1. Ajustes no menu da TV (15 minutos)

Abra **Configurações** (botão de engrenagem) > **Todas as configurações**. Os nomes podem mudar um
pouco conforme a versão do firmware; procure pelo termo parecido.

**Privacidade e processamento em segundo plano**

1. **Geral > Sobre esta TV > Contratos do usuário**: desmarque **Informações de visualização**
   (Viewing Information), **Anúncios com base em interesses** e, se não usa comandos de voz,
   **Informações de voz**. Confirme.
2. **Geral > Configurações adicionais > Live Plus**: **Desligado**. É o reconhecimento de
   conteúdo (ACR) que analisa a imagem continuamente. Desligar é o ajuste que mais alivia a TV.
   *(Em alguns firmwares ele fica dentro de Contratos do usuário, no item anterior.)*

**Tela inicial sem propaganda**

3. **Geral > Configurações da tela inicial** (ou **Configurações adicionais > Configurações do
   Home**): desligue **Promoção da tela inicial** (Home Promotion) e **Recomendação de conteúdo**.
4. **Geral > Configurações adicionais > Anúncios / Notificações de recomendação**: desligue
   o que existir.

**Velocidade**

5. **Geral > Início Rápido+** (Quick Start+): **Ligado** para a TV ligar em 2 s. Troca: gasta um
   pouco mais de energia em standby, e a TV quase nunca reinicia de verdade. Por isso:
6. **Uma vez por semana, tire a TV da tomada por 1 minuto.** Limpa a memória de apps que ficaram
   suspensos. É o "reiniciar" que a TV não oferece no menu.
7. **Remova apps que você não usa**: na barra inicial, segure **OK** sobre o app > **Excluir**
   (ou o lápis de edição). Menos apps instalados = menos serviços em segundo plano e mais espaço
   para o sistema.
8. **Suporte > Atualização de software**: deixe **Permitir atualizações automáticas** como
   preferir. Atualizar traz correções de segurança. *Se for tentar root (veja no fim), não
   atualize antes de conferir.*

**Imagem e energia (opcional)**

9. **Imagem > Economia de energia**: **Desligado** ou **Mínimo**. A TV não precisa calcular
   o brilho automático o tempo todo e a imagem fica mais estável.
10. **Geral > Conexão de dispositivos > SIMPLINK (HDMI-CEC)**: desligue se não usa controle de
    outro aparelho pela TV.

---

## 2. Bloqueio de anúncios por DNS

A TV pergunta ao DNS o endereço de cada servidor. Um DNS com filtro responde "não existe" para
os servidores de anúncio, e a TV simplesmente não mostra nada.

### Opção A: AdGuard DNS público (sem instalar nada)

Na TV: **Configurações > Todas as configurações > Geral > Rede > Conexão Wi-Fi** (ou **Conexão
com fio**) > **Configurações avançadas** > **Editar**. Desmarque **Definir automaticamente** e
preencha o DNS:

| Campo | Valor |
|---|---|
| DNS | `94.140.14.14` |
| DNS secundário (se houver) | `94.140.15.15` |

Conecte de novo. O AdGuard DNS já bloqueia os domínios de anúncio mais conhecidos da LG, mas não
deixa você escolher quais.

### Opção B: AdGuard Home, Pi-hole ou NextDNS (controle total)

Se você tem (ou quer ter) um desses filtros na rede de casa, use a lista
[`blocklist-lg.txt`](blocklist-lg.txt) deste repositório. Ela está dividida em níveis:

- **Nível 1 (seguro)**: anúncios da LG e o rastreamento ACR. Ative sempre.
- **Nível 2 (moderado)**: recomendações da tela inicial. Pode deixar partes da tela inicial da
  LG vazias.
- **Opcional**: servidor de atualização de firmware.

Como usar:

- **AdGuard Home**: *Filtros > Regras de filtragem personalizadas*, cole as linhas sem `!`.
- **Pi-hole v6**: *Lists* > adicione a URL "raw" do arquivo no GitHub, ou cole os domínios em
  *Domains > Deny (wildcard)*.
- **NextDNS**: *Denylist* > adicione cada domínio (`lgsmartad.com`, `alphonso.tv`…). O
  NextDNS bloqueia os subdomínios junto.

**Nunca bloqueie `lgappstv.com` nem `lgtvsdp.com`**: a loja de apps, o login na conta LG e as
atualizações de apps param de funcionar.

---

## 3. Stream Hub: a tela única dos seus streamings

O app está em [`../lg-tv-hub`](../lg-tv-hub/README.md). Ele mostra:

- **Seus streamings**: Netflix, Prime Video, Disney+, Max, Globoplay, YouTube, Paramount+,
  Apple TV e Crunchyroll. Detecta quais estão instalados e abre direto, já logado.
- **Em alta em cada serviço**: filmes e séries populares no catálogo **brasileiro** de cada um
  (dados do TMDB), com sinopse e nota. OK abre o app certo e mostra o nome para buscar.
- **Minha lista**: aperte o botão **amarelo** num título para guardar. Fica salva na TV.
- **Todos os apps**: os outros apps instalados, para não precisar da barra da LG.

Foi feito para gastar pouco da TV: sem frameworks, modo leve sem animações, imagens carregadas
só perto do que está em foco, catálogo guardado por 12 horas e relógio pausado quando o hub
está em segundo plano.

### Instalação

1. Faça os passos 1 a 4 de [instalação do hub](../lg-tv-hub/README.md#instalar-na-tv-modo-desenvolvedor-gratuito)
   (conta de desenvolvedor LG, app Developer Mode na TV, CLI no computador e cadastro da TV).
2. *(Opcional, recomendado)* Crie uma chave grátis em
   <https://www.themoviedb.org/settings/api> e cole em `TMDB_API_KEY`, no arquivo
   `lg-tv-hub/config.js`.
3. Rode, nesta pasta:
   ```bash
   ./instalar.sh       # Stream Hub + Homebrew Channel + YouTube sem anúncios (pergunta antes)
   ./instalar.sh hub   # só o Stream Hub
   ```
4. Na TV, abra a barra inicial, segure **OK** no Stream Hub e arraste-o para o **primeiro
   lugar**. A partir daí: botão Home > OK.

### Não perca os apps: renove o modo desenvolvedor

O modo desenvolvedor expira em 50 horas e, quando expira, a TV apaga os apps instalados por ele.
Em vez de abrir o app Developer Mode e apertar **Extend**, agende o script:

```bash
./renovar-devmode.sh   # renova por mais 50 h; a TV precisa estar ligada
```

Instruções para agendar uma vez por dia (Linux, Mac e Windows) estão no topo do arquivo.

---

## 4. YouTube sem anúncios

O [youtube-webos](https://github.com/webosbrew/youtube-webos) é uma versão do app oficial do
YouTube para TV mantida pela comunidade webOS Brew. Ele remove os anúncios, pula patrocínios com
o SponsorBlock e tira os Shorts. O botão **verde** abre as configurações dele.

1. **Remova o YouTube oficial** (segure OK sobre o ícone > Excluir). Os dois usam o mesmo ID de
   app e não convivem.
2. Rode `./instalar.sh` e responda **s** na pergunta do YouTube. Ou, com o Homebrew Channel já
   instalado, abra-o na TV e instale **YouTube AdFree** por lá.

O Stream Hub abre essa versão normalmente pelo bloco do YouTube.

---

## Root (avançado, só se o firmware permitir)

Com root, o Homebrew Channel ganha recursos extras: o modo desenvolvedor deixa de expirar e dá
para bloquear anúncios direto no sistema. Mas as falhas usadas para root na linha webOS 5 foram
corrigidas pela LG nas atualizações mais recentes, então a sua TV só pode ser rooteada se ainda
estiver num firmware antigo.

1. Veja a versão em **Configurações > Geral > Sobre esta TV**.
2. Confira em <https://cani.rootmy.tv> se ela é vulnerável. **Não atualize antes de conferir.**
3. Se for, siga o guia oficial em <https://www.webosbrew.org/rooting/>.

Root é por sua conta e risco e pode afetar a garantia. Tudo nas etapas 1 a 4 funciona sem root.

## Arquivos desta pasta

| Arquivo | O que é |
|---|---|
| `README.md` | Este guia |
| `blocklist-lg.txt` | Lista de domínios para AdGuard Home, Pi-hole ou NextDNS |
| `instalar.sh` | Instala Stream Hub, Homebrew Channel e YouTube sem anúncios pelo modo desenvolvedor |
| `renovar-devmode.sh` | Renova o modo desenvolvedor por mais 50 h (para agendar diariamente) |
