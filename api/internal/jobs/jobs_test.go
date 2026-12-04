package jobs

import (
	"context"
	"errors"
	"testing"
	"time"
)

func testConfig() Config {
	return Config{
		Workers:      3,
		QueueSize:    50,
		MaxJobs:      100,
		MaxSteps:     10,
		StepDuration: 2 * time.Millisecond,
		TTL:          time.Minute,
	}
}

func startQueue(t *testing.T, cfg Config) *Queue {
	t.Helper()
	q := New(cfg)
	ctx, cancel := context.WithCancel(context.Background())
	q.Start(ctx)
	t.Cleanup(func() {
		cancel()
		q.Wait()
	})
	return q
}

func waitDone(t *testing.T, q *Queue, ids []string) {
	t.Helper()
	deadline := time.Now().Add(5 * time.Second)
	for _, id := range ids {
		for {
			j, err := q.Get(id)
			if err != nil {
				t.Fatalf("get %s: %v", id, err)
			}
			if j.Status == StatusDone {
				break
			}
			if time.Now().After(deadline) {
				t.Fatalf("job %s stuck in %s", id, j.Status)
			}
			time.Sleep(time.Millisecond)
		}
	}
}

func TestPoolProcessesEveryJobWithinItsSize(t *testing.T) {
	q := startQueue(t, testConfig())

	var ids []string
	for range 12 {
		j, err := q.Submit("thumbnail", 3)
		if err != nil {
			t.Fatalf("submit: %v", err)
		}
		ids = append(ids, j.ID)
	}
	waitDone(t, q, ids)

	for _, id := range ids {
		j, _ := q.Get(id)
		if j.Progress != 100 || j.Result == "" || j.Worker < 1 || j.Worker > 3 {
			t.Fatalf("finished job has bad state: %+v", j)
		}
	}
	if p := q.Peak(); p < 1 || p > 3 {
		t.Fatalf("peak concurrency = %d, want 1..3", p)
	}
}

func TestSubscribeStreamsUntilDone(t *testing.T) {
	q := New(testConfig())
	j, err := q.Submit("report", 4)
	if err != nil {
		t.Fatal(err)
	}

	first, ch, cancel, err := q.Subscribe(j.ID)
	if err != nil {
		t.Fatal(err)
	}
	defer cancel()
	if first.Status != StatusQueued {
		t.Fatalf("initial status = %s, want queued", first.Status)
	}

	ctx, stop := context.WithCancel(context.Background())
	q.Start(ctx)
	defer func() {
		stop()
		q.Wait()
	}()

	var seen []Job
	for update := range ch {
		seen = append(seen, update)
	}
	if len(seen) == 0 || seen[0].Status != StatusProcessing {
		t.Fatalf("first update = %+v, want processing", seen)
	}
	last := seen[len(seen)-1]
	if last.Status != StatusDone || last.Progress != 100 {
		t.Fatalf("last update = %+v, want done at 100%%", last)
	}
	for i := 1; i < len(seen); i++ {
		if seen[i].Progress < seen[i-1].Progress {
			t.Fatalf("progress went backwards: %d then %d", seen[i-1].Progress, seen[i].Progress)
		}
	}

	_, done, _, err := q.Subscribe(j.ID)
	if err != nil {
		t.Fatal(err)
	}
	if _, open := <-done; open {
		t.Fatal("subscription to a finished job should be closed")
	}
}

func TestSubmitRejectsBadInput(t *testing.T) {
	q := New(testConfig())
	if _, err := q.Submit("mine-bitcoin", 3); !errors.Is(err, ErrInvalid) {
		t.Fatalf("unknown type: err = %v", err)
	}
	if _, err := q.Submit("email", 0); !errors.Is(err, ErrInvalid) {
		t.Fatalf("zero steps: err = %v", err)
	}
	if _, err := q.Submit("email", 11); !errors.Is(err, ErrInvalid) {
		t.Fatalf("too many steps: err = %v", err)
	}
}

func TestSubmitWhenQueueFull(t *testing.T) {
	cfg := testConfig()
	cfg.QueueSize = 2
	q := New(cfg) // not started, so nothing drains the queue

	for range 2 {
		if _, err := q.Submit("email", 1); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := q.Submit("email", 1); !errors.Is(err, ErrFull) {
		t.Fatalf("err = %v, want ErrFull", err)
	}
	if _, _, queued := q.Stats(); queued != 2 {
		t.Fatalf("queued = %d, want 2", queued)
	}
}

func TestSweepRemovesExpiredJobs(t *testing.T) {
	q := startQueue(t, testConfig())
	j, err := q.Submit("email", 1)
	if err != nil {
		t.Fatal(err)
	}
	waitDone(t, q, []string{j.ID})

	if n := q.Sweep(); n != 0 {
		t.Fatalf("swept %d fresh jobs", n)
	}
	q.mu.Lock()
	q.now = func() time.Time { return time.Now().Add(time.Hour) }
	q.mu.Unlock()
	if n := q.Sweep(); n != 1 {
		t.Fatalf("swept %d jobs, want 1", n)
	}
	if _, err := q.Get(j.ID); !errors.Is(err, ErrNotFound) {
		t.Fatalf("err = %v, want ErrNotFound", err)
	}
}
