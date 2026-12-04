// Tools used at PT Pharos Indonesia and PT Lawencon (placed at PT PNM). `primary: true` is highlighted.

import type { StackGroup } from "./types";

export const stack: StackGroup[] = [
  {
    name: "Backend",
    items: [
      { name: "Go", primary: true },
      { name: "Beego" },
      { name: "Fiber" },
      { name: "GORM" },
      { name: "Microservices" },
      { name: "REST APIs" },
      { name: "gRPC / Protobuf" },
    ],
  },
  {
    name: "Data",
    items: [
      { name: "MySQL", primary: true },
      { name: "SQL Server" },
      { name: "Elasticsearch" },
      { name: "Redis" },
      { name: "Kafka (personal)" },
      { name: "Debezium" },
      { name: "Firebase" },
    ],
  },
  {
    name: "Infra",
    items: [
      { name: "Docker", primary: true },
      { name: "Kubernetes" },
      { name: "GCP" },
      { name: "Jenkins" },
      { name: "GitLab CI" },
    ],
  },
  {
    name: "Observability & quality",
    items: [{ name: "ELK Stack", primary: true }, { name: "Datadog" }, { name: "Grafana" }, { name: "SonarQube" }],
  },
  {
    name: "Tools",
    items: [{ name: "Postman", primary: true }, { name: "Jira" }],
  },
  {
    name: "Frontend",
    items: [{ name: "Next.js", primary: true }, { name: "React" }, { name: "Tailwind CSS" }],
  },
];
