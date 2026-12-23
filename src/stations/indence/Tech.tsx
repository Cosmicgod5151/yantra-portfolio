// What Indence is made of: each tool with one line on what it does there.
export const TECH: [name: string, does: string][] = [
  ["BGE-M3", "turns text into numbers for both searches, by meaning and by exact word"],
  ["Qdrant", "keeps the passages and finds close ones fast"],
  ["bge-reranker-v2-m3", "reads a passage and the question together"],
  ["Gemini", "writes the claims, and nothing but the claims"],
  ["Gemini Decision 1", "weighs each claim against its source"],
  ["PyTorch", "runs the search and ranking models"],
  ["FastAPI", "is the server that joins the steps"],
  ["Next.js", "is the page people use"],
  ["SQLite", "keeps the records, ready to move to PostgreSQL"],
  ["Docker", "runs the databases and packs the paper pipeline"],
];
export function Tech({ tools }: { tools: typeof TECH }) {
  return <dl className="tech">{tools.map(([name, does]) => <div key={name}><dt>{name}</dt><dd>{does}</dd></div>)}</dl>;
}
