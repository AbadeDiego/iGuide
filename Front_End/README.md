# iGuide — piloto de Cabrobó, PE

Aplicativo de turismo e memória local em Expo/React Native. O piloto contém 13 histórias geolocalizadas e dez registros complementares do inventário turístico da SEPLAC. O visitante ativa o guia, passa perto de um atrativo e toca no aviso para ouvir a história. As descobertas são registradas no aparelho. Mapa, textos e mídias fazem parte do projeto. O arquivo de demonstração pode ser aberto diretamente no navegador para testar as histórias sem instalar o app.

## Executar

Use Node.js 22 LTS. Na pasta `Front_End/`, execute os comandos abaixo. A configuração da API e do PostgreSQL está no [README da raiz](../README.md).

```bash
npm ci
npm run web
```

O navegador testa o GPS com a página aberta, em HTTPS ou localhost. Abra a aba **Guia**. Na demonstração HTML, toque em **Simular uma visita**. Ao executar pelo Expo, acrescente `?demo=1` ao endereço para simular a chegada em qualquer um dos 13 pontos. A simulação funciona sem GPS e mantém as descobertas de teste apenas durante a sessão.

Para gerar a versão web estática:

```bash
npm run export:web
```

### Android e iOS

Em um computador com o SDK Android e um aparelho ou emulador configurado, execute `npm run android`. Para iOS, use macOS com Xcode e execute `npm run ios`. Esses comandos criam uma versão nativa de desenvolvimento. Para validar a notificação com tela bloqueada, use essa versão em um celular físico.

1. Toque em **Ativar guia** e permita localização e notificações.
2. Para receber avisos com a tela bloqueada, toque em **Avisos com a tela bloqueada** e autorize a localização em segundo plano. No Android, o sistema pode abrir as configurações para esse passo.
3. Percorra um ponto de teste e confira se a notificação abre a história certa. Confira a lista depois de voltar ao aplicativo. As descobertas devem continuar disponíveis.
4. Use **Parar guia** para encerrar o monitoramento.
5. Para repetir o teste desde o início, limpe os dados do app ou reinstale a versão de teste.

Modo avião, economia de bateria, precisão do GPS e configurações do fabricante podem alterar o comportamento em campo. A detecção em segundo plano depende das permissões e do sistema operacional. A navegação pela lista e pelo mapa funciona com o guia desligado.

## Conteúdo e dados

| Ponto geolocalizado | Raio inicial | Página da ficha |
|---|---:|---:|
| Igreja Matriz de Nossa Senhora da Conceição | 100 m | 1 |
| Ponte da Ilha de Assunção | 120 m | 3 |
| Morro da Conceição | 65 m | 4 |
| Mirante e Estátua do Padre Cícero | 65 m | 5 |
| Ilha de Assunção | 80 m | 2 |
| Captação do Eixo Norte da Transposição do Rio São Francisco | 80 m | 6 |
| Arquipélago Fluvial de Cabrobó | 80 m | 7 |
| Morro São José | 80 m | 8 |
| Espaço Gavião | 80 m | 9 |
| Balneário Maria Helloá | 80 m | 10 |
| Balneário Ilha do Sol | 80 m | 11 |
| Balneário Nova Geração | 80 m | 12 |
| Balneário DG | 80 m | 13 |

O PDF anuncia 16 fichas na nota de abertura. No corpo há 13 fichas identificáveis com nome e coordenadas. A página 6 inclui ainda um parágrafo sobre um espaço monumental urbano sem nome ou localização. O guia preserva essa descrição em uma ficha de consulta.

Nove outros lugares aparecem pelo nome, sem coordenadas próprias: Ilha de Nossa Senhora, Ilha Grande, Ilha do Periquito, Morro do Marruá, Igreja Sagrada Família, Templo Matriz da IEADPE, Igreja Batista Missionária, Igreja Nova Unção e AABB Cabrobó. Essas referências aparecem em **Explorar → Outros locais do inventário**. O apêndice também cita festividades e práticas culturais, apresentadas ao final de Explorar. A menção genérica a espaços de eventos da sede não identifica outro estabelecimento individual.

Os nove novos raios de 80 m são iniciais para teste em campo. O mapa municipal usa os dados vetoriais do OpenStreetMap e agrupa marcadores próximos. Em **Centro**, o visitante pode consultar o recorte urbano da versão inicial.

Todas as 13 histórias têm áudio de 60 a 90 segundos, transcrição e curiosidade. A foto de cada ponto é de referência, pois o inventário não confirma a data das imagens. A seção **Foto histórica** aceita um arquivo, descrição e crédito por atrativo. Para acrescentar a imagem, adicione o arquivo em `assets/` e associe `historicPhoto`, `historicPhotoDescription` e `historicPhotoCredit` na entrada correspondente em `src/content.js`.

Antes do piloto público, confirme as coordenadas no local, valide os roteiros com a equipe municipal e confirme as datas e os direitos de uso das fotos. A posição da Matriz e o acesso urbano da Ponte foram estimados a partir dos elementos cartográficos [da Matriz](https://www.openstreetmap.org/way/687644603) e [da travessia](https://www.openstreetmap.org/way/304925024), porque há divergência entre o mapa e as coordenadas do inventário. A confirmação em campo deve também verificar se o aviso da Ponte é recebido em um local seguro, sem pedir que a pessoa pare sobre a travessia. As imagens da ponte e do arquipélago têm a marca Pulsar no arquivo fornecido. A utilização dessas imagens em divulgação pública depende da confirmação de autorização. Recomenda-se substituir a voz de demonstração por narração local revisada antes da divulgação.

Os pontos ficam em `src/stories.json`. A base do mapa contém dados de [OpenStreetMap](https://www.openstreetmap.org/copyright). Os áudios de demonstração foram sintetizados com [Piper, voz pt_BR Faber](https://huggingface.co/rhasspy/piper-voices/blob/main/pt/pt_BR/faber/medium/MODEL_CARD). O app guarda somente os identificadores das histórias desbloqueadas no dispositivo, e a posição usada para detectar proximidade não é enviada para um painel.

O piloto inclui transcrição, descrição das fotos, botões com rótulos e uma lista como alternativa ao mapa. A abrangência desses recursos deve ser avaliada com usuários no piloto. O teste de adoção pode anotar manualmente a ocorrência do aviso no local correto, a abertura da história e a avaliação da experiência.

## Referências técnicas

- [Expo Location](https://docs.expo.dev/versions/latest/sdk/location/)
- [Expo Notifications](https://docs.expo.dev/versions/latest/sdk/notifications/)
- [Expo Audio](https://docs.expo.dev/versions/latest/sdk/audio/)

## Interface mobile

A aba **Explorar** apresenta uma história em destaque e as demais em lista. **Mapa** reúne os pontos geolocalizados no município ou no centro com uma lista equivalente. **Guia** concentra localização, avisos, descobertas e a simulação da demonstração. O conteúdo ocupa uma coluna, com navegação inferior nas áreas seguras do aparelho. Open Sans compõe os títulos e Poppins, os textos e controles. As fontes e licenças estão incluídas em `assets/fonts/`.
