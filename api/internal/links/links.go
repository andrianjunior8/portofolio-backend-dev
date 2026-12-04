// Package links is an in-memory URL shortener store whose entries expire.
package links

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"net/netip"
	"net/url"
	"strings"
	"sync"
	"time"
)

// MaxURLLength is the longest URL the store accepts.
const MaxURLLength = 2048

const codeLength = 7

var (
	ErrNotFound   = errors.New("link not found")
	ErrFull       = errors.New("link store is full")
	ErrInvalidURL = errors.New("invalid url")
)

// Link is a shortened URL. Values returned by Store are copies.
type Link struct {
	Code      string    `json:"code"`
	URL       string    `json:"url"`
	Hits      int64     `json:"hits"`
	CreatedAt time.Time `json:"created_at"`
	ExpiresAt time.Time `json:"expires_at"`
}

// Store holds at most max links, each living for ttl after creation.
type Store struct {
	ttl time.Duration
	max int
	now func() time.Time

	mu    sync.Mutex
	links map[string]*Link
}

// NewStore returns an empty store.
func NewStore(ttl time.Duration, max int) *Store {
	return &Store{ttl: ttl, max: max, now: time.Now, links: make(map[string]*Link)}
}

// Create validates rawURL and stores it under a fresh random code.
func (s *Store) Create(rawURL string) (Link, error) {
	u, err := Validate(rawURL)
	if err != nil {
		return Link{}, err
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	now := s.now()
	if len(s.links) >= s.max {
		s.sweepLocked(now)
		if len(s.links) >= s.max {
			return Link{}, ErrFull
		}
	}

	code := newCode()
	for s.links[code] != nil {
		code = newCode()
	}
	l := &Link{Code: code, URL: u.String(), CreatedAt: now, ExpiresAt: now.Add(s.ttl)}
	s.links[code] = l
	return *l, nil
}

// Get returns the link stored under code without counting a hit.
func (s *Store) Get(code string) (Link, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	l, err := s.liveLocked(code)
	if err != nil {
		return Link{}, err
	}
	return *l, nil
}

// Resolve returns the link stored under code and counts a hit.
func (s *Store) Resolve(code string) (Link, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	l, err := s.liveLocked(code)
	if err != nil {
		return Link{}, err
	}
	l.Hits++
	return *l, nil
}

// Len reports how many links are stored, including expired ones not yet swept.
func (s *Store) Len() int {
	s.mu.Lock()
	defer s.mu.Unlock()
	return len(s.links)
}

// Sweep removes expired links and reports how many it removed.
func (s *Store) Sweep() int {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.sweepLocked(s.now())
}

// Run sweeps expired links every interval until ctx is cancelled.
func (s *Store) Run(ctx context.Context, every time.Duration) {
	t := time.NewTicker(every)
	defer t.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-t.C:
			s.Sweep()
		}
	}
}

func (s *Store) liveLocked(code string) (*Link, error) {
	l, ok := s.links[code]
	if !ok {
		return nil, ErrNotFound
	}
	if !s.now().Before(l.ExpiresAt) {
		delete(s.links, code)
		return nil, ErrNotFound
	}
	return l, nil
}

func (s *Store) sweepLocked(now time.Time) int {
	removed := 0
	for code, l := range s.links {
		if !now.Before(l.ExpiresAt) {
			delete(s.links, code)
			removed++
		}
	}
	return removed
}

// Validate accepts absolute http(s) URLs that point at public hosts.
func Validate(rawURL string) (*url.URL, error) {
	if rawURL == "" || len(rawURL) > MaxURLLength {
		return nil, fmt.Errorf("%w: must be 1-%d characters", ErrInvalidURL, MaxURLLength)
	}
	u, err := url.Parse(rawURL)
	if err != nil {
		return nil, fmt.Errorf("%w: could not parse", ErrInvalidURL)
	}
	if u.Scheme != "http" && u.Scheme != "https" {
		return nil, fmt.Errorf("%w: scheme must be http or https", ErrInvalidURL)
	}
	if u.Hostname() == "" {
		return nil, fmt.Errorf("%w: missing host", ErrInvalidURL)
	}
	if u.User != nil {
		return nil, fmt.Errorf("%w: credentials are not allowed", ErrInvalidURL)
	}
	if isLocalHost(u.Hostname()) {
		return nil, fmt.Errorf("%w: private and local hosts are not allowed", ErrInvalidURL)
	}
	return u, nil
}

func isLocalHost(host string) bool {
	h := strings.ToLower(strings.TrimSuffix(host, "."))
	if h == "localhost" {
		return true
	}
	for _, suffix := range []string{".localhost", ".local", ".internal"} {
		if strings.HasSuffix(h, suffix) {
			return true
		}
	}
	ip, err := netip.ParseAddr(h)
	if err != nil {
		return false
	}
	ip = ip.Unmap()
	return ip.IsLoopback() || ip.IsPrivate() || ip.IsUnspecified() ||
		ip.IsLinkLocalUnicast() || ip.IsLinkLocalMulticast() || ip.IsMulticast()
}

func newCode() string {
	return rand.Text()[:codeLength]
}
