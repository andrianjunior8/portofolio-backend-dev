// Package ratelimit implements an in-memory token bucket limiter keyed by
// an arbitrary string, typically the client IP.
package ratelimit

import (
	"context"
	"math"
	"sync"
	"time"
)

// Limiter keeps one bucket per key. Each bucket holds up to capacity tokens
// and refills continuously at rate tokens per second.
type Limiter struct {
	capacity float64
	rate     float64
	now      func() time.Time

	mu      sync.Mutex
	buckets map[string]*bucket
}

type bucket struct {
	tokens float64
	last   time.Time
}

// Result describes the outcome of a single Allow call.
type Result struct {
	Allowed    bool
	Limit      int
	Remaining  int
	RetryAfter time.Duration // until the next token is available; zero when allowed
	ResetAfter time.Duration // until the bucket is full again
}

// New returns a limiter whose buckets hold capacity tokens and refill at
// perSecond tokens per second.
func New(capacity int, perSecond float64) *Limiter {
	return &Limiter{
		capacity: float64(capacity),
		rate:     perSecond,
		now:      time.Now,
		buckets:  make(map[string]*bucket),
	}
}

// Rate reports the refill rate in tokens per second.
func (l *Limiter) Rate() float64 { return l.rate }

// Allow takes one token from key's bucket if one is available.
func (l *Limiter) Allow(key string) Result {
	l.mu.Lock()
	defer l.mu.Unlock()

	now := l.now()
	b, ok := l.buckets[key]
	if !ok {
		b = &bucket{tokens: l.capacity, last: now}
		l.buckets[key] = b
	} else {
		b.tokens = math.Min(l.capacity, b.tokens+now.Sub(b.last).Seconds()*l.rate)
		b.last = now
	}

	res := Result{Limit: int(l.capacity)}
	if b.tokens >= 1 {
		b.tokens--
		res.Allowed = true
	} else {
		res.RetryAfter = l.durationFor(1 - b.tokens)
	}
	res.Remaining = int(b.tokens)
	res.ResetAfter = l.durationFor(l.capacity - b.tokens)
	return res
}

// Len reports how many buckets are currently tracked.
func (l *Limiter) Len() int {
	l.mu.Lock()
	defer l.mu.Unlock()
	return len(l.buckets)
}

// Sweep drops buckets that have been idle long enough to be full again.
// A fresh bucket behaves identically, so this only reclaims memory.
func (l *Limiter) Sweep() int {
	l.mu.Lock()
	defer l.mu.Unlock()

	now := l.now()
	full := l.durationFor(l.capacity)
	removed := 0
	for key, b := range l.buckets {
		if now.Sub(b.last) >= full {
			delete(l.buckets, key)
			removed++
		}
	}
	return removed
}

// Run sweeps idle buckets every interval until ctx is cancelled.
func (l *Limiter) Run(ctx context.Context, every time.Duration) {
	t := time.NewTicker(every)
	defer t.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-t.C:
			l.Sweep()
		}
	}
}

func (l *Limiter) durationFor(tokens float64) time.Duration {
	return time.Duration(tokens / l.rate * float64(time.Second))
}
