// Diagram coordinates are node centres on a 1000×520 canvas. Columns at
// x = 90 / 290 / 500 / 710 / 910 and rows at y = 80 / 260 / 440 keep boxes
// from overlapping; on phones the diagram is transposed into a vertical flow.

import type { Project } from "./types";

export const projects: Project[] = [
  {
    // Built at PT Lawencon International, placed at PT PNM. From the bsi-api-middleware
    // repo (Beego, JWT, RSA-signed bank calls, Filebeat -> Elasticsearch) and the CV's 40%.
    // The bank is named only in the private CV.
    slug: "banking-middleware",
    title: "Banking Middleware",
    tagline: "Go middleware between PNM and a national Islamic bank, with ELK logging that cut troubleshooting time by 40%.",
    year: "2025–2026",
    role: "Backend engineer",
    summary:
      "A Go (Beego) middleware between PNM's internal systems and a national Islamic bank. I started the service and built its first endpoints: five bank operations behind one JWT-protected API, covering RSA request signing, access tokens, balance inquiry, in-house transfers and transaction history. Every request to the bank is signed and carries a bank-issued token, and every log line is shipped to a central ELK stack.",
    stack: ["Go", "Beego", "REST/HTTP", "JWT", "RSA signatures", "ELK Stack", "Filebeat", "Kubernetes", "Jenkins"],
    metrics: [
      { value: 40, suffix: "%", label: "less time to detect and troubleshoot issues" },
      { value: 5, label: "bank operations behind one API: signing, token, balance, transfer, history" },
    ],
    diagram: {
      nodes: [
        { id: "internal", label: "PNM systems", kind: "client", x: 90, y: 150, detail: "PNM's internal applications. They call the middleware with a JWT instead of integrating with the bank themselves." },
        { id: "api", label: "Middleware API", kind: "service", x: 360, y: 150, detail: "Go service (Beego). Checks the caller's JWT, then exposes five bank operations: RSA request signing, access token, balance inquiry, in-house transfer and transaction history." },
        { id: "bank", label: "Bank API", kind: "external", x: 710, y: 150, detail: "The bank's API. Every request carries an RSA signature (X-SIGNATURE) and a bank-issued access token." },
        { id: "elk", label: "ELK Stack", kind: "db", x: 360, y: 370, detail: "Filebeat ships the middleware's logs to Elasticsearch, searched in Kibana, so a failed call can be traced in one place instead of on the pod." },
      ],
      edges: [
        { from: "internal", to: "api", label: "REST · JWT" },
        { from: "api", to: "bank", label: "signed HTTPS" },
        { from: "api", to: "elk", label: "Filebeat", async: true },
      ],
    },
    problem:
      "PNM's internal systems need to check balances, move money and read transaction history at a national Islamic bank. The bank's API expects RSA-signed requests and its own access tokens, and wiring that into every internal system would spread security-sensitive integration code across them and make a failed call hard to trace.",
    constraints: [
      "Financial transactions must be processed securely and reliably.",
      "Every request to the bank must be RSA-signed and carry a valid bank-issued token.",
      "The API contract is agreed with the bank-side team.",
      "It runs in a regulated financial environment, so problems must be found and explained quickly.",
    ],
    decisions: [
      {
        title: "One middleware in front of the bank",
        body: "Internal systems integrate once, with the middleware's REST API, instead of each one implementing the bank's signing, token and request formats.",
      },
      {
        title: "JWT on every internal call",
        body: "Callers authenticate with a JWT before the middleware talks to the bank on their behalf.",
      },
      {
        title: "Signing and tokens as endpoints",
        body: "RSA signature generation and token retrieval are operations of the middleware itself, so the bank's auth flow lives in one place.",
      },
      {
        title: "Logs shipped to ELK",
        body: "Filebeat sends every log line to Elasticsearch, searched in Kibana. Issues are found from one place instead of on individual pods, which cut detection and troubleshooting time by 40%.",
      },
      {
        title: "Contract agreed with the bank",
        body: "The API contract is defined together with the bank-side team before integration, so both sides build against the same request and response formats.",
      },
      {
        title: "Kubernetes and Jenkins",
        body: "Separate development and production Kubernetes manifests and Jenkins pipelines, so every change goes out the same way.",
      },
    ],
    results: [
      "PNM's internal systems reach the bank's balance, transfer and history operations through one middleware.",
      "Bank requests are signed and authorized in one place.",
      "Centralized ELK logging cut the time to detect and troubleshoot issues by 40%.",
    ],
  },
  {
    // Built at PT Lawencon International, placed at PT PNM. From the dpm_api_dashboard
    // repo: gRPC clients with connection pools, Redis cache + lock, cron snapshots.
    slug: "performance-dashboard",
    title: "Performance Dashboard",
    tagline: "A Go dashboard service that fans out over gRPC to three KPI services, with Redis-cached views and month-end history snapshots.",
    year: "2026",
    role: "Backend engineer",
    summary:
      "PNM's performance-management platform (DPM) runs as seven Go services: auth, master data, annual KPI, individual targets (SKI), special KPI and more. The dashboard service on top of them is largely my work. It calls the three KPI services over pooled gRPC connections and turns their data into progress summaries by unit, approval status and month. Heavy views are precomputed into Redis by a cron job that holds a distributed lock, and month-end snapshots are written to SQL Server.",
    stack: ["Go", "Fiber", "gRPC", "Protobuf", "Redis", "SQL Server", "Cron", "testify"],
    metrics: [
      { value: 7, label: "Go services in the platform" },
      { value: 3, label: "KPI services aggregated over gRPC" },
      { value: 2, suffix: "h", label: "between refreshes of the special-KPI views" },
    ],
    diagram: {
      nodes: [
        { id: "ui", label: "Dashboard UI", kind: "client", x: 90, y: 260, detail: "The web dashboard HR and managers use. It calls the dashboard service over HTTP." },
        { id: "dash", label: "Dashboard API", kind: "service", x: 290, y: 260, detail: "Go service (Fiber). Serves progress summaries by unit, approval status and month. Reads live data from the KPI services over gRPC, cached views from Redis and history from SQL Server." },
        { id: "redis", label: "Redis", kind: "cache", x: 290, y: 80, detail: "Holds precomputed special-KPI views with their last-updated time, and the lock that lets only one instance run a refresh." },
        { id: "sql", label: "SQL Server", kind: "db", x: 290, y: 440, detail: "Month-end progress snapshots for annual KPI, SKI and special KPI, upserted by a cron job so the dashboard can show history month by month." },
        { id: "tahunan", label: "Annual KPI", kind: "service", x: 710, y: 80, detail: "Go service that owns annual KPI data. The dashboard reads it through its gRPC API." },
        { id: "ski", label: "SKI service", kind: "service", x: 710, y: 260, detail: "Go service that owns individual performance targets (SKI). Read over gRPC." },
        { id: "khusus", label: "Special KPI", kind: "service", x: 710, y: 440, detail: "Go service that owns special KPIs. Read over gRPC; its heavier views are precomputed into Redis every two hours." },
      ],
      edges: [
        { from: "ui", to: "dash", label: "HTTP" },
        { from: "dash", to: "tahunan", label: "gRPC" },
        { from: "dash", to: "ski", label: "gRPC" },
        { from: "dash", to: "khusus", label: "gRPC" },
        { from: "dash", to: "redis", label: "cache · lock" },
        { from: "dash", to: "sql", label: "snapshots" },
      ],
    },
    problem:
      "HR needs one view of performance across annual KPIs, individual targets and special KPIs, but each lives in its own service with its own data. Computing every summary on request would hit three services on each page load, and month-by-month progress is lost unless someone records it.",
    constraints: [
      "Data stays owned by the KPI services; the dashboard reads it through their gRPC APIs.",
      "Summaries must break down by unit, approval status and month.",
      "Expensive views should not be recomputed on every request.",
      "The service runs as more than one instance, so a scheduled job must not run twice at once.",
    ],
    decisions: [
      {
        title: "gRPC with connection pools",
        body: "The dashboard talks to the annual KPI, SKI and special KPI services through generated gRPC clients over pooled connections, instead of reading their databases.",
      },
      {
        title: "Precomputed views in Redis",
        body: "A cron job rebuilds the heavy special-KPI views every two hours and stores them in Redis with a last-updated time, so requests read a ready answer.",
      },
      {
        title: "A distributed lock on refreshes",
        body: "Before a refresh, the job takes a Redis lock with a TTL. Other instances see the lock and skip, so the same work never runs twice.",
      },
      {
        title: "Month-end snapshots",
        body: "robfig/cron has no 'last day of the month', so the job is scheduled on days 28 to 31 and the use case checks for the last day before upserting snapshots into SQL Server.",
      },
      {
        title: "Jobs that fail safely",
        body: "Every cron job runs with a timeout, recovers from panics and is skipped if the previous run is still going.",
      },
      {
        title: "Tests that control time",
        body: "Unit tests use testify and miniredis, and the clock is injectable, so month-end behaviour can be tested on any day.",
      },
    ],
    results: [
      "HR sees annual KPI, SKI and special KPI progress in one dashboard, by unit and approval status.",
      "Heavy special-KPI views are served from Redis and refreshed every two hours by one instance at a time.",
      "Monthly progress history is recorded automatically at month end.",
    ],
  },
  {
    // Built at PT Pharos Indonesia.
    slug: "back-office",
    title: "Back Office",
    tagline: "Sales, inventory and logistics as Go microservices behind a JWT + RBAC gateway, fed by the POS.",
    year: "2022–2024",
    role: "Full-stack engineer",
    summary:
      "The services behind the POS. Every transaction from the outlets lands in a sales service, which hands it on to inventory and logistics over REST. Inventory also records every stock movement (transfers in/out between locations) and stock opname. Each service is written in Go and owns its own database, and each has its own Next.js admin app: sales (where sales are turned into tax invoices, faktur pajak), inventory and logistics. Both the POS and the admin apps reach the services through an API gateway that checks their JWT and role-based permissions.",
    stack: ["Go", "Next.js", "REST/HTTP", "Microservices", "API gateway", "JWT", "RBAC", "Database per service"],
    metrics: [
      { value: 3, label: "Go services: sales, inventory, logistics" },
      { value: 30, prefix: "~", suffix: "k", label: "POS transactions received per day" },
      { value: 3, label: "stock movements: transfer in, transfer out, opname" },
    ],
    diagram: {
      nodes: [
        { id: "pos", label: "POS", kind: "client", x: 90, y: 260, detail: "The point-of-sale system from project 04. Completed transactions from about 400 outlets are sent with a JWT through the API gateway to the sales service." },
        { id: "sales", label: "Sales", kind: "service", x: 290, y: 260, detail: "Go service. Receives every POS transaction, records the sale, then calls inventory and logistics so each can do its part. Its data feeds the tax invoices (faktur pajak) made in the sales admin." },
        { id: "salesdb", label: "Sales DB", kind: "db", x: 290, y: 440, detail: "Owned by the sales service only. Other services never read these tables; they ask the sales API." },
        { id: "staff", label: "Admin apps", kind: "client", x: 90, y: 80, detail: "Three Next.js admin apps. Sales admin: turn recorded sales into tax invoices (faktur pajak). Inventory admin: post transfers in/out and stock opname. Logistics admin: follow up on what was sold. Staff log in, get a JWT, and only see the apps and actions their role allows." },
        { id: "gateway", label: "API gateway", kind: "edge", x: 290, y: 80, detail: "Single entry point for the POS and the admin apps. Verifies the JWT, maps the user's role to its permissions, and only forwards requests the role is allowed to make. Rejected requests never reach a service." },
        { id: "inventory", label: "Inventory", kind: "service", x: 500, y: 80, detail: "Go service that owns stock. Sales reduce it; transfers in/out move it between locations; stock opname compares the physical count with the system and records the difference." },
        { id: "inventorydb", label: "Inventory DB", kind: "db", x: 710, y: 80, detail: "Owned by the inventory service only. Stock levels and the history of every movement and opname." },
        { id: "logistics", label: "Logistics", kind: "service", x: 500, y: 440, detail: "Go service. Receives completed sales from the sales service and keeps logistics in line with what was sold." },
        { id: "logisticsdb", label: "Logistics DB", kind: "db", x: 710, y: 440, detail: "Owned by the logistics service only." },
      ],
      edges: [
        { from: "pos", to: "gateway", label: "JWT" },
        { from: "sales", to: "salesdb", label: "write" },
        { from: "sales", to: "inventory", label: "REST" },
        { from: "sales", to: "logistics", label: "REST" },
        { from: "staff", to: "gateway", label: "JWT" },
        { from: "gateway", to: "inventory", label: "stock" },
        { from: "gateway", to: "sales", label: "authorized" },
        { from: "inventory", to: "inventorydb", label: "write" },
        { from: "logistics", to: "logisticsdb", label: "write" },
      ],
    },
    problem:
      "Transactions from roughly 400 outlets have to reach sales, inventory and logistics, and stock does not only move through sales: goods come in and go out, move between locations, and get counted in stock opname. Each area has its own data and rules, and a change in one should not mean redeploying the others.",
    constraints: [
      "Every POS transaction has to end up in sales, inventory and logistics.",
      "Stock must reflect every movement, not just sales: transfers in/out and opname adjustments.",
      "Services must not reach into each other's data directly.",
      "Different staff need different access: not everyone may post a transfer, run an opname or see sales figures.",
    ],
    decisions: [
      {
        title: "One Go service per domain",
        body: "Sales, inventory and logistics are separate Go services with clear boundaries, so each can be changed and deployed on its own.",
      },
      {
        title: "Inventory owns every stock movement",
        body: "Sales, transfers in/out and stock opname all go through the inventory service, so there is one place that knows why stock changed.",
      },
      {
        title: "Database per service",
        body: "Each service owns its database. Others get data through its REST API, never its tables, so a schema change stays inside one service.",
      },
      {
        title: "JWT and RBAC at the gateway",
        body: "The POS and admin-app users authenticate once and carry a JWT. The API gateway checks it and maps the user's role to a list of permissions, so access rules live in one place instead of being repeated in every service.",
      },
      {
        title: "Plain REST between services",
        body: "Services talk over HTTP/REST: easy to debug, easy to test with curl, and no extra infrastructure to run.",
      },
    ],
    results: [
      "POS transactions flow from sales to inventory and logistics without manual hand-offs.",
      "Stock movements and stock opname are recorded in one service with a full history.",
      "Each service owns its data and can be deployed independently.",
      "Sales recorded from the POS can be turned into tax invoices (faktur pajak) straight from the sales admin.",
      "Every request, from the POS or an admin app, is authenticated, and each role only sees and does what its permissions allow.",
    ],
  },
  {
    // Built at PT Pharos Indonesia.
    slug: "pos",
    title: "POS",
    tagline: "Point of sale for 400 outlets: Redis on the hot path, card payments on EDC.",
    year: "2022–2024",
    role: "Full-stack engineer",
    summary:
      "A Go backend and Next.js cashier app for a multi-outlet point-of-sale system. Redis carries everything a cashier waits on: the product catalog, promo rules, live carts, atomic stock reservations and the pub/sub channel that keeps every outlet in sync. MySQL is the source of truth for products, stock and completed sales. Card payments run on EDC terminals linked to the cashier app, and every service logs to GCP Cloud Logging for monitoring.",
    stack: ["Go", "Next.js", "Redis", "Redis Pub/Sub", "MySQL", "EDC integration", "GCP Cloud Logging"],
    metrics: [
      { value: 400, label: "outlets running the POS" },
      { value: 30, prefix: "~", suffix: "k", label: "transactions per day" },
      { value: 5, label: "jobs Redis does: catalog, promos, carts, locks, pub/sub" },
    ],
    diagram: {
      nodes: [
        { id: "cashier", label: "Cashier app", kind: "client", x: 90, y: 260, detail: "Next.js cashier app on checkout terminals in about 400 outlets. Every scan, cart change and payment goes through the POS API." },
        { id: "edc", label: "EDC terminal", kind: "external", x: 90, y: 440, detail: "Card terminal linked to the cashier app. The POS sends the amount, the EDC reads the card and gets approval from the bank, and the approval code comes back with the sale." },
        { id: "api", label: "POS API", kind: "service", x: 290, y: 260, detail: "Go service. Looks up products, applies promos to the cart total, keeps the cart, reserves stock and records the sale." },
        { id: "promo", label: "Promo cache", kind: "cache", x: 90, y: 80, detail: "Cache-aside: active promo rules are read from Redis when the cart total is calculated. On a miss the API loads them from the database and writes them back to Redis, so the next checkout is a cache hit." },
        { id: "catalog", label: "Catalog cache", kind: "cache", x: 290, y: 80, detail: "Products and prices served from Redis so a barcode scan never waits on the database." },
        { id: "cart", label: "Cart sessions", kind: "cache", x: 290, y: 440, detail: "Each cashier's open cart and session live in Redis hashes with a TTL, so the database only sees completed sales." },
        { id: "stock", label: "Stock lock", kind: "cache", x: 500, y: 80, detail: "Stock is decremented atomically in Redis at checkout. Two cashiers selling the last unit cannot both succeed." },
        { id: "pubsub", label: "Redis Pub/Sub", kind: "queue", x: 500, y: 260, detail: "Price, stock and transaction events are published once and fanned out to everything that needs them." },
        { id: "db", label: "MySQL", kind: "db", x: 500, y: 440, detail: "MySQL database. Source of truth for products, promos, stock and completed transactions. Also serves promo rules when they are missing from Redis." },
        { id: "sync", label: "Sync worker", kind: "worker", x: 710, y: 260, detail: "Go subscriber that keeps outlets in sync: refreshes cached prices and stock after a change." },
        { id: "logging", label: "Cloud Logging", kind: "external", x: 710, y: 440, detail: "GCP Cloud Logging. The POS API and the sync worker send their logs here, so errors and slow requests from every outlet can be searched in one place." },
      ],
      edges: [
        { from: "cashier", to: "api", label: "HTTPS" },
        { from: "cashier", to: "edc", label: "amount" },
        { from: "api", to: "catalog", label: "GET" },
        { from: "api", to: "promo", label: "GET · SET on miss" },
        { from: "api", to: "cart", label: "HSET" },
        { from: "api", to: "stock", label: "DECRBY" },
        { from: "api", to: "db", label: "write · promo miss" },
        { from: "api", to: "pubsub", label: "PUBLISH", async: true },
        { from: "pubsub", to: "sync", label: "SUBSCRIBE", async: true },
        { from: "api", to: "logging", label: "logs", async: true },
        { from: "sync", to: "logging", label: "logs", async: true },
      ],
    },
    problem:
      "A point of sale is judged at the till: a slow scan or a stuck checkout means a queue of customers. With hundreds of outlets selling from shared stock, the system also has to stop two cashiers from selling the same last unit, and card payments on the EDC have to match the sale exactly.",
    constraints: [
      "Barcode scans and checkout must stay fast at peak hours across every outlet at once.",
      "Promos are applied on every cart total, so promo lookup sits on the hot path and must be both fast and correct.",
      "Stock must never be oversold, even when several cashiers check out the same item simultaneously.",
      "A price or stock change made centrally has to reach every outlet quickly.",
      "A card payment on the EDC must never leave a charged customer without a recorded sale, or a sale without a payment.",
    ],
    decisions: [
      {
        title: "Catalog reads from Redis",
        body: "Products and prices are cached in Redis, so the most frequent request (a scan) is a single in-memory lookup instead of a database query.",
      },
      {
        title: "Cache-aside for promo rules",
        body: "The promo calculation reads active promo rules from Redis first. On a miss it loads them from the database and writes them back to Redis, so only the first lookup after a cold or flushed cache touches the database, and totals stay correct either way.",
      },
      {
        title: "Carts live in Redis, not the database",
        body: "Open carts change on every scan and are often abandoned. Keeping them in Redis with a TTL keeps that churn off the database, which only stores finished sales.",
      },
      {
        title: "Atomic stock reservation",
        body: "Checkout decrements stock with an atomic Redis operation and rolls back if it would go below zero, so concurrent sales of the last unit resolve to exactly one winner.",
      },
      {
        title: "Pub/Sub for outlet sync",
        body: "Changes are published once to Redis Pub/Sub and a Go worker fans them out, instead of every outlet polling for updates.",
      },
      {
        title: "Logs in GCP Cloud Logging",
        body: "The POS API and the sync worker write their logs to GCP Cloud Logging, so a failed checkout or a slow request in any outlet can be found and traced from one place instead of on individual servers.",
      },
      {
        title: "Reserve, pay on EDC, then commit",
        body: "Stock is reserved in Redis before the EDC charge. The sale is committed only with the EDC approval code; a decline or timeout releases the reservation, so payments and stock stay in step.",
      },
    ],
    results: [
      "Runs in about 400 outlets, handling roughly 30,000 transactions a day.",
      "Scans, promo lookups and cart updates are served from memory, keeping the database for durable writes and cache misses.",
      "Concurrent checkouts on the same item cannot oversell stock.",
      "Card payments go through EDC terminals linked to the POS, so the amount is sent automatically instead of typed in by hand.",
    ],
  },
  {
    // Built at PT Pharos Indonesia. Partner names are kept off the site on purpose.
    slug: "partner-api",
    title: "Partner API",
    tagline: "Price, product and stock data for partner health platforms.",
    year: "2022–2024",
    role: "Full-stack engineer",
    summary:
      "Go services that give partner health platforms access to price, product and stock-quantity data. Each partner has its own API key, and every read is served from Elasticsearch, kept in sync with the Back Office.",
    stack: ["Go", "Elasticsearch", "REST/HTTP", "API keys"],
    metrics: [
      { value: 3, label: "Go services: price, product, stock" },
      { value: 1, label: "API key per partner" },
      { value: 2, suffix: "+", label: "health platforms integrated" },
    ],
    diagram: {
      nodes: [
        { id: "partners", label: "Partners", kind: "external", x: 90, y: 260, detail: "Partner health platforms. They consume our price, product and stock data with their own API key; they only read, never send data in." },
        { id: "price", label: "Price API", kind: "service", x: 500, y: 80, detail: "Go service. Reads prices from Elasticsearch and serves them to partners after checking their API key." },
        { id: "product", label: "Product API", kind: "service", x: 500, y: 260, detail: "Go service. Reads product information from Elasticsearch and serves it to partners after checking their API key." },
        { id: "stock", label: "Stock API", kind: "service", x: 500, y: 440, detail: "Go service. Reads available product quantities from Elasticsearch and serves them to partners after checking their API key." },
        { id: "es", label: "Elasticsearch", kind: "db", x: 710, y: 260, detail: "Read model for partners. Price, product and stock data are indexed here, so partner queries never touch the internal databases." },
        { id: "backoffice", label: "Back Office", kind: "service", x: 910, y: 260, detail: "The Go services from project 03. Price, product and stock data are synced from here into Elasticsearch." },
      ],
      edges: [
        // Drawn as data flow: Back Office → Elasticsearch → APIs → partners.
        { from: "backoffice", to: "es", label: "sync", async: true },
        { from: "es", to: "price", label: "read" },
        { from: "es", to: "product", label: "read" },
        { from: "es", to: "stock", label: "read" },
        { from: "price", to: "partners", label: "JSON" },
        { from: "product", to: "partners", label: "JSON" },
        { from: "stock", to: "partners", label: "JSON" },
      ],
    },
    problem:
      "Partner health platforms need to show our products, prices and stock to their users. They need a fast, stable way to read that data, without reaching into the systems that run the outlets.",
    constraints: [
      "Each partner needs its own access that can be granted or revoked independently.",
      "Partner traffic must not slow down the POS or the Back Office.",
      "Price, product and stock answer different questions and change at different rates.",
    ],
    decisions: [
      {
        title: "A Go service per data type",
        body: "Price, product and stock are separate Go services, so each can be changed, deployed and scaled on its own.",
      },
      {
        title: "Elasticsearch as the read model",
        body: "Data is synced from the Back Office into Elasticsearch and partners are served from there. Lookups and filters are fast, and internal databases are never exposed to outside traffic.",
      },
      {
        title: "An API key per partner",
        body: "Every partner gets its own key. Access can be granted or revoked for one partner without touching the others, and every request is tied to a partner.",
      },
    ],
    results: [
      "Partner platforms read price, product and stock data through dedicated APIs.",
      "Partner traffic is served from Elasticsearch, away from the POS and Back Office databases.",
      "Access is managed per partner with individual API keys.",
    ],
  },
];

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
