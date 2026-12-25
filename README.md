# iGuide • Cabrobó, PE

Guia de histórias geolocalizadas para smartphones. O morador ou visitante ativa o guia e recebe um aviso ao se aproximar de um dos 13 atrativos geolocalizados. Após o desbloqueio, pode ouvir a narração de 60 a 90 segundos, ler a transcrição e conhecer uma curiosidade local.

```text
backend-nest/       API NestJS, ORM Prisma e migrações PostgreSQL
Front_End/          Aplicativo React Native com Expo
Documentação/       Visão de produto e inventário turístico em PDF
README.md           Instalação e funcionamento
```

## Plataforma web responsiva

Para publicar no Coolify com API e PostgreSQL, selecione Docker Compose e `/compose.coolify.yaml`. Para configurar e testar, consulte [Implantação](IMPLANTACAO.md). Com Node.js 24, execute `node web/build.mjs` e `node web/server.mjs`. Acesse http://localhost:8080. A API é opcional para essa versão.

### Acessibilidade no guia web

- As legendas vêm ativadas no carrossel, em **Conhecer** e em **Salvos**. O botão de acessibilidade do cabeçalho permite desligá-las e ampliar os textos de leitura. As preferências ficam no navegador.
- Em **Conhecer**, **Audiodescrição** pausa a história e lê a descrição da imagem com a voz em português do dispositivo. O texto fica disponível em **Descrição da imagem** mesmo sem voz instalada. As descrições se referem às imagens exibidas, inclusive às reconstruções ilustrativas.
- **Libras** abre o avatar abaixo dos controles do player. Nas 13 histórias narradas, a reprodução começa automaticamente no início do trecho atual. A narração aguarda o primeiro sinal. A legenda permanece até o fim da fala e dos sinais daquele trecho. A pausa, a retomada e a velocidade são compartilhadas. Ao arrastar a barra ou usar os saltos de 10 segundos, a reprodução volta ao início do trecho escolhido. Ocultar a página pausa a reprodução.
- **Tela cheia** destaca o avatar com as legendas e os controles do mesmo player. Após 3,2 segundos de reprodução sem interação, os controles desaparecem e o avatar ocupa a área livre ao redor da faixa de legendas, inclusive no modo horizontal. Toque na tela ou mova o mouse para exibi-los. Eles permanecem visíveis durante a pausa e a navegação por teclado. Use **Sair** ou Esc para voltar. Quando o navegador restringe a tela cheia, o player ocupa a área visível da página.
- Em tela cheia, **Aa** permite escolher o tamanho, o contraste e a posição das legendas. **Superior** coloca o texto acima do avatar e **Inferior** (padrão) o mantém abaixo. Use **OK** para fechar o painel. As preferências ficam neste navegador e se aplicam a todos os atrativos em tela cheia. **CC** mantém o controle separado de exibição das legendas.
- Em **Aa → Cores**, escolha uma das cinco cores ou abra o seletor multicolorido. A transparência do fundo vai de 0% (opaco) a 100% (transparente). O texto mantém a opacidade e recebe contorno quando o contraste é baixo. Selecionar um dos modos de contraste em **Estilo** restaura as cores e a transparência desse modo.
- Para recolher o painel, toque novamente em **Libras** ou use o botão de fechar do VLibras. As dez fichas sem áudio usam a tradução do resumo em tempo real. O avatar requer internet. A transcrição continua disponível sem conexão.

Cada entrada de `web/src/cues.js` contém o tempo inicial em segundos, a legenda e as glosas para o avatar. O texto integral de cada narração foi traduzido automaticamente pelo VLibras e separado em trechos conforme as legendas. O player acompanha o estado e o contador de sinais do widget. A sincronização é por trecho e os tempos são estimados pelas pausas da gravação e pela extensão das frases. Ao trocar uma gravação, revise a transcrição, os tempos e as glosas. Ao trocar uma imagem, revise `web/src/descriptions.js` e o texto alternativo do catálogo. Nenhuma migração de banco é necessária para esses recursos.

Após o build, execute `node --test web/tests/*.test.mjs`. Com o servidor local ativo e o Playwright instalado, execute `python web/tests/browser.py`. O teste simula a voz e verifica o modo sem conexão. Antes da publicação, valide a pronúncia e a leitura com VoiceOver e TalkBack, a sincronização das legendas e a tradução online com pessoas usuárias de Libras, especialmente para os nomes próprios.

## Executar a API

Use Node.js 22 LTS (22.11 ou superior), npm e PostgreSQL. O exemplo usa Docker Compose para subir o banco local. Os comandos pressupõem um terminal na raiz do projeto.

```bash
cd backend-nest
cp .env.example .env
docker compose up -d --wait db
npm ci
npm run migrate
npm run build
npm start
```

Antes de executar os comandos de inicialização, preencha `POSTGRES_PASSWORD` e `DATABASE_URL` no arquivo `backend-nest/.env`. Configure a conexão PostgreSQL com o usuário `iguide`, o banco `iguide` e a mesma senha definida em `POSTGRES_PASSWORD`.

As migrações criam a tabela e carregam as 13 histórias e as dez referências complementares na primeira execução. O Prisma registra as migrações aplicadas, preservando edições posteriores ao executar novamente. Se já tiver PostgreSQL, configure a conexão em `DATABASE_URL` e pule o passo do Compose. O arquivo `.env.example` fornece os nomes das variáveis para configuração local.

| Requisição | Resposta |
|---|---|
| `GET /api/v1/health` | Estado da conexão com o banco |
| `GET /api/v1/stories` | Catálogo em ordem de apresentação, com coordenadas, raios em metros, roteiros e descrições das fotos |
| `GET /api/v1/stories/matriz` | Ficha individual. Um identificador inexistente retorna HTTP 404 |

A URL padrão para conferir o catálogo no computador é `http://localhost:3000/api/v1/stories`.

## Executar o aplicativo

Em outro terminal, a partir da raiz:

```bash
cd Front_End
cp .env.example .env
npm ci
npm start
```

Configure `EXPO_PUBLIC_API_URL` em `Front_End/.env` com a raiz da API, incluindo `/api/v1`. No celular físico, use o endereço do computador na mesma rede, por exemplo `http://192.168.1.20:3000/api/v1`. Para o emulador Android padrão use `http://10.0.2.2:3000/api/v1`. No simulador iOS do mesmo Mac e no navegador do computador, use `http://localhost:3000/api/v1`. Após alterar o endereço da API, reinicie com `npx expo start --clear` e recarregue o aplicativo. Para uma nova exportação com outra URL, use `npx expo export --clear`. Para uma instalação distribuída, configure um endereço HTTPS alcançável pelo aparelho antes de gerar o build.

Para a prévia do Expo, independente da web de produção, execute `npm run web`. Abra a página com `?demo=1` e selecione **Guia → Simular uma visita** para experimentar o desbloqueio. Para avaliar as notificações com tela bloqueada use um build nativo de desenvolvimento e um aparelho físico. Os comandos, permissões e cuidados de campo estão em [Front_End/README.md](Front_End/README.md).

## Catálogo, mídias e funcionamento sem internet

O app abre com as 13 histórias, dez fichas de consulta, fontes, fotografias e áudios instalados. Com a API configurada, consulta o catálogo ao abrir e ao voltar ao primeiro plano. Uma revisão válida é salva no aparelho e usada tanto pela interface quanto pela detecção de proximidade. Se a rede cair, o passeio continua com o último catálogo válido ou com o conteúdo embarcado na primeira abertura. Deixar a URL vazia ativa apenas o catálogo embarcado.

Cada história tem um identificador estável que liga a ficha do banco às mídias locais. A terceira migração amplia o catálogo sem recriar a tabela ou alterar os primeiros quatro pontos. Em uma instalação existente, execute `npm run migrate` em `backend-nest/` e distribua a versão atualizada do app para receber as novas mídias. A inclusão de um novo atrativo ou a troca do áudio exige atualizar as mídias e o catálogo embarcado em `Front_End/src` e `Front_End/assets`, além do banco. Ao editar o roteiro de um áudio, revise também a gravação e sua transcrição. As fotografias históricas seguem aguardando acervo datado e autorizado.

As descobertas já registradas continuam na mesma chave de armazenamento do app. O serviço fornece conteúdo público e não recebe a posição do visitante nem seu histórico de visitas.

## Documentos de produto

- [Visão do iGuide](Documentação/Visao_do_produto_iGuide.pdf) descreve a proposta municipal completa e seus diferenciais. O piloto implementa o recorte de histórias geolocalizadas.
- [Inventário turístico de Cabrobó](Documentação/Inventario_Turistico_Cabrobo_SEPLAC.pdf) é o documento municipal de referência fornecido para a seleção dos pontos.

## Vídeo histórico opcional

Cada história aceita um vídeo curto com imagens do lugar em diferentes épocas. Para associar um vídeo já hospedado, aplique as migrações com `npm run migrate` na pasta `backend-nest/`. Abra `npx prisma studio`, selecione a ficha em `Story` e preencha `videoUrl` com o endereço HTTPS direto do arquivo MP4 e `videoDescription` com uma descrição das imagens e das épocas conhecidas. Prefira MP4/H.264. Salve e reabra o app com a API configurada para atualizar o catálogo. Para retirar o vídeo remoto, limpe os dois campos.

Para distribuir um vídeo que funcione integralmente offline, inclua o MP4 em `Front_End/assets/` e adicione `video: require('../assets/nome-do-arquivo.mp4')` à entrada correspondente em `Front_End/src/content.js`. O arquivo embarcado tem prioridade e requer nova versão do app.

O visitante toca em **Ouvir história** para iniciar a narração. O vídeo acompanha a reprodução com o som desativado. Enquanto o vídeo carrega, se falhar ou quando terminar antes da narração, aparece a foto do atrativo. O player de áudio continua independente. Os registros existentes recebem campos nulos e continuam exibindo a foto.
