#!/usr/bin/env python3
"""Loopback-only C3 rehearsal fixture, NOT a production reverse proxy.

Single-threaded, bounded HTTP/1.0 requests; overwrites all trusted forwarding
headers. Use a disposable local certificate. Never install its key as a public
certificate, expose this listener, or use this script for public hosting.
"""
import argparse
import http.client
import http.server
import ssl


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cert", required=True)
    parser.add_argument("--key", required=True)
    parser.add_argument("--port", type=int, default=8844)
    parser.add_argument("--backend-port", type=int, default=8814)
    args = parser.parse_args()
    if not (1024 <= args.port <= 65535 and 1024 <= args.backend_port <= 65535):
        parser.error("Use unprivileged ports")
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.minimum_version = ssl.TLSVersion.TLSv1_2
    context.load_cert_chain(args.cert, args.key)
    origin_host = f"127.0.0.1:{args.port}"

    class Server(http.server.HTTPServer):
        request_queue_size = 8

        def get_request(self):
            socket, address = super().get_request()
            socket.settimeout(5)
            try:
                return context.wrap_socket(socket, server_side=True), address
            except Exception:
                socket.close()
                raise

    class Handler(http.server.BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass  # No request URLs, cookies or bodies in fixture logs.

        def do_GET(self):
            self.proxy()

        def do_POST(self):
            self.proxy()

        def proxy(self):
            connection = None
            try:
                if self.headers.get_all("Host") != [origin_host] or not self.path.startswith("/") or self.path.startswith("//"):
                    self.send_error(400)
                    return
                lengths = self.headers.get_all("Content-Length", [])
                if len(lengths) > 1 or self.headers.get("Transfer-Encoding"):
                    self.send_error(400)
                    return
                size = int(lengths[0]) if lengths else 0
                if size < 0 or size > 4096:
                    self.send_error(413)
                    return
                body = self.rfile.read(size)
                if len(body) != size:
                    self.send_error(400)
                    return
                headers = {}
                for name in ("Origin", "Cookie", "Content-Type", "X-ClueLab-Request", "Sec-Fetch-Site", "Sec-Fetch-Mode"):
                    values = self.headers.get_all(name, [])
                    if len(values) > 1:
                        self.send_error(400)
                        return
                    if values:
                        headers[name] = values[0]
                headers.update({"Host": f"127.0.0.1:{args.backend_port}", "X-Forwarded-Host": origin_host,
                                "X-Forwarded-Proto": "https", "X-Forwarded-For": self.client_address[0]})
                connection = http.client.HTTPConnection("127.0.0.1", args.backend_port, timeout=12)
                connection.request(self.command, self.path, body=body, headers=headers)
                response = connection.getresponse()
                payload = response.read(1024 * 1024 + 1)
                if len(payload) > 1024 * 1024:
                    raise ValueError("oversized fixture response")
                self.send_response(response.status)
                for name, value in response.getheaders():
                    if name.lower() not in {"connection", "transfer-encoding", "content-length", "server", "date"}:
                        self.send_header(name, value)
                self.send_header("Content-Length", str(len(payload)))
                self.send_header("Connection", "close")
                self.end_headers()
                self.wfile.write(payload)
            except (OSError, ValueError, http.client.HTTPException):
                self.send_error(502, "Local HTTPS fixture could not reach the player")
            finally:
                if connection:
                    connection.close()

    with Server(("127.0.0.1", args.port), Handler) as server:
        print(f"LOCAL REHEARSAL ONLY https://{origin_host}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
