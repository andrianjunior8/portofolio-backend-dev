package links

import (
	"errors"
	"testing"
	"time"
)

func newTestStore(ttl time.Duration, max int) (*Store, *time.Time) {
	now := time.Unix(1_700_000_000, 0)
	s := NewStore(ttl, max)
	s.now = func() time.Time { return now }
	return s, &now
}

func TestCreateGetResolve(t *testing.T) {
	s, _ := newTestStore(time.Hour, 10)

	l, err := s.Create("https://go.dev/doc")
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	if len(l.Code) != codeLength {
		t.Fatalf("code %q has length %d, want %d", l.Code, len(l.Code), codeLength)
	}

	for i := 1; i <= 2; i++ {
		got, err := s.Resolve(l.Code)
		if err != nil {
			t.Fatalf("resolve: %v", err)
		}
		if got.URL != "https://go.dev/doc" || got.Hits != int64(i) {
			t.Fatalf("resolve #%d = %+v", i, got)
		}
	}

	got, err := s.Get(l.Code)
	if err != nil || got.Hits != 2 {
		t.Fatalf("get counted a hit or failed: %+v, %v", got, err)
	}
}

func TestLinksExpire(t *testing.T) {
	s, now := newTestStore(time.Minute, 10)
	l, err := s.Create("https://example.com")
	if err != nil {
		t.Fatal(err)
	}

	*now = now.Add(time.Minute)
	if _, err := s.Get(l.Code); !errors.Is(err, ErrNotFound) {
		t.Fatalf("expired link: err = %v, want ErrNotFound", err)
	}
}

func TestCreateWhenFull(t *testing.T) {
	s, now := newTestStore(time.Minute, 2)
	for range 2 {
		if _, err := s.Create("https://example.com"); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := s.Create("https://example.com"); !errors.Is(err, ErrFull) {
		t.Fatalf("err = %v, want ErrFull", err)
	}

	*now = now.Add(time.Minute)
	if _, err := s.Create("https://example.com"); err != nil {
		t.Fatalf("create after expiry freed space: %v", err)
	}
	if s.Len() != 1 {
		t.Fatalf("len = %d, want 1", s.Len())
	}
}

func TestValidate(t *testing.T) {
	cases := []struct {
		url string
		ok  bool
	}{
		{"https://github.com/golang/go", true},
		{"http://example.com:8080/path?q=1", true},
		{"https://8.8.8.8", true},
		{"", false},
		{"example.com", false},
		{"ftp://example.com", false},
		{"javascript:alert(1)", false},
		{"https://user:pass@example.com", false},
		{"http://localhost:3000", false},
		{"http://api.localhost", false},
		{"http://printer.local", false},
		{"http://127.0.0.1", false},
		{"http://10.0.0.5", false},
		{"http://192.168.1.1", false},
		{"http://169.254.169.254/latest/meta-data", false},
		{"http://[::1]", false},
		{"http://[::ffff:127.0.0.1]", false},
		{"https://example.com/" + string(make([]byte, MaxURLLength)), false},
	}
	for _, c := range cases {
		_, err := Validate(c.url)
		if (err == nil) != c.ok {
			t.Errorf("Validate(%.40q) err = %v, want ok=%v", c.url, err, c.ok)
		}
		if err != nil && !errors.Is(err, ErrInvalidURL) {
			t.Errorf("Validate(%.40q) err = %v, want ErrInvalidURL", c.url, err)
		}
	}
}
