# iGuide Web · Cabrobó

A interface de produção fica em `web/`. O build reutiliza o inventário, as funções de distância, os mapas, as fontes e os 13 áudios de `Front_End`. O aplicativo Expo continua independente. A branch preparada é `main`. Use a raiz do repositório e a opção Docker Compose para implantar a pilha completa. O Dockerfile isolado serve para uma instalação com catálogo estático.

A versão web abre em Explorar. As narrações são públicas. O GPS registra descobertas apenas com a página visível, após o visitante ativar o guia. Progresso e favoritos ficam no armazenamento do navegador, sem sincronização entre aparelhos. Não há favoritos pré-carregados. A base local do mapa funciona offline após a primeira carga. As camadas detalhadas usam OpenStreetMap e exigem internet. Em Guia, o visitante pode baixar as narrações.

## Testar antes da implantação

Na raiz, com Node.js 24, execute

```sh
node web/build.mjs
node --test web/tests/*.test.mjs
node web/server.mjs
```

Abra [localhost na porta 8080](http://localhost:8080). Não abra o HTML diretamente pelo sistema de arquivos. Para executar os testes do navegador em outro terminal, use Python com Playwright e Chromium instalados, depois execute `python web/tests/browser.py`. A variável opcional `CHROMIUM` recebe o caminho do executável. O teste usa uma sessão isolada, localização simulada e armazenamento temporário.

## Coolify na VPS Hostinger

O servidor precisa estar cadastrado e operacional no Coolify. Defina um domínio dedicado com DNS apontado para a VPS e acesso público ao proxy nas portas 80 e 443. Verifique registros IPv6 antigos. Use a raiz do domínio, sem prefixo de caminho. O HTTPS é necessário para GPS e funcionamento offline fora de localhost.

### Alternativa com catálogo estático

Crie um projeto e um recurso de aplicação a partir do repositório atualizado. Confira se a revisão selecionada inclui o Dockerfile da raiz. Escolha a modalidade Dockerfile.

| Campo | Valor |
| --- | --- |
| Diretório base | `/` |
| Dockerfile | `/Dockerfile` |
| Porta interna HTTP | `8080` |
| Domínio | URL HTTPS do domínio escolhido |
| Verificação de saúde | `GET /healthz`, HTTP 200 |
| Variáveis obrigatórias | Nenhuma |
| Volumes obrigatórios | Nenhum |

Mantenha o proxy do Coolify responsável pelo certificado. Não publique a porta 8080 diretamente no host. O Dockerfile compila e executa os testes antes de montar a imagem de execução. A aplicação lê o catálogo incluído e não requer credenciais. Para atualizar o conteúdo, revise os arquivos de origem, valide as mídias correspondentes e faça um novo deploy. Se já existir uma API privada, configure `CATALOG_API` com a URL interna terminada em `/api/v1`. O servidor acrescenta `/stories`.

### Implantação recomendada com PostgreSQL

Use um recurso de aplicação com origem Git. Escolha Docker Compose, base `/` e arquivo `/compose.coolify.yaml`. Não selecione o Compose de desenvolvimento do backend. Crie um segredo persistente `POSTGRES_PASSWORD` de 32 bytes aleatórios em hexadecimal, por exemplo com `openssl rand -hex 32`. Guarde-o no Coolify e no cofre da operação. O formato hexadecimal permite interpolar o valor na URL do Prisma.

Atribua o domínio HTTPS somente ao serviço `web`, porta 8080. Mantenha API e banco na rede privada. Confira o volume `iguide_pg` e programe backups externos com restauração testada. O serviço `api` aplica as migrações com Prisma antes da inicialização. Reiniciar com uma nova variável de senha não troca a senha de um volume existente.

O servidor web consulta a API internamente e expõe a lista em `/api/v1/stories` e o estado do banco em `/api/v1/health`. Verifique também `/api/v1/health` na porta 3000 dentro do serviço da API. Para acesso entre origens à API a partir de outros sites, defina CORS_ORIGINS no serviço api com origens HTTPS separadas por vírgulas. A web usa a mesma origem e dispensa essa configuração. O healthcheck web comprova somente a disponibilidade da web. Em caso de falha na API, o navegador mantém o último catálogo válido ou o catálogo incluído. Não há painel administrativo. Novas mídias exigem um novo build.

## Aceite e operação

1. Revise os logs dos builds e o estado dos contêineres. Confira o certificado HTTPS, o redirecionamento HTTP, `/healthz` e as 23 entradas em `/api/v1/stories`. Na opção com banco, confirme as cinco migrações e o estado da API.
2. Teste em Safari no iPhone e Chrome no Android. Negue e depois permita a localização. Compare a posição no mapa e os raios em campo. Confira a descoberta de cada ponto em local seguro. Com a tela bloqueada ou a página oculta, não há monitoramento contínuo da versão web.
3. Em Guia, baixe os áudios e aguarde a confirmação. Reabra em modo avião e ouça uma história já descoberta. O navegador pode liberar espaço descartando o cache. Ao mudar de domínio, os salvos e descobertas permanecem no domínio antigo.
4. Antes da divulgação, valide em campo as coordenadas, especialmente da Matriz e Ponte, e confirme roteiros e narrações com a equipe municipal. As fotos foram processadas com IA. Confira a fidelidade e obtenha autorização para a divulgação das imagens, sobretudo as da Ponte e do Arquipélago com referência Pulsar. O desbloqueio por localização é uma experiência de visita. As histórias e os arquivos são públicos.
5. Confira a política de retenção de logs da hospedagem. A aplicação não transmite a posição do visitante à API. Salvos e descobertas ficam no navegador.
6. Para reverter a web, reimplante a revisão anterior e feche todas as abas antes de reabrir. Para o banco, faça backup antes de cada migração e valide a compatibilidade da aplicação anterior com o esquema atual. Restaure primeiro em uma instância separada se necessário. Não apague o volume ao reverter.

Documentação do Coolify para [Dockerfile](https://coolify.io/docs/applications/builds/dockerfile) e [Docker Compose](https://coolify.io/docs/applications/build-packs/docker-compose).

## Verificação após iniciar a pilha

Execute dentro do contêiner web. O script interrompe a verificação se o catálogo não vier da API, faltar uma foto ou áudio, ou se o banco estiver indisponível.

```sh
node check-stack.mjs
```

O campo `audioSeconds` informa a duração arredondada e `photoCredit` registra a origem da imagem. A quinta migração adiciona esses campos opcionais sem recriar a tabela. Os 10 registros complementares ficam sem narração. Os arquivos estáticos são publicados junto da web. Revise duração, texto, crédito e forma de onda ao trocar mídias.

## Lia e acessibilidade
O build monta o pacote local da Lia com os arquivos numerados de web/lia. Preserve todos os arquivos e use a raiz do projeto como contexto Docker. A primeira abertura de Libras baixa cerca de 55 MB. Garanta HTTPS, WebGL e WebAssembly. Evite políticas adicionais no proxy que bloqueiem a moldura interna /lia.html. Confira /healthz, /api/v1/health e o player em um celular. A validação linguística por pessoas fluentes em Libras deve anteceder a divulgação pública.
