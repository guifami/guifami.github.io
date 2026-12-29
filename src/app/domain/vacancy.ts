import { type Fact, LANGUAGES, type Skill, type Words } from './content.ts';
import { WORDS } from './words.ts';

export interface Finding { name: Words; kind: 'met' | 'partial' | 'missing'; evidence: readonly Words[] }

/** What a job post may ask for, how it is usually written, and what of the profile answers it. */
interface Need { name: Words; words: readonly string[]; skills?: readonly string[]; facts?: readonly string[]; near?: readonly string[]; nearFacts?: readonly string[] }
const same = (text: string): Words => ({ pt: text, en: text, es: text });
const say = (pt: string, en: string, es: string): Words => ({ pt, en, es });

export const NEEDS: readonly Need[] = [
  { name: same('Java'), words: ['java'], skills: ['java'] },
  { name: same('Spring Boot'), words: ['spring', 'spring boot', 'springboot'], skills: ['spring'] },
  { name: same('Quarkus'), words: ['quarkus'], skills: ['quarkus'] },
  { name: same('Micronaut'), words: ['micronaut'], near: ['spring', 'quarkus'] },
  { name: same('Kotlin'), words: ['kotlin'], skills: ['kotlin'] },
  { name: same('Go'), words: ['golang', 'go lang', 'linguagem go', 'go developer', 'em go', 'in go', 'en go'], skills: ['go'] },
  { name: same('Gin'), words: ['gin', 'gin gonic', 'gin-gonic'], skills: ['gin'] },
  { name: same('C# / .NET'), words: ['c#', '.net', 'dotnet', 'asp.net'], skills: ['csharp', 'dotnet'] },
  { name: same('Python'), words: ['python'], skills: ['python'] },
  { name: same('TypeScript / JavaScript'), words: ['typescript', 'javascript', 'ts', 'js'], skills: ['typescript'] },
  { name: same('Node.js'), words: ['node', 'node.js', 'nodejs', 'nestjs'], near: ['typescript'] },
  { name: same('PHP'), words: ['php', 'laravel'] },
  { name: same('Ruby'), words: ['ruby', 'rails'] },
  { name: same('Rust'), words: ['rust'] },
  { name: same('Scala'), words: ['scala'] },
  { name: same('Elixir'), words: ['elixir'] },
  { name: same('Angular'), words: ['angular'], skills: ['angular'] },
  { name: same('React'), words: ['react', 'react.js', 'reactjs', 'next.js', 'nextjs'], near: ['angular', 'typescript'] },
  { name: same('Vue'), words: ['vue', 'vue.js', 'vuejs', 'nuxt'], near: ['angular', 'typescript'] },
  { name: say('Android', 'Android', 'Android'), words: ['android', 'jetpack compose'], skills: ['kotlin'] },
  { name: say('iOS / Swift', 'iOS / Swift', 'iOS / Swift'), words: ['swift', 'swiftui', 'objective-c', 'ios'], nearFacts: ['squad'] },
  { name: say('Flutter / React Native', 'Flutter / React Native', 'Flutter / React Native'), words: ['flutter', 'react native'], near: ['dotnet', 'kotlin'] },
  { name: same('AWS'), words: ['aws', 'amazon web services'], skills: ['aws'], facts: ['aws'] },
  { name: same('AWS Lambda / serverless'), words: ['lambda', 'serverless'], skills: ['lambda'] },
  { name: same('API Gateway'), words: ['api gateway'], skills: ['api-gateway'] },
  { name: same('ECS / EKS'), words: ['ecs', 'eks', 'fargate'], skills: ['ecs', 'eks'] },
  { name: same('S3'), words: ['s3'], skills: ['s3'] },
  { name: same('RDS'), words: ['rds', 'aurora'], skills: ['rds'] },
  { name: same('Azure'), words: ['azure'], near: ['aws'] },
  { name: same('Google Cloud'), words: ['gcp', 'google cloud'], near: ['aws'] },
  { name: same('Docker'), words: ['docker', 'container', 'containers', 'conteiner', 'conteineres', 'contenedores'], skills: ['docker'] },
  { name: same('Kubernetes'), words: ['kubernetes', 'k8s'], skills: ['kubernetes'] },
  { name: same('OpenShift'), words: ['openshift'], near: ['kubernetes'] },
  { name: same('Terraform'), words: ['terraform', 'infraestrutura como codigo', 'infrastructure as code', 'infraestructura como codigo', 'iac'], skills: ['terraform'] },
  { name: say('Microsserviços', 'Microservices', 'Microservicios'), words: ['microsservicos', 'microservicos', 'microservices', 'microservicios', 'microservice'], skills: ['microsservicos'] },
  { name: say('Arquitetura hexagonal, limpa ou DDD', 'Hexagonal or clean architecture, DDD', 'Arquitectura hexagonal, limpia o DDD'), words: ['hexagonal', 'clean architecture', 'arquitetura limpa', 'arquitectura limpia', 'ddd', 'domain-driven design', 'domain driven design', 'ports and adapters'], skills: ['hexagonal'] },
  { name: say('Mensageria e eventos', 'Messaging and events', 'Mensajería y eventos'), words: ['kafka', 'mensageria', 'messaging', 'mensajeria', 'event-driven', 'orientada a eventos', 'eventos', 'pub/sub'], skills: ['kafka'] },
  { name: same('SQS / SNS'), words: ['sqs', 'sns'], skills: ['sqs', 'sns'] },
  { name: same('RabbitMQ'), words: ['rabbitmq', 'activemq'], near: ['kafka', 'sqs'] },
  { name: say('Bancos relacionais', 'Relational databases', 'Bases de datos relacionales'), words: ['sql', 'postgres', 'postgresql', 'mysql', 'oracle', 'sql server', 'banco de dados', 'bancos de dados', 'relational database', 'base de datos'], skills: ['postgresql'] },
  { name: same('NoSQL'), words: ['nosql', 'dynamodb'], skills: ['dynamodb'] },
  { name: same('MongoDB / Cassandra / Redis'), words: ['mongodb', 'mongo', 'cassandra', 'redis'], near: ['dynamodb'] },
  { name: say('Observabilidade', 'Observability', 'Observabilidad'), words: ['observabilidade', 'observability', 'observabilidad', 'datadog', 'grafana', 'prometheus', 'new relic', 'monitoramento', 'monitoring', 'monitoreo', 'tracing', 'opentelemetry', 'mttr'], skills: ['datadog', 'tracing', 'prometheus'], facts: ['observabilidade'] },
  { name: say('CI/CD', 'CI/CD', 'CI/CD'), words: ['ci/cd', 'cicd', 'ci cd', 'github actions', 'jenkins', 'gitlab ci', 'integracao continua', 'continuous integration', 'continuous delivery', 'integracion continua'], facts: ['quebre-minha-producao', 'desmonte-uma-ia'] },
  { name: say('Testes automatizados', 'Automated tests', 'Pruebas automatizadas'), words: ['testes automatizados', 'testes unitarios', 'tdd', 'junit', 'unit tests', 'unit testing', 'automated tests', 'automated testing', 'test automation', 'pruebas unitarias', 'pruebas automatizadas', 'vitest', 'jest'], facts: ['quebre-minha-producao', 'desmonte-uma-ia'] },
  { name: say('IA aplicada e LLMs', 'Applied AI and LLMs', 'IA aplicada y LLM'), words: ['ia', 'ai', 'llm', 'llms', 'inteligencia artificial', 'artificial intelligence', 'ia generativa', 'generative ai', 'genai', 'agentes de ia', 'ai agents', 'langchain', 'openai', 'prompt engineering'], skills: ['ia'], facts: ['incidente', 'pleno'] },
  { name: same('RAG / MCP'), words: ['rag', 'mcp', 'model context protocol', 'embeddings', 'vector database'], skills: ['rag', 'mcp'] },
  { name: same('LangChain4j / Spring AI'), words: ['langchain4j', 'spring ai'], skills: ['langchain4j', 'spring-ai'] },
  { name: same('Fine-Tuning'), words: ['fine-tuning', 'fine tuning', 'finetuning'], skills: ['fine-tuning'] },
  { name: same('Machine learning'), words: ['machine learning', 'aprendizado de maquina', 'aprendizaje automatico', 'deep learning', 'pytorch', 'tensorflow', 'mlops'], skills: ['pytorch'] },
  { name: say('Automação e RPA', 'Automation and RPA', 'Automatización y RPA'), words: ['rpa', 'automacao de processos', 'process automation', 'automatizacion de procesos', 'uipath'], skills: ['rpa'] },
  { name: say('Liderança técnica', 'Technical leadership', 'Liderazgo técnico'), words: ['lideranca', 'lider tecnico', 'tech lead', 'leadership', 'technical lead', 'team lead', 'liderazgo', 'gestao de pessoas', 'people management', 'liderar'], facts: ['squad', 'mit'] },
  { name: say('Mentoria e compartilhamento', 'Mentoring and knowledge sharing', 'Mentoría y difusión'), words: ['mentoria', 'mentoring', 'mentor', 'workshops', 'workshop', 'treinamentos', 'talleres', 'knowledge sharing'], facts: ['workshops', 'pleno'] },
  { name: say('Pix e meios de pagamento', 'Pix and payments', 'Pix y medios de pago'), words: ['pix', 'pagamentos', 'pagamento', 'payments', 'payment', 'pagos', 'meios de pagamento', 'medios de pago', 'fintech', 'banking', 'mercado financeiro', 'financial services', 'servicios financieros', 'instituicao financeira'], facts: ['squad', 'pix-automatico', 'med'] },
  { name: say('Prevenção a fraudes', 'Fraud prevention', 'Prevención de fraudes'), words: ['fraude', 'fraudes', 'fraud', 'antifraude', 'anti-fraud'], facts: ['med'] },
  { name: say('Acessibilidade', 'Accessibility', 'Accesibilidad'), words: ['acessibilidade', 'accessibility', 'accesibilidad', 'wcag', 'a11y'], skills: ['acessibilidade'] },
  { name: say('Microfrontends', 'Microfrontends', 'Microfrontends'), words: ['microfrontend', 'microfrontends', 'micro frontends', 'micro-frontends', 'module federation'], skills: ['microfrontends'] },
  { name: same('REST'), words: ['rest', 'restful', 'api rest', 'rest api', 'apis rest', 'openapi', 'swagger'], facts: ['quebre-minha-producao'] },
  { name: same('GraphQL'), words: ['graphql'] },
  { name: same('gRPC'), words: ['grpc', 'protobuf'] },
  { name: say('Inglês', 'English', 'Inglés'), words: ['ingles', 'english'], facts: ['idiomas'] },
  { name: say('Espanhol', 'Spanish', 'Español'), words: ['espanhol', 'spanish', 'espanol'], facts: ['idiomas'] },
  { name: say('Alemão ou francês', 'German or French', 'Alemán o francés'), words: ['alemao', 'german', 'aleman', 'frances', 'french'] },
  { name: say('Formação em computação', 'Computing degree', 'Formación en computación'), words: ['ciencia da computacao', 'computer science', 'engenharia de software', 'ciencias de la computacion', 'ensino superior', 'graduacao', 'degree', 'bacharelado', 'titulo universitario', 'sistemas de informacao'], facts: ['uscs'] },
  { name: say('Pós-graduação', 'Postgraduate studies', 'Posgrado'), words: ['pos-graduacao', 'pos graduacao', 'mba', 'postgraduate', 'posgrado'], nearFacts: ['insper'] },
  { name: same('Scrum / Kanban'), words: ['scrum', 'kanban', 'metodologias ageis', 'agile', 'metodologias agiles'] },
  { name: same('Data engineering'), words: ['airflow', 'spark', 'databricks', 'etl', 'data engineering', 'engenharia de dados', 'ingenieria de datos', 'snowflake'], near: ['glue'] },
];

export const plain = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** A word on its own: `java` is not in `javascript`, and `c#` still counts. */
export function mentions(text: string, word: string): boolean {
  for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) {
    if (!/[a-z0-9]/.test(text[at - 1] ?? ' ') && !/[a-z0-9+#]/.test(text[at + word.length] ?? ' ')) return true;
  }
  return false;
}

/** A skill as it is in the sections of the page, with its level when it has one. */
export const shelf = (skill: Skill): Words =>
  Object.fromEntries(LANGUAGES.map((l) => [l, `${skill.name[l]} (${skill.level ? WORDS[l].skills.levels[skill.level - 1].toLowerCase() : WORDS[l].page.skills.toLowerCase()})`])) as unknown as Words;

/** Compares a job post with the profile, in the browser of who pastes it. What is not in the profile is said, not hidden. */
export function compare(post: string, facts: readonly Fact[], skills: readonly Skill[]): Finding[] {
  const text = plain(post.slice(0, 40_000));
  const known = (ids: readonly string[] = []) => ids.flatMap((id) => skills.find((s) => s.id === id) ?? []);
  const uses = (ids?: readonly string[]) => [...known(ids).filter((s) => s.group).map(shelf), ...known(ids).flatMap((s) => s.uses.map((u) => u.name))];
  const titles = (ids: readonly string[] = []) => ids.flatMap((id) => facts.find((f) => f.id === id)?.title ?? []);
  const few = (all: readonly Words[]) => [...new Map(all.map((w) => [w.pt, w])).values()].slice(0, 4);
  return NEEDS.filter((need) => need.words.some((w) => mentions(text, w))).map((need) => {
    const met = few([...titles(need.facts), ...uses(need.skills)]);
    if (met.length) return { name: need.name, kind: 'met', evidence: met };
    const near = few([...titles(need.nearFacts), ...(need.near ?? []).flatMap((id) => skills.find((s) => s.id === id)?.name ?? [])]);
    return near.length ? { name: need.name, kind: 'partial', evidence: near } : { name: need.name, kind: 'missing', evidence: [] };
  });
}
