# Plugado

O currículo jogável de Guilherme Ruiz da Silva: uma cidade quase apagada acende quando você pluga o cabo, e a história vai do quarto de criança ao primeiro violão, à televisão, à carreira em tecnologia e ao Pix. Role a página e o Gui atravessa a própria vida.

![Uma avenida molhada à noite, em azul e verde-água, com o nome Guilherme Ruiz em um letreiro aceso que se reflete no chão](public/share/game-pt.jpg)

Endereço: `https://guifami.github.io/`. Quem prefere ler tem três páginas, nos três idiomas:

| Página | Português | Inglês | Espanhol |
|---|---|---|---|
| Perfil, a trajetória completa | `/perfil/` | `/en/profile/` | `/es/perfil/` |
| Em 30 segundos | `/resumo/` | `/en/brief/` | `/es/resumen/` |
| Currículo, para ler e baixar em PDF e Word | `/curriculo/` | `/en/resume/` | `/es/curriculum/` |

Este é um site pessoal, sem vínculo com as empresas, instituições, emissoras e programas citados. Os logotipos de Itaú, Bradesco, USCS, MIT e Insper são de seus donos e só identificam onde o Guilherme trabalhou e estudou. Os ícones das tecnologias e as marcas nos instrumentos, nos amplificadores e no suéter do personagem também são de seus donos, que não têm relação com o site. As pessoas aparecem como bonecos estilizados, em homenagem.

## Rodar

Precisa de Node 24.15 ou mais novo.

```bash
npm ci
npm run build
node e2e/serve.ts
```

O site abre em `http://127.0.0.1:4300`. Para desenvolver, `npm start`.

| Comando | O que faz |
|---|---|
| `npm run build` | revisa o conteúdo, escreve o som e gera as páginas |
| `npm run test:ci` | testes de unidade |
| `npm run e2e` | testes no navegador, com axe, em 1440 e 390 px |
| `npm run sculpt -- pix` | esculpe um cenário e grava a luz em `public/world` |
| `npm run papers` | escreve os currículos em Word |
| `node studio/print.ts badges stills cover share pdf` | refaz selos do Itaú, quadros parados, capa parada, imagens de compartilhamento e currículos em PDF (precisa de placa de vídeo e do Chrome) |
| `node studio/shoot.ts troca:4` | fotografa um cenário na posição pedida, em `studio/out` |
| `node studio/passes.ts` | confere se braços, pernas ou cabelo atravessam o instrumento ou a mochila de quem os leva nas costas |
| `node e2e/measure.ts load` ou `run` | mede carregamento ou fluidez |

## Como funciona

- **O estado do mundo é uma função pura da posição.** Rolar para trás desfaz tudo. A rolagem é a do navegador.
- `content/`: fatos e projetos em três idiomas, cada um com fonte. Texto sem fonte, sem tradução, com mais de 25 palavras ou "a confirmar" quebra o build.
- **Currículos**: `content/resume.json` é a única fonte. Dela saem nove versões (Tech Lead, Backend Java, IA e observabilidade, em três idiomas), a página e o `resume.json` do padrão aberto. São em coluna única, sem tabela, imagem nem cabeçalho, para que os sistemas de triagem leiam tudo. Mudou o arquivo? Rode `node studio/content.ts` e `node studio/print.ts pdf`: o build recusa um PDF mais velho que os dados.
- **Perfil e 30 segundos**: os textos ficam em `content/profile.json`.
- **Cada fase abre com um checkpoint**, uma placa com o título que resume a etapa. Os textos ficam em `src/app/domain/words.ts`.
- **Entregas com número** usam o campo `metric` do fato, e o cartão mostra o número grande.
- **Habilidades** ficam em `content/skills.json`: `group` é a seção, `level` vai de 1 (iniciante) a 4 (especialista). Sem `group`, a tecnologia não aparece e só ajuda a busca. Mudou? Refaça a parede com `npm run sculpt -- paineis`. O ícone de cada uma vem de `studio/icons.ts`: os do Simple Icons (CC0) e os desenhados aqui.
- **Logotipos** ficam em `public/logos` e têm um interruptor cada em `src/app/domain/brands.ts` (`shown`). Desligado, a página mostra só o nome, e o letreiro 3D vira o nome escrito depois de refazer o cenário (`npm run sculpt -- cidade pix formacao`).
- `src/app/domain/`: regras puras, sem Angular nem navegador. `ports/` e `infrastructure/`: som, memória e redes, atrás de interfaces.
- `src/world/`: o palco em Three.js, com WebGPU e WebGL2 como plano B.
- **A capa aparece antes do 3D.** `public/images/noite-*.webp` é o primeiro quadro do jogo, fotografado do lugar da câmera. O 3D entra por trás dela, sem salto. Mudou a capa? Refaça com `node studio/print.ts cover`.
- **Chão molhado**: `src/world/pond.ts` desenha a cena espelhada, uma vez por quadro, e a pedra lê esse reflexo mais nítido na poça e mais borrado na laje seca. A sombra do letreiro amacia com a distância (`penumbra`, em `src/world/paint.ts`).
- `studio/`: tudo é modelado por código, com funções de distância que viram malha. Não há modelo nem pacote baixado. As únicas imagens são a capa do CD, as telas dos projetos, o diploma, o certificado, os ícones das tecnologias, os dois selos oficiais da AWS e os três do Itaú, redesenhados em vetor (`studio/badges`). O letreiro com o nome é montado em `studio/lettering.ts`.
- **Certificados**: o campo `certificate` do fato aponta para a imagem em `public/images`. No diploma, os dados pessoais e o código de verificação foram cobertos na própria imagem. O original não entra no repositório.
- `src/audio/`: uma composição original, tocada por um AudioWorklet. Cada fase acrescenta uma camada.
- A trilha é original e tocada na hora por `src/audio/band.ts`. A partitura fica em `src/app/domain/score.ts`: um tema só, em doze movimentos, um para cada momento da história. `node studio/audio.ts --listen` grava cada um em `studio/out`.
- Quem prefere menos movimento, ou não tem 3D, recebe a mesma história com quadros parados. Sem JavaScript, o texto continua inteiro.

Não há servidor, banco de dados, chave nem serviço pago. O e-mail da fase de contato é escrito na página e sai do próprio e-mail do visitante, por um link `mailto:` ou pelo Gmail.

## Desempenho

Medido em 30/12/2026 num Mac M4 com Chrome. São números de laboratório: **ainda não foi medido num celular de verdade.**

| Medida | Meta | Resultado |
|---|---|---|
| LCP, tela de celular, CPU 4× mais lenta, 1,6 Mb/s | 2,0 s | 0,3 s |
| CLS | 0,1 | 0 no jogo, 0,002 nas páginas para ler |
| Interação mais lenta no início | 200 ms | 224 ms, com a CPU 4× mais lenta |
| Fotografia da capa na mesma rede | | 1,1 s |
| Primeiro quadro em 3D na mesma rede | | 8,2 s, com a fotografia, o nome e o texto já na tela |
| Fluidez, tela de celular, CPU 4× mais lenta | 60 | 55 a 60 quadros/s, conforme a fase; 45 na abertura, enquanto as próximas cenas carregam |
| Fluidez, 1440 × 810 em 2× | 60 | 57 a 60 quadros/s, conforme a fase |
| Site inteiro | 60 MB | 47 MB |

A CPU foi desacelerada, a placa de vídeo não.

O cenário é dividido em pedaços, e só entra no quadro o que a câmera vê ou o que faz sombra dentro da imagem (`cull`, em `src/world/world.ts`). Na tela de celular são até 56% menos triângulos por quadro. Cada cena é aberta aos poucos, sem travar a que está na tela, e o 3D da capa é pedido enquanto a página ainda acorda (`studio/finish.ts`).

## Para agentes

`/llms.txt`, `/resume.json` (JSON Resume) e um servidor MCP local, sem dependências, com `search_facts` e `get_resume`:

```json
{ "mcpServers": { "plugado": { "command": "node", "args": ["CAMINHO/guifami.github.io/mcp/server.ts"] } } }
```

## Publicação

`site.yml` testa e publica no GitHub Pages a cada mudança em `main`. Em *Settings → Pages*, a origem precisa ser **GitHub Actions**. Os testes que jogam em 3D precisam de placa de vídeo e só rodam localmente.

`repos.yml` procura repositórios públicos novos toda segunda-feira, ou quando for chamado à mão, e abre um pull request com um rascunho. Nunca publica sozinho: a revisão recusa o rascunho até alguém escrever o texto.

- Precisa de *Settings → Actions → General → Allow GitHub Actions to create and approve pull requests*.
- Pull requests abertos pelo próprio GitHub Actions podem não disparar os testes. Um novo commit no ramo resolve.
- **O GitHub desliga agendamentos de repositórios públicos após 60 dias sem atividade.** Para religar: aba *Actions → Projetos novos → Enable workflow*.

## Direitos

A capa do CD *Rock Touché* aparece com autorização de Guilherme. As fontes Anybody e Instrument Sans usam a licença SIL OFL. O restante do repositório ainda não tem licença de uso definida.
