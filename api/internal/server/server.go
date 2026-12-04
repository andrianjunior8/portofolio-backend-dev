// Package server wires the demo services to HTTP routes.
package server

import (
	"log/slog"
	"net/http"
	"time"

	"portfolio-api/internal/httpx"
	"portfolio-api/internal/jobs"
	"portfolio-api/internal/links"
	"portfolio-api/internal/ratelimit"
)

const maxBodyBytes = 8 << 10

// Config holds the settings the handlers need.
type Config struct {
	Version        string
	PublicBaseURL  string // used to build short URLs, without a trailing slash
	AllowedOrigins []string
	TrustProxy     bool
	Logger         *slog.Logger
}

// Deps are the long-lived services behind the routes.
type Deps struct {
	DemoLimiter   *ratelimit.Limiter // the bucket visitors drain in the playground
	GlobalLimiter *ratelimit.Limiter // protects every route
	Links         *links.Store
	Jobs          *jobs.Queue
}

type server struct {
	cfg     Config
	deps    Deps
	started time.Time
}

// New returns the API's root handler.
func New(cfg Config, deps Deps) http.Handler {
	s := &server{cfg: cfg, deps: deps, started: time.Now()}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /{$}", s.index)
	mux.HandleFunc("GET /healthz", s.health)
	mux.HandleFunc("POST /v1/ratelimit/hit", s.rateLimitHit)
	mux.HandleFunc("POST /v1/links", s.createLink)
	mux.HandleFunc("GET /v1/links/{code}", s.getLink)
	mux.HandleFunc("GET /l/{code}", s.redirectLink)
	mux.HandleFunc("POST /v1/jobs", s.submitJob)
	mux.HandleFunc("GET /v1/jobs/{id}", s.getJob)
	mux.HandleFunc("GET /v1/jobs/{id}/events", s.jobEvents)
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		httpx.WriteError(w, http.StatusNotFound, "not_found", "no route for "+r.Method+" "+r.URL.Path)
	})

	return httpx.Chain(mux,
		httpx.RequestID,
		httpx.Logger(cfg.Logger),
		httpx.Recover(cfg.Logger),
		httpx.CORS(cfg.AllowedOrigins),
		httpx.RateLimit(deps.GlobalLimiter, s.clientIP),
		httpx.BodyLimit(maxBodyBytes),
	)
}

func (s *server) clientIP(r *http.Request) string {
	return httpx.ClientIP(r, s.cfg.TrustProxy)
}
