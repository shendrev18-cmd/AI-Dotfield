// Placeholder selection for the visual pass. Links are from memory and have not been checked.
export const categories = [
  { id: 'all',      label: 'Everything', shape: 'disc',     pattern: 'halo' },
  { id: 'models',   label: 'Models',     shape: 'disc',     pattern: 'radar' },
  { id: 'tools',    label: 'Tools',      shape: 'disc',     pattern: 'checker' },
  { id: 'papers',   label: 'Papers',     shape: 'disc',     pattern: 'rail' },
  { id: 'datasets', label: 'Datasets',   shape: 'triangle', pattern: 'wave' },
  { id: 'courses',  label: 'Courses',    shape: 'triangle', pattern: 'updraft' },
];

const r = (cat, name, about, meta, url) => ({ cat, name, about, meta, url });

export const resources = [
  r('courses', 'Neural Networks: Zero to Hero', 'Andrej Karpathy builds language models from scratch in code.', 'Video series', 'https://karpathy.ai/zero-to-hero.html'),
  r('models', 'Hugging Face Models', 'Browse open model weights by task, with model cards and demos.', 'Model hub', 'https://huggingface.co/models'),
  r('tools', 'llama.cpp', 'Run language models locally in C and C++.', 'Open source', 'https://github.com/ggml-org/llama.cpp'),
  r('papers', 'Attention Is All You Need', 'The 2017 paper that introduced the Transformer.', 'Paper', 'https://arxiv.org/abs/1706.03762'),
  r('datasets', 'Hugging Face Datasets', 'Public datasets you can preview in the browser and load in code.', 'Dataset hub', 'https://huggingface.co/datasets'),
  r('courses', 'Practical Deep Learning for Coders', 'fast.ai teaches by training working models first.', 'Course', 'https://course.fast.ai'),
  r('models', 'Claude', "Anthropic's family of language models.", 'API and app', 'https://claude.com/product/overview'),
  r('models', 'Gemini API', "Google's developer access to its Gemini models.", 'API', 'https://ai.google.dev'),
  r('models', 'OpenAI models', "Reference for the models on OpenAI's API.", 'API', 'https://developers.openai.com/api/docs/models'),
  r('models', 'Ollama library', 'Download open models and run them on your own machine.', 'Local models', 'https://ollama.com/library'),
  r('tools', 'PyTorch', 'A widely used framework for building and training neural networks.', 'Open source', 'https://pytorch.org'),
  r('tools', 'vLLM', 'A server for running language models with high throughput.', 'Open source', 'https://github.com/vllm-project/vllm'),
  r('tools', 'LlamaIndex', 'Tools for parsing documents and connecting them to language models.', 'Open source', 'https://github.com/run-llama/llama_index'),
  r('papers', 'arXiv, machine learning', 'New preprints in cs.LG, before peer review.', 'Preprints', 'https://arxiv.org/list/cs.LG/recent'),
  r('papers', 'Transformer Circuits', 'Research on what happens inside Transformer models.', 'Research thread', 'https://transformer-circuits.pub'),
  r('papers', 'Distill', 'Interactive explanations of machine learning. On hiatus, with an archive of past articles.', 'Archive', 'https://distill.pub'),
  r('datasets', 'Common Crawl', 'An open archive of web crawl data.', 'Web corpus', 'https://commoncrawl.org'),
  r('datasets', 'Kaggle Datasets', 'Community datasets with notebooks that use them.', 'Dataset hub', 'https://www.kaggle.com/datasets'),
  r('datasets', 'OpenML', 'Datasets and benchmark results you can compare across.', 'Dataset hub', 'https://www.openml.org'),
  r('courses', 'Neural networks by 3Blue1Brown', 'Visual explanations of how networks learn.', 'Video series', 'https://www.3blue1brown.com/topics/neural-networks'),
  r('courses', 'Hugging Face LLM Course', 'Working with language models using the Hugging Face libraries.', 'Course', 'https://huggingface.co/learn/llm-course'),
  r('courses', 'CS231n', "Stanford's course on deep learning for computer vision.", 'Course notes', 'https://cs231n.stanford.edu'),
];
