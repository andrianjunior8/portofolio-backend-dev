package httpx

import (
	"net/http/httptest"
	"testing"
	"time"
)

func TestClientIP(t *testing.T) {
	cases := []struct {
		name    string
		trust   bool
		headers map[string]string
		want    string
	}{
		{"remote addr", false, nil, "192.0.2.1"},
		{"ignores headers when untrusted", false, map[string]string{"Fly-Client-IP": "203.0.113.9"}, "192.0.2.1"},
		{"fly header", true, map[string]string{"Fly-Client-IP": "203.0.113.9"}, "203.0.113.9"},
		{"last forwarded hop", true, map[string]string{"X-Forwarded-For": "6.6.6.6, 203.0.113.7"}, "203.0.113.7"},
		{"falls back without headers", true, nil, "192.0.2.1"},
	}
	for _, c := range cases {
		r := httptest.NewRequest("GET", "/", nil) // RemoteAddr is 192.0.2.1:1234
		for k, v := range c.headers {
			r.Header.Set(k, v)
		}
		if got := ClientIP(r, c.trust); got != c.want {
			t.Errorf("%s: ClientIP = %q, want %q", c.name, got, c.want)
		}
	}
}

func TestSecondsRoundsUp(t *testing.T) {
	for d, want := range map[time.Duration]string{
		0:                       "0",
		time.Millisecond:        "1",
		time.Second:             "1",
		1500 * time.Millisecond: "2",
	} {
		if got := Seconds(d); got != want {
			t.Errorf("Seconds(%v) = %q, want %q", d, got, want)
		}
	}
}
