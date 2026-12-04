package server

import (
	"bufio"
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"portfolio-api/internal/jobs"
	"portfolio-api/internal/links"
	"portfolio-api/internal/ratelimit"
)

const testOrigin = "http://localhost:3000"

func newTestServer(t *testing.T) *httptest.Server {
	t.Helper()
	q := jobs.New(jobs.Config{
		Workers:      2,
		QueueSize:    10,
		MaxJobs:      20,
		MaxSteps:     10,
		StepDuration: 5 * time.Millisecond,
		TTL:          time.Minute,
	})
	ctx, cancel := context.WithCancel(context.Background())
	q.Start(ctx)

	h := New(Config{
		Version:        "test",
		PublicBaseURL:  "https://api.example.com",
		AllowedOrigins: []string{testOrigin},
		Logger:         slog.New(slog.NewTextHandler(io.Discard, nil)),
	}, Deps{
		DemoLimiter:   ratelimit.New(10, 1),
		GlobalLimiter: ratelimit.New(1000, 100),
		Links:         links.NewStore(time.Hour, 100),
		Jobs:          q,
	})
	srv := httptest.NewServer(h)
	t.Cleanup(func() {
		srv.Close()
		cancel()
		q.Wait()
	})
	return srv
}

func do(t *testing.T, method, url, body string, header map[string]string) (*http.Response, map[string]any) {
	t.Helper()
	req, err := http.NewRequest(method, url, strings.NewReader(body))
	if err != nil {
		t.Fatal(err)
	}
	for k, v := range header {
		req.Header.Set(k, v)
	}
	client := &http.Client{CheckRedirect: func(*http.Request, []*http.Request) error {
		return http.ErrUseLastResponse
	}}
	res, err := client.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	var out map[string]any
	if strings.HasPrefix(res.Header.Get("Content-Type"), "application/json") {
		if err := json.NewDecoder(res.Body).Decode(&out); err != nil {
			t.Fatalf("decode %s %s: %v", method, url, err)
		}
	}
	return res, out
}

func TestHealth(t *testing.T) {
	srv := newTestServer(t)
	res, body := do(t, "GET", srv.URL+"/healthz", "", nil)
	if res.StatusCode != http.StatusOK || body["status"] != "ok" {
		t.Fatalf("health = %d %v", res.StatusCode, body)
	}
	if res.Header.Get("X-Request-ID") == "" {
		t.Fatal("missing X-Request-ID")
	}
}

func TestRateLimitHitReturns429WhenEmpty(t *testing.T) {
	srv := newTestServer(t)
	for i := range 10 {
		res, body := do(t, "POST", srv.URL+"/v1/ratelimit/hit", "", nil)
		if res.StatusCode != http.StatusOK {
			t.Fatalf("hit %d = %d, want 200", i+1, res.StatusCode)
		}
		if got, want := body["remaining"], float64(9-i); got != want {
			t.Fatalf("hit %d remaining = %v, want %v", i+1, got, want)
		}
	}
	res, body := do(t, "POST", srv.URL+"/v1/ratelimit/hit", "", nil)
	if res.StatusCode != http.StatusTooManyRequests {
		t.Fatalf("hit 11 = %d, want 429", res.StatusCode)
	}
	if res.Header.Get("Retry-After") != "1" || body["allowed"] != false {
		t.Fatalf("429 response: Retry-After=%q body=%v", res.Header.Get("Retry-After"), body)
	}
}

func TestLinkLifecycle(t *testing.T) {
	srv := newTestServer(t)
	res, body := do(t, "POST", srv.URL+"/v1/links", `{"url":"https://go.dev"}`, nil)
	if res.StatusCode != http.StatusCreated {
		t.Fatalf("create = %d %v", res.StatusCode, body)
	}
	code := body["code"].(string)
	if body["short_url"] != "https://api.example.com/l/"+code {
		t.Fatalf("short_url = %v", body["short_url"])
	}

	res, _ = do(t, "GET", srv.URL+"/l/"+code, "", nil)
	if res.StatusCode != http.StatusFound || res.Header.Get("Location") != "https://go.dev" {
		t.Fatalf("redirect = %d %q", res.StatusCode, res.Header.Get("Location"))
	}

	_, body = do(t, "GET", srv.URL+"/v1/links/"+code, "", nil)
	if body["hits"] != float64(1) {
		t.Fatalf("hits = %v, want 1", body["hits"])
	}

	res, _ = do(t, "GET", srv.URL+"/v1/links/nope", "", nil)
	if res.StatusCode != http.StatusNotFound {
		t.Fatalf("missing link = %d, want 404", res.StatusCode)
	}
}

func TestLinkRejectsBadInput(t *testing.T) {
	srv := newTestServer(t)
	cases := map[string]struct {
		body string
		want int
	}{
		"private host":  {`{"url":"http://127.0.0.1"}`, http.StatusBadRequest},
		"not json":      {`url=x`, http.StatusBadRequest},
		"unknown field": {`{"url":"https://go.dev","admin":true}`, http.StatusBadRequest},
		"too large":     {`{"url":"https://go.dev/` + strings.Repeat("a", maxBodyBytes) + `"}`, http.StatusRequestEntityTooLarge},
	}
	for name, c := range cases {
		res, _ := do(t, "POST", srv.URL+"/v1/links", c.body, nil)
		if res.StatusCode != c.want {
			t.Errorf("%s: status = %d, want %d", name, res.StatusCode, c.want)
		}
	}
}

func TestJobEventsStreamToDone(t *testing.T) {
	srv := newTestServer(t)
	res, body := do(t, "POST", srv.URL+"/v1/jobs", `{"type":"report","steps":3}`, nil)
	if res.StatusCode != http.StatusAccepted {
		t.Fatalf("submit = %d %v", res.StatusCode, body)
	}
	id := body["id"].(string)

	stream, err := http.Get(srv.URL + "/v1/jobs/" + id + "/events")
	if err != nil {
		t.Fatal(err)
	}
	defer stream.Body.Close()
	if ct := stream.Header.Get("Content-Type"); ct != "text/event-stream" {
		t.Fatalf("content type = %q", ct)
	}

	var statuses []string
	sc := bufio.NewScanner(stream.Body)
	for sc.Scan() {
		data, ok := strings.CutPrefix(sc.Text(), "data: ")
		if !ok {
			continue
		}
		var j jobs.Job
		if err := json.Unmarshal([]byte(data), &j); err != nil {
			t.Fatalf("bad event %q: %v", data, err)
		}
		statuses = append(statuses, string(j.Status))
	}
	if len(statuses) == 0 || statuses[len(statuses)-1] != "done" {
		t.Fatalf("statuses = %v, want stream ending in done", statuses)
	}

	_, body = do(t, "GET", srv.URL+"/v1/jobs/"+id, "", nil)
	if body["status"] != "done" || body["progress"] != float64(100) {
		t.Fatalf("job = %v", body)
	}
}

func TestJobRejectsUnknownType(t *testing.T) {
	srv := newTestServer(t)
	res, _ := do(t, "POST", srv.URL+"/v1/jobs", `{"type":"rm -rf"}`, nil)
	if res.StatusCode != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", res.StatusCode)
	}
}

func TestCORS(t *testing.T) {
	srv := newTestServer(t)

	res, _ := do(t, "GET", srv.URL+"/healthz", "", map[string]string{"Origin": testOrigin})
	if res.Header.Get("Access-Control-Allow-Origin") != testOrigin {
		t.Fatalf("allowed origin not echoed: %q", res.Header.Get("Access-Control-Allow-Origin"))
	}
	if !strings.Contains(res.Header.Get("Access-Control-Expose-Headers"), "X-RateLimit-Remaining") {
		t.Fatal("rate limit headers not exposed")
	}

	res, _ = do(t, "OPTIONS", srv.URL+"/v1/links", "", map[string]string{
		"Origin":                        testOrigin,
		"Access-Control-Request-Method": "POST",
	})
	if res.StatusCode != http.StatusNoContent {
		t.Fatalf("preflight = %d, want 204", res.StatusCode)
	}

	res, _ = do(t, "GET", srv.URL+"/healthz", "", map[string]string{"Origin": "https://evil.example"})
	if res.StatusCode != http.StatusForbidden {
		t.Fatalf("foreign origin = %d, want 403", res.StatusCode)
	}
}

func TestUnknownRoute(t *testing.T) {
	srv := newTestServer(t)
	res, body := do(t, "GET", srv.URL+"/admin", "", nil)
	if res.StatusCode != http.StatusNotFound || body["error"] == nil {
		t.Fatalf("unknown route = %d %v", res.StatusCode, body)
	}
}
