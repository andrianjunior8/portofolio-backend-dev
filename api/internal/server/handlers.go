package server

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"runtime"
	"strconv"
	"time"

	"portfolio-api/internal/httpx"
	"portfolio-api/internal/jobs"
	"portfolio-api/internal/links"
)

// sseMaxDuration bounds how long a job event stream stays open.
const sseMaxDuration = time.Minute

func (s *server) index(w http.ResponseWriter, r *http.Request) {
	httpx.WriteJSON(w, http.StatusOK, map[string]any{
		"name":    "portfolio-api",
		"version": s.cfg.Version,
		"endpoints": []string{
			"GET  /healthz",
			"POST /v1/ratelimit/hit",
			"POST /v1/links",
			"GET  /v1/links/{code}",
			"GET  /l/{code}",
			"POST /v1/jobs",
			"GET  /v1/jobs/{id}",
			"GET  /v1/jobs/{id}/events",
		},
	})
}

type healthResponse struct {
	Status     string      `json:"status"`
	Version    string      `json:"version"`
	Go         string      `json:"go"`
	UptimeS    int64       `json:"uptime_s"`
	Goroutines int         `json:"goroutines"`
	Workers    workerStats `json:"workers"`
}

type workerStats struct {
	Size   int `json:"size"`
	Busy   int `json:"busy"`
	Queued int `json:"queued"`
}

func (s *server) health(w http.ResponseWriter, r *http.Request) {
	size, busy, queued := s.deps.Jobs.Stats()
	w.Header().Set("Cache-Control", "no-store")
	httpx.WriteJSON(w, http.StatusOK, healthResponse{
		Status:     "ok",
		Version:    s.cfg.Version,
		Go:         runtime.Version(),
		UptimeS:    int64(time.Since(s.started).Seconds()),
		Goroutines: runtime.NumGoroutine(),
		Workers:    workerStats{Size: size, Busy: busy, Queued: queued},
	})
}

type rateLimitResponse struct {
	Allowed      bool    `json:"allowed"`
	Limit        int     `json:"limit"`
	Remaining    int     `json:"remaining"`
	RefillPerSec float64 `json:"refill_per_sec"`
	RetryAfterMs int64   `json:"retry_after_ms"`
	ResetMs      int64   `json:"reset_ms"`
}

func (s *server) rateLimitHit(w http.ResponseWriter, r *http.Request) {
	l := s.deps.DemoLimiter
	res := l.Allow(s.clientIP(r))

	h := w.Header()
	h.Set("X-RateLimit-Limit", strconv.Itoa(res.Limit))
	h.Set("X-RateLimit-Remaining", strconv.Itoa(res.Remaining))
	h.Set("X-RateLimit-Reset", httpx.Seconds(res.ResetAfter))

	body := rateLimitResponse{
		Allowed:      res.Allowed,
		Limit:        res.Limit,
		Remaining:    res.Remaining,
		RefillPerSec: l.Rate(),
		RetryAfterMs: res.RetryAfter.Milliseconds(),
		ResetMs:      res.ResetAfter.Milliseconds(),
	}
	if !res.Allowed {
		h.Set("Retry-After", httpx.Seconds(res.RetryAfter))
		httpx.WriteJSON(w, http.StatusTooManyRequests, body)
		return
	}
	httpx.WriteJSON(w, http.StatusOK, body)
}

type linkResponse struct {
	links.Link
	ShortURL string `json:"short_url"`
}

func (s *server) linkResponse(l links.Link) linkResponse {
	return linkResponse{Link: l, ShortURL: s.cfg.PublicBaseURL + "/l/" + l.Code}
}

func (s *server) createLink(w http.ResponseWriter, r *http.Request) {
	var req struct {
		URL string `json:"url"`
	}
	if !httpx.DecodeJSON(w, r, &req) {
		return
	}
	l, err := s.deps.Links.Create(req.URL)
	switch {
	case errors.Is(err, links.ErrInvalidURL):
		httpx.WriteError(w, http.StatusBadRequest, "invalid_url", err.Error())
		return
	case errors.Is(err, links.ErrFull):
		httpx.WriteError(w, http.StatusServiceUnavailable, "store_full", "the demo store is full, try again later")
		return
	case err != nil:
		httpx.WriteError(w, http.StatusInternalServerError, "internal", "could not create link")
		return
	}
	w.Header().Set("Location", "/v1/links/"+l.Code)
	httpx.WriteJSON(w, http.StatusCreated, s.linkResponse(l))
}

func (s *server) getLink(w http.ResponseWriter, r *http.Request) {
	l, err := s.deps.Links.Get(r.PathValue("code"))
	if err != nil {
		httpx.WriteError(w, http.StatusNotFound, "not_found", "link not found or expired")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, s.linkResponse(l))
}

func (s *server) redirectLink(w http.ResponseWriter, r *http.Request) {
	l, err := s.deps.Links.Resolve(r.PathValue("code"))
	if err != nil {
		httpx.WriteError(w, http.StatusNotFound, "not_found", "link not found or expired")
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	http.Redirect(w, r, l.URL, http.StatusFound)
}

func (s *server) submitJob(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Type  string `json:"type"`
		Steps *int   `json:"steps"`
	}
	if !httpx.DecodeJSON(w, r, &req) {
		return
	}
	steps := 5
	if req.Steps != nil {
		steps = *req.Steps
	}
	j, err := s.deps.Jobs.Submit(req.Type, steps)
	switch {
	case errors.Is(err, jobs.ErrInvalid):
		httpx.WriteError(w, http.StatusBadRequest, "invalid_job", err.Error())
		return
	case errors.Is(err, jobs.ErrFull):
		httpx.WriteError(w, http.StatusServiceUnavailable, "queue_full", "the job queue is full, try again shortly")
		return
	case err != nil:
		httpx.WriteError(w, http.StatusInternalServerError, "internal", "could not submit job")
		return
	}
	w.Header().Set("Location", "/v1/jobs/"+j.ID)
	httpx.WriteJSON(w, http.StatusAccepted, j)
}

func (s *server) getJob(w http.ResponseWriter, r *http.Request) {
	j, err := s.deps.Jobs.Get(r.PathValue("id"))
	if err != nil {
		httpx.WriteError(w, http.StatusNotFound, "not_found", "job not found or expired")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, j)
}

// jobEvents streams a job's status changes as server-sent events and ends
// the stream once the job is done.
func (s *server) jobEvents(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	snapshot, updates, cancel, err := s.deps.Jobs.Subscribe(id)
	if err != nil {
		httpx.WriteError(w, http.StatusNotFound, "not_found", "job not found or expired")
		return
	}
	defer cancel()

	rc := http.NewResponseController(w)
	_ = rc.SetWriteDeadline(time.Now().Add(sseMaxDuration + 5*time.Second))

	h := w.Header()
	h.Set("Content-Type", "text/event-stream")
	h.Set("Cache-Control", "no-cache")
	h.Set("X-Accel-Buffering", "no")
	w.WriteHeader(http.StatusOK)

	send := func(j jobs.Job) error {
		data, err := json.Marshal(j)
		if err != nil {
			return err
		}
		if _, err := fmt.Fprintf(w, "event: status\ndata: %s\n\n", data); err != nil {
			return err
		}
		return rc.Flush()
	}

	if send(snapshot) != nil {
		return
	}
	last := snapshot

	timeout := time.NewTimer(sseMaxDuration)
	defer timeout.Stop()
	for {
		select {
		case <-r.Context().Done():
			return
		case <-timeout.C:
			return
		case j, open := <-updates:
			if !open {
				// Updates can be dropped for slow readers; make sure the
				// client always sees the final state.
				if final, err := s.deps.Jobs.Get(id); err == nil && last.Status != jobs.StatusDone {
					_ = send(final)
				}
				return
			}
			if send(j) != nil {
				return
			}
			last = j
		}
	}
}
