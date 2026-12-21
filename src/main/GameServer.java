package main;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import jakarta.json.*;
import java.io.*;
import java.net.InetSocketAddress;
import java.net.InetAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Paths;
import java.nio.file.Path;
import java.util.Collections;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Map;
import java.util.concurrent.*;

/** Deliberately loopback-only HTTP adapter with a fixed public asset allowlist. */
public final class GameServer implements AutoCloseable {
    record PlayerAsset(String resource, String contentType) {}
    static final Map<String, PlayerAsset> PLAYER_ASSETS = Map.of(
            "/", new PlayerAsset("index.html", "text/html"),
            "/app.js", new PlayerAsset("app.js", "text/javascript"),
            "/presentation.mjs", new PlayerAsset("presentation.mjs", "text/javascript"),
            "/style.css", new PlayerAsset("style.css", "text/css"),
            "/favicon.svg", new PlayerAsset("favicon.svg", "image/svg+xml"));
    private final HttpServer http;
    private final GameService game;
    private final ThreadPoolExecutor requests = new ThreadPoolExecutor(4, 4, 0, TimeUnit.SECONDS,
            new ArrayBlockingQueue<>(64), GameService.daemonThreads("cluelab-http"));
    private final String authority;
    private final boolean releasePlayer;
    private PlayerHttpExecutor limitedRequests;
    private VisitorAdmission admission;
    private TopicRequestApi topics;
    private PlayerOperations operations;
    private final java.util.concurrent.atomic.AtomicLong handled = new java.util.concurrent.atomic.AtomicLong(), limited = new java.util.concurrent.atomic.AtomicLong(), failed = new java.util.concurrent.atomic.AtomicLong();

    public GameServer(int port, GameService game) throws IOException {
        this(port, game, false);
    }
    private GameServer(int port, GameService game, boolean releasePlayer) throws IOException {
        this.game = game;
        this.releasePlayer = releasePlayer;
        http = HttpServer.create(new InetSocketAddress("127.0.0.1", port), 32);
        authority = "127.0.0.1:" + http.getAddress().getPort();
        http.createContext("/", this::handle);
        http.setExecutor(requests);
    }
    GameServer(int port, GameService game, GameConfig config, TopicRequests requests) throws IOException {
        this(port, game);
        try {
            PackCatalog.require(!config.releasePlayer, "Release players cannot attach topic requests");
            topics = new TopicRequestApi(requests, config, game);
        }
        catch (IOException error) { http.stop(0); this.requests.shutdownNow(); throw error; }
    }

    /** Do not even construct the request ledger/readiness registration in release mode. */
    static GameServer configured(int port, GameService game, GameConfig config, Path requestRoot) throws IOException {
        if (!config.releasePlayer) return new GameServer(port, game, config, new TopicRequests(requestRoot));
        if (config.limits != null) {
            config.limits.requireTransport();
            PackCatalog.require(game.usesLimits(config.limits), "Configure matching game search limits before exposing a C2 player");
        }
        GameServer server = new GameServer(port, game, true);
        server.operations = config.operations;
        if (config.limits != null) {
            server.limitedRequests = new PlayerHttpExecutor(config.limits);
            server.http.setExecutor(server.limitedRequests);
            server.admission = new VisitorAdmission(config.limits, game);
        }
        return server;
    }

    public String url() { return "http://" + authority; }
    public void start() {
        http.start();
        if (topics != null) try { topics.player.started(); } catch (IOException e) { close(); throw new IllegalStateException("Could not register the player catalog",e); }
    }

    private void handle(HttpExchange exchange) throws IOException {
        try {
            exchange.getResponseHeaders().set("Cache-Control", "no-store");
            exchange.getResponseHeaders().set("X-Content-Type-Options", "nosniff");
            exchange.getResponseHeaders().set("Referrer-Policy", "no-referrer");
            exchange.getResponseHeaders().set("Content-Security-Policy",
                    "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
            InetAddress client = operations == null ? exchange.getRemoteAddress().getAddress() : operations.client(exchange, authority);
            if (operations == null && !authority.equals(exchange.getRequestHeaders().getFirst("Host"))) {
                throw new GameService.GameError(403, "Use the printed 127.0.0.1 address.");
            }
            String origin = exchange.getRequestHeaders().getFirst("Origin");
            String site = exchange.getRequestHeaders().getFirst("Sec-Fetch-Site");
            boolean navigation = operations != null && exchange.getRequestMethod().equals("GET") && exchange.getRequestURI().toString().equals("/")
                    && "navigate".equals(exchange.getRequestHeaders().getFirst("Sec-Fetch-Mode")) && origin == null;
            if ((origin != null && !(operations == null ? url() : operations.origin).equals(origin)) || ("cross-site".equals(site) && !navigation)
                    || (operations != null && exchange.getRequestMethod().equals("POST") && origin == null)
                    || (operations != null && exchange.getRequestHeaders().get("Origin") != null && exchange.getRequestHeaders().get("Origin").size() != 1)) {
                throw new GameService.GameError(403, "Cross-origin requests are not allowed.");
            }
            if (limitedRequests != null) limitedRequests.checkQueue();
            String path = exchange.getRequestURI().getRawPath();
            if (exchange.getRequestURI().getRawQuery() != null) throw new GameService.GameError(400, "Query parameters are not supported.");
            String method = exchange.getRequestMethod();
            if (path.startsWith("/api/")) {
                if (releasePlayer && !releaseEndpoint(path)) throw new GameService.GameError(404, "Endpoint not found.");
                if (!method.equals("GET") && !method.equals("POST")) throw new GameService.GameError(405, "Method not allowed.");
                if (method.equals("POST") && !"1".equals(exchange.getRequestHeaders().getFirst("X-ClueLab-Request"))) {
                    throw new GameService.GameError(403, "Missing same-origin request header.");
                }
                api(exchange, method, path, client);
            } else {
                if (!method.equals("GET")) throw new GameService.GameError(405, "Method not allowed.");
                PlayerAsset asset = PLAYER_ASSETS.get(path);
                if (asset == null) throw new GameService.GameError(404, "Not found.");
                try (InputStream input = GameServer.class.getResourceAsStream("/web/" + asset.resource())) {
                    if (input == null) throw new IOException("Missing packaged web resource.");
                    send(exchange, 200, asset.contentType(), readLimited(input, 128 * 1024));
                }
            }
        } catch (GameService.GameError error) {
            exchange.getResponseHeaders().set("Connection", "close");
            if (error.retryAfter > 0) exchange.getResponseHeaders().set("Retry-After", "" + error.retryAfter);
            json(exchange, error.status, Json.createObjectBuilder().add("error", error.getMessage()).build());
        } catch (JsonException | IllegalArgumentException error) {
            json(exchange, 400, Json.createObjectBuilder().add("error", "Invalid JSON request.").build());
        } catch (Exception error) {
            System.err.println("Treydmark Trivia HTTP failure (" + error.getClass().getSimpleName() + ").");
            json(exchange, 500, Json.createObjectBuilder().add("error", "The local server could not complete this request.").build());
        } finally {
            handled.incrementAndGet();
            if (exchange.getResponseCode() == 429) limited.incrementAndGet();
            if (exchange.getResponseCode() >= 500) failed.incrementAndGet();
            exchange.close();
        }
    }

    private static boolean releaseEndpoint(String path) {
        return path.equals("/api/session") || path.equals("/api/session/identity") || path.equals("/api/games")
                || path.matches("/api/games/[a-f0-9-]{36}(/(answer|advance))?");
    }

    private void api(HttpExchange exchange, String method, String path, InetAddress client) throws IOException {
        String owner = path.equals("/api/session/identity") ? "" : cookie(exchange);
        if (topics != null && path.startsWith("/api/topic-requests")) { json(exchange,200,topics.handle(exchange,method,path,owner,url())); return; }
        if (path.equals("/api/session/identity") && method.equals("POST")) {
            JsonObject body = body(exchange); fields(body, "confirmed");
            if (body.get("confirmed") != JsonValue.TRUE) throw new GameService.GameError(400, "Explicitly confirm a new game session.");
            String session = newSession(client);
            sessionCookie(exchange, session);
            json(exchange, 200, sessionView(session));
        } else if (path.equals("/api/session") && method.equals("GET")) {
            if (admission != null && !owner.isEmpty()) game.authorizedIdentity(owner);
            String session = owner.isEmpty() ? newSession(client) : game.openSession(owner);
            sessionCookie(exchange, session);
            json(exchange, 200, sessionView(session));
        } else if (path.equals("/api/games") && method.equals("POST")) {
            JsonObject body = body(exchange);
            fields(body, "requestId", "topicId", "difficulty", "packVersion", "replay");
            JsonValue replay = body.get("replay");
            if (replay != JsonValue.TRUE && replay != JsonValue.FALSE) throw new GameService.GameError(400, "replay must be a boolean.");
            json(exchange, 200, game.startGame(owner, string(body, "requestId"), string(body, "topicId"),
                    string(body, "difficulty"), string(body, "packVersion"), body.getBoolean("replay")));
        } else if (path.matches("/api/games/[a-f0-9-]{36}") && method.equals("GET")) {
            json(exchange, 200, game.getGame(owner, path.substring("/api/games/".length())));
        } else if (path.matches("/api/games/[a-f0-9-]{36}/(answer|advance)") && method.equals("POST")) {
            JsonObject body = body(exchange);
            int suffix = path.lastIndexOf('/');
            String id = path.substring("/api/games/".length(), suffix);
            if (path.endsWith("/answer")) {
                fields(body, "roundId", "answer");
                json(exchange, 200, game.answerGame(owner, id, string(body, "roundId"), string(body, "answer")));
            } else {
                fields(body, "roundId");
                json(exchange, 200, game.advanceGame(owner, id, string(body, "roundId")));
            }
        } else if (path.equals("/api/rounds") && method.equals("POST")) {
            JsonObject body = body(exchange);
            if (game.usesCatalog()) {
                if (!body.keySet().equals(new HashSet<>(Arrays.asList("topicId", "difficulty", "packVersion", "replay")))
                        || body.get("topicId").getValueType() != JsonValue.ValueType.STRING
                        || body.get("difficulty").getValueType() != JsonValue.ValueType.STRING
                        || body.get("packVersion").getValueType() != JsonValue.ValueType.STRING
                        || (body.get("replay") != JsonValue.TRUE && body.get("replay") != JsonValue.FALSE)) {
                    throw new GameService.GameError(400, "Send topicId, difficulty, packVersion, and a boolean replay flag.");
                }
                json(exchange, 200, game.start(owner, body.getString("topicId"), body.getString("difficulty"),
                        body.getString("packVersion"), body.getBoolean("replay")));
                return;
            }
            if (!body.keySet().equals(Collections.singleton("difficulty")) || body.get("difficulty").getValueType() != JsonValue.ValueType.STRING) {
                throw new GameService.GameError(400, "Choose a difficulty to start a round.");
            }
            json(exchange, 200, game.start(owner, body.getString("difficulty")));
        } else if (path.matches("/api/rounds/[a-f0-9-]{36}") && method.equals("GET")) {
            json(exchange, 200, game.get(owner, path.substring("/api/rounds/".length())));
        } else if (path.matches("/api/rounds/[a-f0-9-]{36}/answer") && method.equals("POST")) {
            JsonObject body = body(exchange);
            if (!body.keySet().equals(Collections.singleton("answer")) || body.get("answer").getValueType() != JsonValue.ValueType.STRING) {
                throw new GameService.GameError(400, "Only a string answer is accepted.");
            }
            String id = path.substring("/api/rounds/".length(), path.length() - "/answer".length());
            json(exchange, 200, game.submit(owner, id, body.getString("answer")));
        } else throw new GameService.GameError(404, "Endpoint not found.");
    }

    private JsonObject sessionView(String session) {
        JsonObject snapshot = game.current(session);
        return Json.createObjectBuilder(snapshot).add("topicRequestsEnabled", topics != null).build();
    }
    private String newSession(InetAddress client) {
        return admission == null ? game.openSession(null) : admission.create(client);
    }
    private String cookieName() { return (operations == null ? "" : "__Host-") + game.cookieName(); }
    private void sessionCookie(HttpExchange exchange, String session) {
        exchange.getResponseHeaders().add("Set-Cookie", cookieName() + "=" + session + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" + game.remainingSeconds(session) + (operations == null ? "" : "; Secure"));
    }

    static void fields(JsonObject body, String... names) {
        if (!body.keySet().equals(new HashSet<>(Arrays.asList(names)))) {
            throw new GameService.GameError(400, "Expected exactly: " + String.join(", ", names) + ".");
        }
    }

    static String string(JsonObject body, String field) {
        if (body.get(field).getValueType() != JsonValue.ValueType.STRING) throw new GameService.GameError(400, field + " must be a string.");
        return body.getString(field);
    }

    private String cookie(HttpExchange exchange) {
        String header = exchange.getRequestHeaders().getFirst("Cookie");
        String found = null, old = null;
        if (header != null) for (String value : header.split(";")) {
            String[] pair=value.trim().split("=",2);
            if(operations==null&&pair.length==2&&pair[0].equals("cluelab")&&!game.cookieName().equals("cluelab"))old=pair[1];
            if(pair.length==2&&pair[0].equals(cookieName())){
                String token=pair[1];
                if(token.length()>=2&&token.startsWith("\"")&&token.endsWith("\""))token=token.substring(1,token.length()-1);
                if (found != null || !TopicBuilder.uuid(token)) throw new GameService.GameError(410, "Game recovery cookie is invalid or duplicated. Explicitly start a new game session.");
                found = token;
            }
        }
        if (found == null && old != null) throw new GameService.GameError(410, "This browser has an old memory-only game cookie. It cannot restore pre-upgrade scores. Explicitly start a new game session.");
        return found == null ? "" : found;
    }

    static JsonObject body(HttpExchange exchange) throws IOException {
        String type = exchange.getRequestHeaders().getFirst("Content-Type");
        if (type == null || !type.split(";", 2)[0].trim().equalsIgnoreCase("application/json")) {
            throw new GameService.GameError(415, "Use application/json.");
        }
        byte[] bytes = readLimited(exchange.getRequestBody(), 4096);
        String text;
        try { text = StandardCharsets.UTF_8.newDecoder().decode(java.nio.ByteBuffer.wrap(bytes)).toString(); }
        catch (java.nio.charset.CharacterCodingException error) { throw new GameService.GameError(400, "Use valid UTF-8 JSON."); }
        try { return PackCatalog.parse(text, "request"); }
        catch (IOException invalid) { throw new GameService.GameError(400, "Use one valid JSON object without duplicate properties."); }
    }

    private static byte[] readLimited(InputStream input, int limit) throws IOException {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        byte[] buffer = new byte[1024];
        int count;
        while ((count = input.read(buffer)) != -1) {
            if (output.size() + count > limit) throw new GameService.GameError(413, "Request too large.");
            output.write(buffer, 0, count);
        }
        return output.toByteArray();
    }

    private static void json(HttpExchange exchange, int status, JsonObject body) throws IOException {
        send(exchange, status, "application/json", body.toString().getBytes(StandardCharsets.UTF_8));
    }

    private static void send(HttpExchange exchange, int status, String type, byte[] bytes) throws IOException {
        exchange.getResponseHeaders().set("Content-Type", type + "; charset=utf-8");
        exchange.sendResponseHeaders(status, bytes.length);
        exchange.getResponseBody().write(bytes);
    }

    @Override public void close() {
        http.stop(0);
        requests.shutdownNow();
        if (limitedRequests != null) limitedRequests.close();
        game.close();
        if (topics != null) try { topics.close(); } catch (IOException ignored) { System.err.println("Player catalog lease could not be closed cleanly."); }
    }

    JsonObject operationalStatus() {
        return Json.createObjectBuilder().add("handled", handled.get()).add("limited429", limited.get()).add("errors5xx", failed.get())
                .add("http", limitedRequests == null ? Json.createObjectBuilder().build() : limitedRequests.status())
                .add("game", game.operationalStatus()).build();
    }

    public static void main(String[] args) throws Exception {
        if (args.length <= 1) {
            GameConfig config = GameConfig.load(Paths.get(args.length == 0 ? "data/game.json" : args[0]));
            if (config.limits != null) config.limits.requireTransport();
            if (config.operations != null) {
                try (PlayerRuntime runtime = new PlayerRuntime(config)) {
                    CollectionIndex indexes = new CollectionIndex(config);
                    GameService service = new GameService(config.catalog, indexes::ask).limited(config.limits)
                            .durable(new GameStore(config.dataRoot.resolve("games"), config.gameTarget()));
                    try (service; GameServer server = configured(config.port, service, config, TopicRequests.DEFAULT_ROOT)) {
                        Thread shutdown = new Thread(() -> { server.close(); runtime.close(); }, "cluelab-c3-shutdown");
                        Runtime.getRuntime().addShutdownHook(shutdown);
                        server.start(); runtime.start(server);
                        System.out.println("Treydmark Trivia HTTPS proxy origin: " + config.operations.origin + "; private backend: " + server.url());
                        try { new CountDownLatch(1).await(); } finally { Runtime.getRuntime().removeShutdownHook(shutdown); }
                    }
                }
                return;
            }
            CollectionIndex indexes = new CollectionIndex(config);
            GameStore store = new GameStore(GameStore.configuredRoot(), config.gameTarget());
            GameService service = new GameService(config.catalog, indexes::ask);
            if (config.limits != null) service.limited(config.limits);
            run(config.port, service.durable(store), config);
            return;
        }
        if (args.length != 0 && args.length != 5 && args.length != 6) throw new IllegalArgumentException("Expected: [index-base index-type scorer questions-file port [easy-questions-file]]");
        String base = args.length == 0 ? "indexes/demo" : args[0];
        int type = args.length == 0 ? 1 : Integer.parseInt(args[1]);
        int scorer = args.length == 0 ? 4 : Integer.parseInt(args[2]);
        String questions = args.length == 0 ? "data/demo/questions.txt" : args[3];
        int port = args.length == 0 ? 8765 : Integer.parseInt(args[4]);
        if (type < 1 || type > 3 || scorer < 1 || scorer > 4 || port < 1 || port > 65535) {
            throw new IllegalArgumentException("Index type 1-3, scorer 1-4, and port 1-65535 are required.");
        }
        java.nio.file.Path easyQuestions = args.length == 0 ? Paths.get("data/demo/easy-questions.txt")
                : args.length == 6 ? Paths.get(args[5]) : null;
        GameService game = new GameService(Paths.get(questions), easyQuestions, (category, clue) -> {
            try (Indexer indexer = new Indexer(base, type); QueryEngine engine = new QueryEngine(type, scorer, indexer)) {
                return engine.ask(category + " " + clue, 10);
            }
        });
        String target = GameStore.identity("legacy:" + Paths.get(questions).toRealPath() + ":" + (easyQuestions == null ? "" : easyQuestions.toRealPath())
                + ":" + Paths.get(base).toAbsolutePath().normalize() + ":" + type + ":" + scorer);
        game.durable(new GameStore(GameStore.configuredRoot(), target));
        run(port, game);
    }

    private static void run(int port, GameService game) throws Exception {
        run(port,game,null);
    }
    private static void run(int port, GameService game, GameConfig config) throws Exception {
        try (game; GameServer server = config == null ? new GameServer(port,game) : configured(port,game,config,TopicRequests.DEFAULT_ROOT)) {
            Runtime.getRuntime().addShutdownHook(new Thread(server::close));
            server.start();
            System.out.println((config != null && config.releasePlayer ? "Treydmark Trivia release player (local verification): " : "Treydmark Trivia local prototype: ") + server.url());
            System.out.println("Private durable games; absolute two-hour sessions. No archive writes. Ctrl+C to stop.");
            new CountDownLatch(1).await();
        }
    }
}
