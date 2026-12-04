export type NodeKind =
  | "client"
  | "edge"
  | "service"
  | "worker"
  | "queue"
  | "cache"
  | "db"
  | "external";

/** A box in an architecture diagram. x/y are its centre in a 1000×520 canvas. */
export type DiagramNode = {
  id: string;
  label: string;
  kind: NodeKind;
  x: number;
  y: number;
  detail: string;
};

export type DiagramEdge = {
  from: string;
  to: string;
  label?: string;
  /** Asynchronous hops (queues, outboxes) are drawn dashed. */
  async?: boolean;
};

export type Diagram = {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
};

export type Metric = {
  value: number;
  label: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
};

export type Decision = {
  title: string;
  body: string;
};

export type Project = {
  slug: string;
  title: string;
  tagline: string;
  year: string;
  role: string;
  summary: string;
  stack: string[];
  metrics: Metric[];
  diagram: Diagram;
  problem: string;
  constraints: string[];
  decisions: Decision[];
  results: string[];
  links?: { repo?: string; live?: string };
};

export type Experience = {
  period: string;
  role: string;
  company: string;
  /** For outsourced roles: the client the work was done for. */
  client?: string;
  /** Path under web/public, shown next to the role; initials are shown when missing. */
  logo?: string;
  location?: string;
  employment?: string;
  summary?: string;
  highlights?: string[];
  skills?: string[];
};

export type StackGroup = {
  name: string;
  items: { name: string; primary?: boolean }[];
};
