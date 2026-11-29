// Content for "Inside the Machine" — edit here without touching animation or 3D code.

export const siteName = 'Inside the Machine';
export const siteTagline = 'A journey into the mind of an AI / ML Engineer.';

/**
 * Switch between procedural SDF/displacement bust ('procedural')
 * and an external model at /public/models/bust.glb ('glb').
 */
export const heroConfig: { source: 'procedural' | 'glb'; glbPath: string } = {
  source: 'procedural',
  glbPath: '/models/bust.glb',
};

export interface NavLink {
  label: string;
  href: string;
}

export const navLinks: NavLink[] = [
  { label: 'About', href: '#about' },
  { label: 'Layers', href: '#flythrough' },
  { label: 'Work', href: '#work' },
  { label: 'Contact', href: '#contact' },
];

export const about = {
  name: 'Muhammad Akhdaan',
  role: 'AI / ML Engineer',
  location: 'San Francisco, CA',
  focusAreas: [
    'Computer Vision & Multimodal Retrieval',
    'LLMs, Agents & Evaluation Harnesses',
    'Time-Series Forecasting & Uncertainty',
    'MLOps, Inference & Observability',
  ],
  bio: 'Building the infrastructure and models that turn raw data into decisions. I work at the intersection of deep learning, MLOps, and distributed systems — from training billion-parameter models to shipping reliable serving stacks.',
};

export interface SkillGroup {
  category: string;
  items: string[];
}

export const skillGroups: SkillGroup[] = [
  {
    category: 'Modeling',
    items: ['PyTorch', 'TensorFlow', 'JAX', 'scikit-learn', 'Hugging Face'],
  },
  {
    category: 'MLOps',
    items: ['LangChain', 'MLflow', 'Docker', 'Kubernetes', 'AWS / GCP'],
  },
  {
    category: 'Data',
    items: ['SQL', 'FAISS', 'Pinecone', 'Spark', 'Feature Stores'],
  },
  {
    category: 'Languages',
    items: ['Python', 'C++', 'TypeScript', 'CUDA', 'Bash'],
  },
];

export interface Project {
  id: string;
  title: string;
  description: string;
  tags: string[];
  metrics: { value: string; label: string }[];
  stages: string[];
  github: string;
  demo: string;
  caseStudy: string;
}

export const projects: Project[] = [
  {
    id: 'cv-retrieval',
    title: 'Retrieval-Augmented Vision Pipeline',
    description:
      'Multi-modal RAG system grounding a vision-language model in a curated corpus of technical imagery with sub-200ms hybrid search and inline citations.',
    tags: ['PyTorch', 'CLIP', 'FAISS', 'LangChain', 'Docker'],
    metrics: [
      { value: '92%', label: 'Retrieval accuracy' },
      { value: '180ms', label: 'p95 latency' },
      { value: '3.2x', label: 'Throughput vs baseline' },
    ],
    stages: ['DATA', 'TRAIN', 'EVALUATE', 'DEPLOY'],
    github: 'https://github.com/yourname/cv-retrieval',
    demo: 'https://demo.example/cv-retrieval',
    caseStudy: 'https://case.example/cv-retrieval',
  },
  {
    id: 'llm-rag',
    title: 'LLM RAG System for Enterprise Docs',
    description:
      'Production RAG stack over 12M+ documents featuring semantic auto-chunking, hybrid reranking, query routing, and an automated evaluation harness.',
    tags: ['Hugging Face', 'LangSmith', 'Pinecone', 'FastAPI', 'PyTorch'],
    metrics: [
      { value: '12M', label: 'Docs indexed' },
      { value: '95.1', label: 'F1 (eval harness)' },
      { value: '<2s', label: 'Answer time p95' },
    ],
    stages: ['DATA', 'TRAIN', 'EVALUATE', 'DEPLOY'],
    github: 'https://github.com/yourname/llm-rag',
    demo: 'https://demo.example/llm-rag',
    caseStudy: 'https://case.example/llm-rag',
  },
  {
    id: 'timeseries',
    title: 'Time-Series Forecasting Service',
    description:
      'Scalable forecasting API for supply-chain signals with automated model selection, rolling backtesting, and calibrated quantile uncertainty.',
    tags: ['JAX', 'scikit-learn', 'Kubernetes', 'Prometheus', 'Grafana'],
    metrics: [
      { value: '14%', label: 'MSE reduction' },
      { value: '120k', label: 'Forecasts / day' },
      { value: '99.9%', label: 'Uptime SLA' },
    ],
    stages: ['DATA', 'TRAIN', 'EVALUATE', 'DEPLOY'],
    github: 'https://github.com/yourname/forecasting',
    demo: 'https://demo.example/forecasting',
    caseStudy: 'https://case.example/forecasting',
  },
  {
    id: 'mlops',
    title: 'MLflow + K8s MLOps Pipeline',
    description:
      'End-to-end MLOps platform with experiment tracking, model registry, automated CI/CD, and drift detection deployed on GKE with canary rollouts.',
    tags: ['MLflow', 'Kubernetes', 'GitLab CI', 'Evidently', 'Terraform'],
    metrics: [
      { value: '3.8x', label: 'Faster retraining' },
      { value: '<15m', label: 'Pipeline time' },
      { value: '100%', label: 'Models tracked' },
    ],
    stages: ['DATA', 'TRAIN', 'EVALUATE', 'DEPLOY'],
    github: 'https://github.com/yourname/mlops-platform',
    demo: 'https://demo.example/mlops',
    caseStudy: 'https://case.example/mlops',
  },
];

export interface ExperienceItem {
  role: string;
  company: string;
  period: string;
  description: string;
}

export const experience: ExperienceItem[] = [
  {
    role: 'Staff Machine Learning Engineer',
    company: 'Platform Labs',
    period: '2023 — Present',
    description:
      'Led the ML platform team. Built the model registry, CI/CD for models, and a forecasting service used by 6 product teams.',
  },
  {
    role: 'Machine Learning Engineer',
    company: 'DataWorks',
    period: '2021 — 2023',
    description:
      'Built and deployed NLP models for document extraction. Shipped a RAG pipeline processing 5M+ documents with 92% retrieval accuracy.',
  },
  {
    role: 'Data Scientist',
    company: 'Insight Analytics',
    period: '2019 — 2021',
    description:
      'Prototyped and deployed time-series forecasting models for supply-chain optimisation. Published two papers on anomaly detection in streaming data.',
  },
];

export interface ResearchItem {
  title: string;
  venue: string;
  year: number;
  summary: string;
}

export const research: ResearchItem[] = [
  {
    title: 'Quantile-based uncertainty for streaming forecasting',
    venue: 'ICML Workshop on ML for Time Series',
    year: 2024,
    summary:
      'Showed that quantile regression heads trained with a pinball loss improve downstream decision quality under distributional shift.',
  },
  {
    title: 'Retrieval quality as a first-class metric for RAG systems',
    venue: 'EMNLP Findings',
    year: 2024,
    summary:
      'Introduced a retrieval-focused evaluation that correlates with end-task success, and released an open benchmark of 10k queries over 1M documents.',
  },
  {
    title: 'Efficient attention with sparse caching for long documents',
    venue: 'NeurIPS Workshop on Efficient Transformers',
    year: 2023,
    summary:
      'Proposed a sparse cache that keeps the most informative attention states, achieving 4x longer context with no drop in generation quality.',
  },
];

export const contact = {
  headline: "Let's build something intelligent.",
  subline:
    "I'm always open to discussing new ML systems, research collaborations, or engineering leadership opportunities.",
  email: 'akhdaan@example.com',
  cvUrl: '/cv-muhammad-akhdaan.pdf',
  socials: [
    { label: 'GitHub', href: 'https://github.com/akhdaan' },
    { label: 'LinkedIn', href: 'https://linkedin.com/in/akhdaan' },
    { label: 'Kaggle', href: 'https://kaggle.com/akhdaan' },
    { label: 'Hugging Face', href: 'https://huggingface.co/akhdaan' },
    { label: 'Google Scholar', href: 'https://scholar.google.com/citations?user=akhdaan' },
  ],
};
