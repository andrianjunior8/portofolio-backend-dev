package ratelimit

import (
	"testing"
	"time"
)

type fakeClock struct{ t time.Time }

func (c *fakeClock) now() time.Time          { return c.t }
func (c *fakeClock) advance(d time.Duration) { c.t = c.t.Add(d) }

func newTestLimiter(capacity int, rate float64) (*Limiter, *fakeClock) {
	clock := &fakeClock{t: time.Unix(1_700_000_000, 0)}
	l := New(capacity, rate)
	l.now = clock.now
	return l, clock
}

func TestAllowExhaustsBucket(t *testing.T) {
	l, _ := newTestLimiter(3, 1)

	for want := 2; want >= 0; want-- {
		res := l.Allow("ip")
		if !res.Allowed {
			t.Fatalf("request with %d remaining was denied", want+1)
		}
		if res.Remaining != want {
			t.Fatalf("remaining = %d, want %d", res.Remaining, want)
		}
	}

	res := l.Allow("ip")
	if res.Allowed {
		t.Fatal("request on empty bucket was allowed")
	}
	if res.RetryAfter != time.Second {
		t.Fatalf("retry after = %v, want 1s", res.RetryAfter)
	}
	if res.ResetAfter != 3*time.Second {
		t.Fatalf("reset after = %v, want 3s", res.ResetAfter)
	}
}

func TestAllowRefillsOverTime(t *testing.T) {
	l, clock := newTestLimiter(2, 2)
	l.Allow("ip")
	l.Allow("ip")

	clock.advance(250 * time.Millisecond) // half a token
	if res := l.Allow("ip"); res.Allowed {
		t.Fatal("allowed with only half a token")
	} else if res.RetryAfter != 250*time.Millisecond {
		t.Fatalf("retry after = %v, want 250ms", res.RetryAfter)
	}

	clock.advance(250 * time.Millisecond)
	if !l.Allow("ip").Allowed {
		t.Fatal("denied after a full token refilled")
	}

	clock.advance(time.Hour)
	if res := l.Allow("ip"); res.Remaining != 1 {
		t.Fatalf("refill exceeded capacity: remaining = %d, want 1", res.Remaining)
	}
}

func TestKeysAreIndependent(t *testing.T) {
	l, _ := newTestLimiter(1, 1)
	if !l.Allow("a").Allowed {
		t.Fatal("first request for a denied")
	}
	if l.Allow("a").Allowed {
		t.Fatal("second request for a allowed")
	}
	if !l.Allow("b").Allowed {
		t.Fatal("b was limited by a's bucket")
	}
}

func TestSweepDropsOnlyRefilledBuckets(t *testing.T) {
	l, clock := newTestLimiter(4, 1)
	l.Allow("old")
	clock.advance(3 * time.Second)
	l.Allow("new")
	clock.advance(time.Second)

	if n := l.Sweep(); n != 1 {
		t.Fatalf("swept %d buckets, want 1", n)
	}
	if l.Len() != 1 {
		t.Fatalf("len = %d, want 1", l.Len())
	}
}
