# Stream Hub para TV LG (webOS)

![Prévia](preview.png)

Uma tela única para os seus streamings, feita para webOS 5 (como a LG 50UN7310PSC) e mais novos:

- **Seus streamings**: Netflix, Prime Video, Disney+, Max, Globoplay, YouTube, Paramount+,
  Apple TV e Crunchyroll. O hub lê a lista de apps da TV, mostra primeiro os instalados e abre
  cada um já logado.
- **Em alta · cada serviço**: filmes e séries populares no catálogo **brasileiro** de cada
  streaming instalado, com sinopse, ano e nota (dados do [TMDB](https://www.themoviedb.org)).
- **Minha lista**: botão **amarelo** guarda ou remove o título focado. Fica salva na TV.
- **Todos os apps**: os demais apps instalados, para abrir qualquer coisa sem a barra da LG.

| Botão | Ação |
|---|---|
| Setas | Navegar |
| OK | Abrir o app (num título: abre o serviço certo e mostra o nome para buscar) |
| Amarelo | Adicionar/remover da Minha lista |
| Azul | Atualizar o catálogo agora |
| Voltar | Sair |

Para o guia completo de otimização da TV (bloqueio de anúncios, ajustes de desempenho e YouTube
sem anúncios), veja [`../lg-tv-otimizacao`](../lg-tv-otimizacao/README.md).

## Por que o login fica nos apps oficiais

Nenhum app de terceiros consegue fazer login nesses serviços nem reproduzir o conteúdo deles
dentro de si: os vídeos têm proteção DRM. Também não há como mandar o app da Netflix (ou de
outro serviço) abrir um título pelo nome vindo de fora. Por isso o hub abre o serviço certo e
mostra o nome do título para você buscar.

1. Instale cada app oficial pela **LG Content Store** e faça login **uma vez** em cada um.
2. Depois disso, use o Stream Hub como a sua tela de streamings.

## Configurar (`config.js`)

| Opção | Padrão | Para que serve |
|---|---|---|
| `TMDB_API_KEY` | vazio | Chave grátis do TMDB ([criar aqui](https://www.themoviedb.org/settings/api), "Chave da API v3"). Sem ela, não aparecem as fileiras "Em alta" |
| `REGION` | `BR` | País do catálogo de cada serviço |
| `LANGUAGE` | `pt-BR` | Idioma dos títulos e sinopses |
| `LITE_MODE` | `true` | Sem animações nem sombras: navegação mais fluida em TVs de entrada |
| `ITEMS_PER_ROW` | `16` | Títulos por fileira |
| `CACHE_HOURS` | `12` | Por quanto tempo reaproveitar o catálogo antes de baixar de novo |

### Como o hub economiza a TV

- Sem frameworks: HTML, CSS e JavaScript puros, compatíveis com o Chromium 68 do webOS 5.
- Pôsteres baixados só perto do item em foco, em tamanho reduzido (342 px).
- Catálogo guardado na TV e renovado a cada 12 h, não a cada abertura.
- Só busca o catálogo dos serviços que estão instalados.
- Relógio para quando o hub vai para segundo plano.

## Instalar na TV (modo desenvolvedor, gratuito)

Você precisa de um computador (Windows, Mac ou Linux) com Node.js na **mesma rede** da TV.

1. Crie uma conta em <https://webostv.developer.lge.com> (é grátis).
2. Na TV, instale o app **Developer Mode** pela LG Content Store, entre com essa conta e
   ative **Dev Mode Status** e **Key Server**. A TV reinicia. Anote o IP que aparece no app.
3. No computador, instale a ferramenta de linha de comando da LG:
   ```bash
   npm install -g @webos-tools/cli
   ```
4. Cadastre a TV com o nome `tv` (escolha *add*, informe o IP e use a porta 9922):
   ```bash
   ares-setup-device
   ares-novacom --device tv --getkey   # pede a passphrase mostrada no app Developer Mode
   ```
5. Instale. O jeito mais fácil é o script da pasta de otimização:
   ```bash
   ../lg-tv-otimizacao/instalar.sh hub
   ```
   Ou manualmente, a partir da pasta acima de `lg-tv-hub`:
   ```bash
   ares-package lg-tv-hub
   ares-install --device tv com.briam.streamhub_2.0.0_all.ipk
   ares-launch --device tv com.briam.streamhub
   ```

Na barra inicial da TV, segure **OK** no Stream Hub e mova-o para o primeiro lugar.

> O modo desenvolvedor expira em **50 horas**. Use `../lg-tv-otimizacao/renovar-devmode.sh`
> agendado uma vez por dia, ou abra o app *Developer Mode* e aperte **Extend**.

## Se algum serviço aparecer como "Não instalado"

O hub reconhece os apps pelo nome. Se o nome do app na sua TV for diferente, ajuste a expressão
`match` do serviço em `app.js` (lista `SERVICES`). Para ver o ID de um app, abra-o na TV e rode:

```bash
ares-launch --device tv --running
```

Depois rode `instalar.sh hub` de novo.

## Testar no computador

Abra `index.html?demo` no navegador: aparece com dados de exemplo e dá para navegar com as setas.
No teclado, **Y** faz o papel do botão amarelo e **B** do azul.

## Arquivos

| Arquivo | O que é |
|---|---|
| `appinfo.json` | Manifesto do app webOS (ID, nome, ícones) |
| `index.html` | Estrutura da tela |
| `style.css` | Visual (inclui o modo leve) |
| `app.js` | Navegação, detecção de apps, catálogo TMDB e Minha lista |
| `config.js` | Suas configurações (chave do TMDB, região, modo leve) |
| `icon.png`, `largeIcon.png` | Ícones de 80 px e 130 px |
