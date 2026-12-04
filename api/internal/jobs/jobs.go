// Package jobs runs simulated background jobs on a fixed pool of worker
// goroutines and lets callers subscribe to each job's status changes.
package jobs

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

// Status is the lifecycle stage of a job.
type Status string

const (
	StatusQueued     Status = "queued"
	StatusProcessing Status = "processing"
	StatusDone       Status = "done"
)

// Types maps each accepted job type to the result it reports when done.
var Types = map[string]string{
	"thumbnail": "rendered 3 thumbnails (64px, 256px, 1024px)",
	"email":     "delivered 1 transactional email",
	"report":    "compiled a 12-page PDF report",
}

var (
	ErrNotFound = errors.New("job not found")
	ErrFull     = errors.New("job queue is full")
	ErrInvalid  = errors.New("invalid job")
)

// Job is a snapshot of a job's state.
type Job struct {
	ID         string     `json:"id"`
	Type       string     `json:"type"`
	Steps      int        `json:"steps"`
	Status     Status     `json:"status"`
	Progress   int        `json:"progress"`
	Worker     int        `json:"worker,omitempty"`
	Result     string     `json:"result,omitempty"`
	CreatedAt  time.Time  `json:"created_at"`
	StartedAt  *time.Time `json:"started_at,omitempty"`
	FinishedAt *time.Time `json:"finished_at,omitempty"`
}

// Config sizes the queue.
type Config struct {
	Workers      int           // goroutines processing jobs
	QueueSize    int           // jobs waiting for a worker
	MaxJobs      int           // jobs tracked at once, including finished ones
	MaxSteps     int           // upper bound on Job.Steps
	StepDuration time.Duration // simulated work per step
	TTL          time.Duration // how long finished jobs stay queryable
}

// Queue is a bounded job queue drained by a fixed worker pool.
type Queue struct {
	cfg     Config
	now     func() time.Time
	pending chan string

	mu   sync.Mutex
	jobs map[string]*entry

	busy atomic.Int32
	peak atomic.Int32
	wg   sync.WaitGroup
}

type entry struct {
	job  Job
	subs map[chan Job]struct{}
}

// New returns a queue. Call Start to begin processing.
func New(cfg Config) *Queue {
	return &Queue{
		cfg:     cfg,
		now:     time.Now,
		pending: make(chan string, cfg.QueueSize),
		jobs:    make(map[string]*entry),
	}
}

// Start launches the worker pool and the expiry sweeper. They stop when ctx
// is cancelled; Wait blocks until they have.
func (q *Queue) Start(ctx context.Context) {
	for w := 1; w <= q.cfg.Workers; w++ {
		q.wg.Add(1)
		go func() {
			defer q.wg.Done()
			q.work(ctx, w)
		}()
	}
	q.wg.Add(1)
	go func() {
		defer q.wg.Done()
		q.sweepLoop(ctx)
	}()
}

// Wait blocks until every goroutine started by Start has returned.
func (q *Queue) Wait() { q.wg.Wait() }

// Stats reports the pool size, how many workers are busy and how many jobs
// are waiting.
func (q *Queue) Stats() (workers, busy, queued int) {
	return q.cfg.Workers, int(q.busy.Load()), len(q.pending)
}

// Peak reports the most workers that were ever busy at the same time.
func (q *Queue) Peak() int { return int(q.peak.Load()) }

// Submit enqueues a job of the given type that takes steps steps.
func (q *Queue) Submit(typ string, steps int) (Job, error) {
	if _, ok := Types[typ]; !ok {
		return Job{}, fmt.Errorf("%w: unknown type %q", ErrInvalid, typ)
	}
	if steps < 1 || steps > q.cfg.MaxSteps {
		return Job{}, fmt.Errorf("%w: steps must be between 1 and %d", ErrInvalid, q.cfg.MaxSteps)
	}

	q.mu.Lock()
	defer q.mu.Unlock()
	if len(q.jobs) >= q.cfg.MaxJobs {
		return Job{}, ErrFull
	}

	e := &entry{
		job:  Job{ID: newID(), Type: typ, Steps: steps, Status: StatusQueued, CreatedAt: q.now()},
		subs: make(map[chan Job]struct{}),
	}
	q.jobs[e.job.ID] = e
	select {
	case q.pending <- e.job.ID:
		return e.job, nil
	default:
		delete(q.jobs, e.job.ID)
		return Job{}, ErrFull
	}
}

// Get returns the current state of a job.
func (q *Queue) Get(id string) (Job, error) {
	q.mu.Lock()
	defer q.mu.Unlock()
	e, ok := q.jobs[id]
	if !ok {
		return Job{}, ErrNotFound
	}
	return e.job, nil
}

// Subscribe returns the job's current state and a channel that receives every
// later change. The channel is closed once the job is done, or when cancel is
// called. Slow subscribers may miss intermediate updates, so callers should
// re-read the job with Get after the channel closes.
func (q *Queue) Subscribe(id string) (Job, <-chan Job, func(), error) {
	q.mu.Lock()
	defer q.mu.Unlock()
	e, ok := q.jobs[id]
	if !ok {
		return Job{}, nil, nil, ErrNotFound
	}

	ch := make(chan Job, 16)
	if e.job.Status == StatusDone {
		close(ch)
		return e.job, ch, func() {}, nil
	}
	e.subs[ch] = struct{}{}
	cancel := func() {
		q.mu.Lock()
		defer q.mu.Unlock()
		if _, ok := e.subs[ch]; ok {
			delete(e.subs, ch)
			close(ch)
		}
	}
	return e.job, ch, cancel, nil
}

// Sweep removes finished jobs older than the TTL and reports how many.
func (q *Queue) Sweep() int {
	q.mu.Lock()
	defer q.mu.Unlock()
	now := q.now()
	removed := 0
	for id, e := range q.jobs {
		if f := e.job.FinishedAt; f != nil && now.Sub(*f) >= q.cfg.TTL {
			delete(q.jobs, id)
			removed++
		}
	}
	return removed
}

func (q *Queue) work(ctx context.Context, worker int) {
	for {
		select {
		case <-ctx.Done():
			return
		case id := <-q.pending:
			q.process(ctx, worker, id)
		}
	}
}

func (q *Queue) process(ctx context.Context, worker int, id string) {
	job, ok := q.update(id, false, func(j *Job) {
		now := q.now()
		j.Status = StatusProcessing
		j.Worker = worker
		j.StartedAt = &now
	})
	if !ok {
		return
	}

	n := q.busy.Add(1)
	defer q.busy.Add(-1)
	for p := q.peak.Load(); n > p && !q.peak.CompareAndSwap(p, n); p = q.peak.Load() {
	}

	step := time.NewTicker(q.cfg.StepDuration)
	defer step.Stop()
	for i := 1; i < job.Steps; i++ {
		select {
		case <-ctx.Done():
			return
		case <-step.C:
		}
		q.update(id, false, func(j *Job) { j.Progress = i * 100 / j.Steps })
	}

	select {
	case <-ctx.Done():
		return
	case <-step.C:
	}
	q.update(id, true, func(j *Job) {
		now := q.now()
		j.Status = StatusDone
		j.Progress = 100
		j.Result = Types[j.Type]
		j.FinishedAt = &now
	})
}

// update applies fn to the job and notifies subscribers. When final is set
// the subscriber channels are closed afterwards.
func (q *Queue) update(id string, final bool, fn func(*Job)) (Job, bool) {
	q.mu.Lock()
	defer q.mu.Unlock()
	e, ok := q.jobs[id]
	if !ok {
		return Job{}, false
	}
	fn(&e.job)
	for ch := range e.subs {
		select {
		case ch <- e.job:
		default: // subscriber is behind; it re-reads the final state
		}
		if final {
			close(ch)
			delete(e.subs, ch)
		}
	}
	return e.job, true
}

func (q *Queue) sweepLoop(ctx context.Context) {
	t := time.NewTicker(time.Minute)
	defer t.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-t.C:
			q.Sweep()
		}
	}
}

func newID() string {
	return "job_" + strings.ToLower(rand.Text()[:12])
}
