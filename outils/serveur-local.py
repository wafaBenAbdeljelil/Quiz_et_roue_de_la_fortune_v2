#!/usr/bin/env python3
"""Serveur statique de développement.

GitHub Pages sert des fichiers statiques : ce serveur fait la même chose, avec
les bons types MIME pour les modules ES et sans cache.

Il ajoute une seule chose, strictement réservée au développement : les routes
/apercu/ et /apercu/admin/ servent les pages réelles, inchangées, auxquelles il
injecte une carte d'importation redirigeant les services d'accès aux données
vers les doublures de outils/apercu/. Cela permet de vérifier l'intégralité du
parcours sans projet Supabase, sans jamais glisser de code de test dans les
fichiers déployés.
"""
import functools
import http.server
import os
import re
import socketserver
import sys

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8123

CARTE_IMPORTATION = """<base href="/">
<script type="importmap">
{
  "imports": {
    "/src/data/configuration.js":    "/outils/apercu/faux-configuration.js",
    "/src/data/lots.js":             "/outils/apercu/faux-lots.js",
    "/src/data/statistiques.js":     "/outils/apercu/faux-statistiques.js",
    "/src/data/authentification.js": "/outils/apercu/faux-authentification.js"
  }
}
</script>
<style>body::before{content:"APERÇU LOCAL — données simulées";position:fixed;z-index:999;
top:0;left:0;right:0;text-align:center;font:700 11px/18px system-ui,sans-serif;
background:#E0A82E;color:#1E3A16}</style>
"""

APERCUS = {
    "/apercu/": "index.html",
    "/apercu": "index.html",
    "/apercu/admin/": "admin/index.html",
    "/apercu/admin": "admin/index.html",
}


class Gestionnaire(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".css": "text/css",
        ".json": "application/json",
        ".svg": "image/svg+xml",
    }

    def do_GET(self):
        chemin = self.path.split("?")[0]
        if chemin in APERCUS:
            return self.servir_apercu(APERCUS[chemin])
        return super().do_GET()

    def servir_apercu(self, fichier):
        complet = os.path.join(RACINE, fichier)
        if not os.path.exists(complet):
            self.send_error(404, f"{fichier} introuvable")
            return
        with open(complet, encoding="utf-8") as f:
            html = f.read()
        html = re.sub(r"(<head[^>]*>)", r"\1\n" + CARTE_IMPORTATION, html, count=1)
        octets = html.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(octets)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(octets)

    def end_headers(self):
        if "Cache-Control" not in self._headers_buffer_names():
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _headers_buffer_names(self):
        return [h.decode("latin-1").split(":")[0] for h in getattr(self, "_headers_buffer", [])]

    def log_message(self, formatted, *args):
        sys.stderr.write("%s - %s\n" % (self.address_string(), formatted % args))


socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Gestionnaire, directory=RACINE)) as serveur:
    print(f"Développement : http://127.0.0.1:{PORT}/", flush=True)
    print(f"Aperçu simulé : http://127.0.0.1:{PORT}/apercu/", flush=True)
    serveur.serve_forever()
