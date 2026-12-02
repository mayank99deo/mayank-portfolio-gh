// Where each job of a workflow sits on the run graph: its column is the longest chain of `needs` leading to it, its
// row is its place among the jobs in that column, in the order they were written. Pure.
import type { WorkflowJob } from "../../content/schema.ts";

export interface PipelineLayout {
  cols: number;
  rows: number;
  nodes: { id: string; col: number; row: number }[];
  edges: { from: string; to: string }[];
}

export function pipelineLayout(jobs: readonly WorkflowJob[]): PipelineLayout {
  const byId = new Map(jobs.map((j) => [j.id, j]));
  const col = new Map<string, number>();
  const visiting = new Set<string>();
  const depth = (id: string): number => {
    const known = col.get(id);
    if (known !== undefined) return known;
    const job = byId.get(id);
    if (!job) throw new Error(`pipeline: unknown job "${id}"`);
    if (visiting.has(id)) throw new Error(`pipeline: cycle at "${id}"`);
    visiting.add(id);
    const d = Math.max(0, ...(job.needs ?? []).map((n) => depth(n) + 1));
    visiting.delete(id);
    col.set(id, d);
    return d;
  };
  for (const j of jobs) depth(j.id);

  const used: number[] = [];
  const nodes = jobs.map((j) => {
    const c = col.get(j.id) ?? 0;
    const row = used[c] ?? 0;
    used[c] = row + 1;
    return { id: j.id, col: c, row };
  });
  const edges = jobs.flatMap((j) =>
    (j.needs ?? []).map((from) => ({ from, to: j.id })),
  );
  return {
    cols: nodes.length ? Math.max(...nodes.map((n) => n.col)) + 1 : 0,
    rows: Math.max(0, ...used),
    nodes,
    edges,
  };
}
