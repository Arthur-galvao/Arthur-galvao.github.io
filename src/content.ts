export type Lang = "pt" | "en";
type Text = Record<Lang, string>;

export interface Project {
  id: string;
  title: string;
  tag: Text;
  text: Text;
  href: string;
  live?: string;
  image?: { src: string; alt: Text };
  /** Shown on the stage when there is no picture worth showing. */
  figure?: { value: Text; label: Text };
}

export const links = {
  github: "https://github.com/Arthur-galvao",
  huggingface: "https://huggingface.co/uno-neon",
  x: "https://x.com/mano_galva",
  orcid: "https://orcid.org/0009-0001-8847-5849",
  andres: "https://github.com/XPXXP123",
  dory: "https://github.com/Arthur-galvao/experimentos-llm-local",
  paper: "https://doi.org/10.5281/zenodo.23933335",
  atlantic: "https://atlantic.sh",
  sparks: "https://atlantic.sh/sparks",
  manifesto: "https://atlantic.sh/manifesto",
  source: "https://github.com/Arthur-galvao/Arthur-galvao.github.io",
};

export const projects: Project[] = [
  {
    id: "t3code",
    title: "T3 Code",
    tag: { pt: "Fork, app de desktop e celular", en: "Fork, desktop and mobile app" },
    text: {
      pt: "Meu fork não oficial do app aberto da T3 Tools que comanda vários agentes de código. Acrescentei roteamento de modelos por regras, revisão automática por um segundo modelo, Python persistente e memória compartilhada entre agentes.",
      en: "My unofficial fork of the open-source T3 Tools app that runs several coding agents. I added rule-based model routing, automatic review by a second model, a persistent Python REPL and memory shared across agents.",
    },
    href: "https://github.com/Arthur-galvao/t3code",
    figure: { value: { pt: "1+1", en: "1+1" }, label: { pt: "um modelo escreve, outro revisa", en: "one model writes, another reviews" } },
  },
  {
    id: "lfm3",
    title: "LFM3 Orchestrator",
    tag: { pt: "Modelo treinado e publicado", en: "Trained and released model" },
    text: {
      pt: "Um modelo de 1,7B que decide se pergunta mais ou se passa a tarefa para um agente maior. Roda numa placa de vídeo comum de 8 GB. O registro inclui os experimentos que falharam.",
      en: "A 1.7B model that decides whether to ask for more detail or hand the task to a stronger agent. It runs on an ordinary 8 GB graphics card. The log includes the experiments that failed.",
    },
    href: "https://github.com/Arthur-galvao/lfm3-orchestrator-exp",
    figure: { value: { pt: "1,7B", en: "1.7B" }, label: { pt: "de parâmetros, em 8 GB de vídeo", en: "parameters, on an 8 GB card" } },
  },
  {
    id: "echoflow",
    title: "EchoFlow",
    tag: { pt: "Equipe, Hack Brasil 2026", en: "Team project, Hack Brasil 2026" },
    text: {
      pt: "Um servidor MCP que deixa agentes de IA operarem programas do Windows e do Ubuntu com limites, botão de parada e registro das ações.",
      en: "An MCP server that lets AI agents operate Windows and Ubuntu programs with limits, a stop button and an action log.",
    },
    href: "https://github.com/giuliagranado/EchoFlow",
    live: "https://giuliagranado.github.io/EchoFlow/",
    image: { src: "/shots/echoflow-site.webp", alt: { pt: "Página inicial do EchoFlow, com a simulação de uma execução real.", en: "EchoFlow home page with a replay of a real run." } },
  },
  {
    id: "datawave",
    title: "DataWave",
    tag: { pt: "Equipe, finalista do Porto Hack Santos 2026", en: "Team project, Porto Hack Santos 2026 finalist" },
    text: {
      pt: "Logística portuária com um agente de IA e contas em Python que dá para auditar. Fiz a simulação de risco de atraso e a integração do agente. Ficamos entre as seis equipes finalistas.",
      en: "Port logistics with an AI agent and Python calculations you can audit. I built the delay-risk simulation and the agent integration. We were one of six finalist teams.",
    },
    href: "https://github.com/DataWave-PortoHack-2026/PortoHack-2026",
    figure: { value: { pt: "6", en: "6" }, label: { pt: "equipes na final, e a nossa era uma", en: "teams in the final, ours among them" } },
  },
  {
    id: "sp",
    title: "SP Transparência",
    tag: { pt: "Dados públicos", en: "Public data" },
    text: {
      pt: "Explorador de 213.860 registros abertos de São Paulo que aponta números fora do padrão. Aponta o que merece ser olhado; não acusa ninguém.",
      en: "An explorer of 213,860 open government records from São Paulo that flags unusual numbers. It points at what deserves a closer look; it accuses no one.",
    },
    href: "https://github.com/Arthur-galvao/sp-transparencia",
    live: "https://arthur-galvao.github.io/sp-transparencia/",
    image: { src: "/shots/sp-transparencia.webp", alt: { pt: "Tela inicial do SP Transparência, com 213.860 registros públicos.", en: "SP Transparência start screen, with 213,860 public records." } },
    figure: { value: { pt: "213.860", en: "213,860" }, label: { pt: "registros públicos cruzados", en: "public records cross-checked" } },
  },
  {
    id: "fathom",
    title: "Fathom",
    tag: { pt: "Skill aberta para agentes", en: "Open skill for agents" },
    text: {
      pt: "Um método de pesquisa para agentes de IA: confere os finalistas na fonte primária e diz o que ficou sem cobrir.",
      en: "A research method for AI agents: it checks the finalists at the primary source and says what was left uncovered.",
    },
    href: "https://github.com/Arthur-galvao/fathom",
    figure: { value: { pt: "Fonte", en: "Source" }, label: { pt: "primária antes de qualquer conclusão", en: "first, conclusions later" } },
  },
  {
    id: "memo",
    title: "Community Memo",
    tag: { pt: "Base de conhecimento aberta", en: "Open knowledge base" },
    text: {
      pt: "Um cofre público de Obsidian sobre IA, gerado por scripts e ligado por tema: 2.742 artigos, modelos, bases de dados e repositórios.",
      en: "A public Obsidian vault about AI, generated by scripts and linked by topic: 2,742 papers, models, datasets and repositories.",
    },
    href: "https://github.com/Arthur-galvao/community-memo",
    figure: { value: { pt: "2.742", en: "2,742" }, label: { pt: "artigos de IA catalogados", en: "AI papers catalogued" } },
  },
];

interface Step { year: string; title: Text; text: Text; href?: string; link?: Text }
export const path: Step[] = [
  {
    year: "2027",
    title: { pt: "Formatura em Ciência de Dados, Fatec Rubens Lara", en: "Data Science degree, Fatec Rubens Lara" },
    text: {
      pt: "Curso em andamento em Santos, com conclusão prevista para 2027.",
      en: "Studying in Santos, Brazil. Expected to finish in 2027.",
    },
  },
  {
    year: "2026",
    title: { pt: "Artigo publicado na Revista Datapoint", en: "Paper published in Revista Datapoint" },
    text: {
      pt: "Um estudo em ciência de dados sobre a criminalidade na Baixada Santista entre 2017 e 2024. Sou o segundo de cinco autores.",
      en: "A data science study of crime in the Baixada Santista region between 2017 and 2024. I am the second of five authors.",
    },
    href: links.paper,
    link: { pt: "Ler o artigo", en: "Read the paper (in Portuguese)" },
  },
  {
    year: "2026",
    title: { pt: "Dois hackathons", en: "Two hackathons" },
    text: {
      pt: "Finalista do Porto Hack Santos com o DataWave e participante do Hack Brasil com o EchoFlow.",
      en: "Finalist at Porto Hack Santos with DataWave, and participant at Hack Brasil with EchoFlow.",
    },
  },
  {
    year: "2025",
    title: { pt: "Jogo multiplayer no Roblox", en: "Multiplayer game on Roblox" },
    text: {
      pt: "Reconstruí em TypeScript, com um desenvolvedor sênior, um jogo que começamos em 2023: treino, moeda, progressão e interface.",
      en: "With a senior developer, I rebuilt in TypeScript a game we started in 2023: training, currency, progression and interface.",
    },
  },
];

export const copy = {
  title: { pt: "Arthur Galvão: modelos pequenos e ferramentas para agentes", en: "Arthur Galvão: small models and tools for agents" },
  description: {
    pt: "Portfólio de Arthur Galvão. Treino modelos de linguagem pequenos, construo ferramentas para agentes de IA e meço se funcionou.",
    en: "Portfolio of Arthur Galvão. I train small language models, build tools for AI agents and measure whether it worked.",
  },
  skip: { pt: "Pular para o conteúdo", en: "Skip to content" },
  menu: { pt: "Seções", en: "Sections" },
  nav: {
    work: { pt: "Projetos", en: "Work" },
    atlantic: { pt: "Atlantic", en: "Atlantic" },
    path: { pt: "Trajetória", en: "Path" },
    contact: { pt: "Contato", en: "Contact" },
  },
  hero: {
    text: {
      pt: "Sou Arthur Galvão. Treino modelos de linguagem pequenos, construo ferramentas para agentes de IA e meço se funcionou.",
      en: "I'm Arthur Galvão. I train small language models, build tools for AI agents and measure whether it worked.",
    },
    cta: { pt: "Ver os projetos", en: "See the work" },
    hintMouse: { pt: "Segure o clique no espaço vazio e solte.", en: "Press and hold on empty space, then let go." },
    hintTouch: { pt: "Toque e segure no buraco negro, depois solte.", en: "Touch and hold the black hole, then let go." },
  },
  compress: {
    title: { pt: "O mesmo acerto com 2,4 vezes menos tokens", en: "The same accuracy with 2.4 times fewer tokens" },
    text: {
      pt: "Modelos que raciocinam escrevem muito antes de responder. Treinei o NVIDIA Dory 1.0 4B para pensar em menos palavras, somei uma trava que garante um mínimo de raciocínio e comparei os dois em testes de programação que ele não viu no treino.",
      en: "Reasoning models write a lot before they answer. I trained NVIDIA Dory 1.0 4B to think in fewer words, added a guard that enforces a minimum of reasoning, then compared both on coding tests it had not seen in training.",
    },
    press: { pt: "Comprimir", en: "Compress" },
    undo: { pt: "Soltar de volta", en: "Let it back out" },
    before: { pt: "tokens, Dory original pensando", en: "tokens, original Dory thinking" },
    after: { pt: "tokens, Dory comprimido", en: "tokens, compressed Dory" },
    how: {
      pt: "Raciocínios reais, gerados no meu PC com o modelo em 5 bits e a mesma semente nos dois. Escolhi três de 12 pares, e a compressão varia bastante de um para outro. Na média dos testes, ela é de 4,5 vezes sem a trava, com 86% de acerto no HumanEval+, e de 2,5 vezes com a trava, com 91,5%.",
      en: "Real traces, generated on my PC with a 5-bit model and the same seed for both. I picked three of 12 pairs, and compression varies a lot between them. Across the benchmark it averages 4.5 times without the guard, at 86% on HumanEval+, and 2.5 times with the guard, at 91.5%.",
    },
    examples: { pt: "Escolha o exemplo", en: "Pick an example" },
    read: { pt: "Ler os dois raciocínios inteiros", en: "Read both full traces" },
    table: { pt: "Problemas resolvidos", en: "Problems solved" },
    base: { pt: "Original", en: "Original" },
    ours: { pt: "Comprimido", en: "Compressed" },
    note: {
      pt: "HumanEval+ com 164 problemas e MBPP+ com 378. Trabalho com Andres Arias de Carvalho, artigo em preparação.",
      en: "HumanEval+ has 164 problems and MBPP+ has 378. Done with Andres Arias de Carvalho, paper in preparation.",
    },
    link: { pt: "Código e experimentos", en: "Code and experiments" },
  },
  work: {
    title: { pt: "Projetos", en: "Work" },
    code: { pt: "Código", en: "Code" },
    live: { pt: "Ver no ar", en: "See it live" },
  },
  atlantic: {
    title: "Atlantic",
    lead: {
      pt: "Faço parte da Atlantic, um laboratório independente brasileiro que constrói software eficiente, infraestrutura e modelos de IA.",
      en: "I'm part of Atlantic, an independent Brazilian lab building efficient software, infrastructure and AI models.",
    },
    text: {
      pt: "O projeto em destaque da equipe é o Sparks: programas reais de Linux rodando dentro do navegador.",
      en: "The team's featured project is Sparks: real Linux software running inside the browser.",
    },
    visit: { pt: "Conhecer a Atlantic", en: "Visit Atlantic" },
    sparks: { pt: "Ver o Sparks", en: "See Sparks" },
    manifesto: { pt: "Ler o manifesto", en: "Read the manifesto" },
  },
  path: { title: { pt: "Trajetória", en: "Path" } },
  contact: {
    title: { pt: "Vamos conversar.", en: "Let's talk." },
    text: {
      pt: "Pesquisa em modelos pequenos, ferramentas para agentes ou uma ideia que precisa caber em pouco.",
      en: "Small-model research, tools for agents, or an idea that needs to fit in a little.",
    },
    x: { pt: "Mandar mensagem no X", en: "Message me on X" },
  },
  footer: { pt: "Código deste site", en: "Source of this site" },
  lost: { pt: "Esta página passou do horizonte de eventos.", en: "This page crossed the event horizon." },
} as const;

/** Each word carries its own width: "Muito" is as wide as the font goes, "pouco" as narrow. */
export const headline: Record<Lang, { word: string; width: number }[][]> = {
  pt: [
    [{ word: "Muito", width: 125 }, { word: "cabe", width: 96 }],
    [{ word: "em", width: 80 }, { word: "pouco.", width: 62 }],
  ],
  en: [
    [{ word: "A", width: 125 }, { word: "lot", width: 125 }, { word: "fits", width: 96 }],
    [{ word: "in", width: 86 }, { word: "a", width: 74 }, { word: "little.", width: 62 }],
  ],
};
