package main

import (
	"log"
	"net/http"
	"os"
	"path"
	"strings"
	"time"
)

const apk = "PatrulhaOrbital-Quest.apk"

const basePolicy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; "

var contentTypes = map[string]string{
	".html":   "text/html; charset=utf-8",
	".css":    "text/css; charset=utf-8",
	".js":     "text/javascript; charset=utf-8",
	".webp":   "image/webp",
	".glb":    "model/gltf-binary",
	".apk":    "application/vnd.android.package-archive",
	".sha256": "text/plain; charset=utf-8",
}

func serveSite(site *os.Root, w http.ResponseWriter, r *http.Request) {
	header := w.Header()
	header.Set("X-Content-Type-Options", "nosniff")
	header.Set("X-Frame-Options", "DENY")
	header.Set("Referrer-Policy", "no-referrer")
	header.Set("Cache-Control", "no-cache")
	header.Set("Permissions-Policy", "xr-spatial-tracking=(), camera=(), microphone=(), geolocation=()")
	header.Set("Content-Security-Policy", basePolicy+"connect-src 'none'")
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		header.Set("Allow", "GET, HEAD")
		http.Error(w, "Método não permitido", http.StatusMethodNotAllowed)
		return
	}

	file := strings.TrimPrefix(r.URL.Path, "/")
	switch r.URL.Path {
	case "/", "/index.html":
		file = "index.html"
	case "/navinha", "/navinha/a", "/navinha/b":
		http.Redirect(w, r, r.URL.Path+"/", http.StatusPermanentRedirect)
		return
	case "/navinha/", "/navinha/index.html":
		file = "navinha/index.html"
		header.Set("Content-Security-Policy", basePolicy+"connect-src 'self'; frame-src 'self'")
	case "/navinha/a/", "/navinha/a/index.html", "/navinha/b/", "/navinha/b/index.html":
		file = strings.TrimSuffix(file, "index.html") + "index.html"
		// Somente os dois voos aceitam o comparador da própria origem como pai.
		politicaVoo := strings.Replace(basePolicy, "frame-ancestors 'none'", "frame-ancestors 'self'", 1)
		header.Set("Content-Security-Policy", politicaVoo+"connect-src 'self'")
		header.Set("X-Frame-Options", "SAMEORIGIN")
		header.Set("Permissions-Policy", "xr-spatial-tracking=(self), camera=(), microphone=(), geolocation=()")
	case "/jogar":
		http.Redirect(w, r, "/jogar/", http.StatusPermanentRedirect)
		return
	case "/jogar/", "/jogar/index.html":
		file = "jogar/index.html"
		header.Set("Permissions-Policy", "xr-spatial-tracking=(self), camera=(), microphone=(), geolocation=()")
		// A biblioteca carrega como blobs as texturas embutidas nos modelos GLB.
		header.Set("Content-Security-Policy", basePolicy+"connect-src 'self' blob:")
	case "/downloads/" + apk, "/downloads/" + apk + ".sha256":
		header.Set("Content-Disposition", "attachment; filename="+path.Base(file))
	default:
		switch path.Dir(file) {
		case "assets", "media", "models":
		default:
			http.NotFound(w, r)
			return
		}
	}

	contentType, knownType := contentTypes[path.Ext(file)]
	if !knownType {
		http.NotFound(w, r)
		return
	}

	content, err := site.Open(file)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	defer content.Close()
	info, err := content.Stat()
	if err != nil || !info.Mode().IsRegular() {
		http.NotFound(w, r)
		return
	}

	if strings.HasPrefix(file, "assets/") {
		header.Set("Cache-Control", "public, max-age=31536000, immutable")
	}
	header.Set("Content-Type", contentType)
	http.ServeContent(w, r, info.Name(), info.ModTime(), content)
}

func main() {
	site, err := os.OpenRoot("/site")
	if err != nil {
		log.Fatal(err)
	}
	defer site.Close()

	server := &http.Server{
		Addr:              ":8080",
		ReadTimeout:       15 * time.Second,
		ReadHeaderTimeout: 5 * time.Second,
		WriteTimeout:      10 * time.Minute,
		IdleTimeout:       60 * time.Second,
		MaxHeaderBytes:    32 * 1024,
		Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			serveSite(site, w, r)
		}),
	}
	log.Fatal(server.ListenAndServe())
}
