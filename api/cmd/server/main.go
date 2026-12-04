// Command server runs the portfolio's live API playground.
package main

import (
	"context"
	"errors"
	"log/slog"
	"net"
	"net/http"
	"os"
	"os/signal"
	"strconv"
	"strings"
	"syscall"
	"time"

	"portfolio-api/internal/jobs"
	"portfolio-api/internal/links"
	"portfolio-api/internal/ratelimit"
	"portfolio-api/internal/server"
)

// version is set at build time with -ldflags "-X main.version=...".
var version = "dev"

type config struct {
	port           string
	publicBaseURL  string
	allowedOrigins []string
	trustProxy     bool
	workers        int
}

func loadConfig() config {
	port := env("PORT", "8080")
	workers, err := strconv.Atoi(env("WORKERS", "4"))
	if err != nil || workers < 1 || workers > 32 {
		workers = 4
	}
	var origins []string
	for _, o := range strings.Split(env("ALLOWED_ORIGINS", "http://localhost:3000"), ",") {
		if o = strings.TrimSpace(o); o != "" {
			origins = append(origins, o)
		}
	}
	trust, _ := strconv.ParseBool(env("TRUST_PROXY", "false"))
	return config{
		port:           port,
		publicBaseURL:  strings.TrimSuffix(env("PUBLIC_BASE_URL", "http://localhost:"+port), "/"),
		allowedOrigins: origins,
		trustProxy:     trust,
		workers:        workers,
	}
}

func env(key, fallback string) string {
	if v, ok := os.LookupEnv(key); ok && v != "" {
		return v
	}
	return fallback
}

func main() {
	log := slog.New(slog.NewJSONHandler(os.Stdout, nil))
	if err := run(log, loadConfig()); err != nil {
		log.Error("server stopped", "err", err)
		os.Exit(1)
	}
}

func run(log *slog.Logger, cfg config) error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	// Background work outlives the HTTP server so in-flight jobs can be
	// stopped only after the last request has been answered.
	bg, stopBG := context.WithCancel(context.Background())
	defer stopBG()

	demo := ratelimit.New(10, 1)
	global := ratelimit.New(120, 2)
	linkStore := links.NewStore(time.Hour, 5000)
	queue := jobs.New(jobs.Config{
		Workers:      cfg.workers,
		QueueSize:    100,
		MaxJobs:      500,
		MaxSteps:     20,
		StepDuration: 400 * time.Millisecond,
		TTL:          10 * time.Minute,
	})
	queue.Start(bg)
	go demo.Run(bg, time.Minute)
	go global.Run(bg, time.Minute)
	go linkStore.Run(bg, time.Minute)

	handler := server.New(server.Config{
		Version:        version,
		PublicBaseURL:  cfg.publicBaseURL,
		AllowedOrigins: cfg.allowedOrigins,
		TrustProxy:     cfg.trustProxy,
		Logger:         log,
	}, server.Deps{
		DemoLimiter:   demo,
		GlobalLimiter: global,
		Links:         linkStore,
		Jobs:          queue,
	})

	// Request contexts are cancelled as soon as shutdown starts, which ends
	// long-lived event streams instead of waiting them out.
	reqCtx, cancelRequests := context.WithCancel(context.Background())
	defer cancelRequests()
	srv := &http.Server{
		Addr:              ":" + cfg.port,
		Handler:           handler,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
		ErrorLog:          slog.NewLogLogger(log.Handler(), slog.LevelWarn),
		BaseContext:       func(net.Listener) context.Context { return reqCtx },
	}
	srv.RegisterOnShutdown(cancelRequests)

	errc := make(chan error, 1)
	go func() {
		log.Info("listening", "addr", srv.Addr, "version", version, "workers", cfg.workers, "origins", cfg.allowedOrigins)
		errc <- srv.ListenAndServe()
	}()

	select {
	case err := <-errc:
		return err
	case <-ctx.Done():
	}

	log.Info("shutting down")
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	err := srv.Shutdown(shutdownCtx)
	stopBG()
	queue.Wait()
	if err != nil && !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	return nil
}
