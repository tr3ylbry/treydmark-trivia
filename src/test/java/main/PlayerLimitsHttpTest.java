package main;

import jakarta.json.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import java.io.*;
import java.net.*;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import static org.junit.jupiter.api.Assertions.*;

/** Real sockets and forked JDK 21 servers: no timeout is inferred from the client timeout alone. */
class PlayerLimitsHttpTest {
    @TempDir Path temp;
    Path config, store;
    PlayerLimits limits;
    Process process;
    String url, cookie;
    final List<String> output = new CopyOnWriteArrayList<>();
    final List<Socket> sockets = new ArrayList<>();
    final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();

    @BeforeEach void setup() throws Exception {
        temp = temp.toRealPath(); store = temp.resolve("saves");
        limits = PlayerLimits.parse(Json.createObjectBuilder(PlayerLimits.defaults().json)
                .add("httpWorkers", 2).add("httpQueue", 2).add("httpQueueMs", 150)
                .add("requestSeconds", 2).add("responseSeconds", 3).add("connections", 8).build());
        Path bundle = temp.resolve("release");
        PlayerRelease.prepare(SolarFixtures.CATALOG, SolarFixtures.CREDITS,
                bundle, temp.resolve("indexes"), "solar-system-exploration", "standard", 18813, limits);
        config = bundle.resolve("game.json"); boot();
    }
    @AfterEach void cleanup() throws Exception {
        for (Socket socket : sockets) socket.close(); stop();
    }
    void boot() throws Exception {
        output.clear(); List<String> args = new ArrayList<>();
        args.add(Path.of(System.getProperty("java.home"), "bin/java").toString());
        limits.transportProperties().forEach((key, value) -> args.add("-D" + key + "=" + value));
        args.addAll(List.of("-cp", System.getProperty("java.class.path"), "main.PlayerLimitsFixtureServer", config.toString(), store.toString()));
        ProcessBuilder builder = new ProcessBuilder(args).redirectErrorStream(true);
        builder.environment().put("CLUELAB_ASSISTANCE_ENABLED", "false"); process = builder.start();
        Thread reader = new Thread(() -> {
            try (BufferedReader lines = process.inputReader()) { String line; while ((line = lines.readLine()) != null) output.add(line); }
            catch (IOException ignored) {}
        }); reader.setDaemon(true); reader.start();
        long end = System.nanoTime() + TimeUnit.SECONDS.toNanos(10);
        while (System.nanoTime() < end) {
            Optional<String> ready = output.stream().filter(line -> line.startsWith("READY ")).findFirst();
            if (ready.isPresent()) { url = ready.get().substring(6); return; }
            if (!process.isAlive()) fail("Child exited: " + output);
            Thread.sleep(10);
        }
        fail("Child did not start: " + output);
    }
    void stop() throws Exception {
        if (process != null && process.isAlive()) { process.destroy(); assertTrue(process.waitFor(5, TimeUnit.SECONDS)); }
    }
    HttpResponse<String> call(String method, String path, JsonObject data, String owner, String... headers) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create(url + path)).timeout(Duration.ofSeconds(8));
        if (owner != null) request.header("Cookie", owner);
        for (int i = 0; i < headers.length; i += 2) request.header(headers[i], headers[i + 1]);
        if (data != null) request.header("Origin", url).header("X-ClueLab-Request", "1").header("Content-Type", "application/json");
        return client.send(request.method(method, data == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(data.toString())).build(), HttpResponse.BodyHandlers.ofString());
    }
    JsonObject json(HttpResponse<String> response) throws Exception {
        assertEquals(200, response.statusCode(), response.body()); return IntakeFiles.parse(response.body(), "HTTP test response");
    }
    void identity() throws Exception {
        var response = call("GET", "/api/session", null, null); json(response);
        cookie = response.headers().firstValue("Set-Cookie").orElseThrow().split(";", 2)[0];
    }
    Path save() throws Exception { return store.resolve(GameConfig.load(config).gameTarget()).resolve("state.json"); }
    Socket socket() throws Exception {
        Socket socket = new Socket(); socket.connect(new InetSocketAddress("127.0.0.1", URI.create(url).getPort()), 2000);
        socket.setSoTimeout(7000); sockets.add(socket); return socket;
    }
    void write(Socket socket, String text) throws Exception { socket.getOutputStream().write(text.getBytes(StandardCharsets.US_ASCII)); socket.getOutputStream().flush(); }
    String read(Socket socket) throws Exception { return new String(socket.getInputStream().readAllBytes(), StandardCharsets.UTF_8); }
    void closed(Socket socket) throws Exception {
        try { assertEquals(-1, socket.getInputStream().read(), "Timed-out incomplete request must not create a session response"); }
        catch (SocketException reset) { /* A server-side reset also proves the incomplete connection closed. */ }
    }
    String bodyHeaders(int length) {
        return "POST /api/session/identity HTTP/1.1\r\nHost: " + URI.create(url).getAuthority()
                + "\r\nOrigin: " + url + "\r\nX-ClueLab-Request: 1\r\nContent-Type: application/json\r\nContent-Length: " + length + "\r\nConnection: close\r\n\r\n";
    }

    @Test void sharedAddressAdmissionRejectsForgedForwardingButPreservesAuthenticatedPlayAndRestart() throws Exception {
        identity(); String original = cookie;
        var second = call("GET", "/api/session", null, null); assertEquals(200, second.statusCode());
        String other = second.headers().firstValue("Set-Cookie").orElseThrow().split(";", 2)[0];
        assertEquals(200, call("GET", "/api/session", null, null).statusCode());
        byte[] before = Files.readAllBytes(save());
        for (int i = 0; i < 20; i++) {
            var response = call("GET", "/api/session", null, null, "Forwarded", "for=192.0.2." + i, "X-Forwarded-For", "198.51.100." + i);
            assertEquals(429, response.statusCode()); assertTrue(response.headers().firstValue("Retry-After").isPresent());
            assertTrue(response.headers().firstValue("Set-Cookie").isEmpty());
        }
        assertArrayEquals(before, Files.readAllBytes(save()));
        var replacement = call("POST", "/api/session/identity", Json.createObjectBuilder().add("confirmed", true).build(), original);
        assertEquals(429, replacement.statusCode()); assertTrue(replacement.headers().firstValue("Set-Cookie").isEmpty());
        assertArrayEquals(before, Files.readAllBytes(save()));
        String name = original.substring(0, original.indexOf('='));
        assertEquals(410, call("GET", "/api/session", null, name + "=\"").statusCode());
        assertEquals(410, call("GET", "/api/session", null, name + "=" + UUID.randomUUID()).statusCode());
        JsonObject body = start(false); JsonObject game = json(call("POST", "/api/games", body, original));
        assertEquals(game.getString("id"), json(call("POST", "/api/games", body, original)).getString("id"));
        ready(game);
        byte[] committed = Files.readAllBytes(save());
        assertEquals(404, call("GET", "/api/games/" + game.getString("id"), null, other).statusCode());
        assertEquals(404, call("POST", "/api/games/" + game.getString("id") + "/answer",
                Json.createObjectBuilder().add("roundId", game.getJsonObject("round").getString("id")).add("answer", "Wrong").build(), other).statusCode());
        assertArrayEquals(committed, Files.readAllBytes(save()));
        JsonObject recovered = json(call("GET", "/api/session", null, original));
        stop(); boot();
        assertEquals(recovered, json(call("GET", "/api/session", null, original)));
        assertFalse(Files.exists(store.resolve("requests-must-not-exist")));
    }

    @Test void productionLauncherRejectsMissingTransportPropertiesBeforeCreatingStorage() throws Exception {
        Path unused = Path.of("drafts/local/c2-missing-properties-" + UUID.randomUUID()).toAbsolutePath();
        ProcessBuilder builder = new ProcessBuilder(Path.of(System.getProperty("java.home"), "bin/java").toString(), "-cp",
                System.getProperty("java.class.path"), "main.GameServer", config.toString()).redirectErrorStream(true);
        builder.environment().put("CLUELAB_ASSISTANCE_ENABLED", "false");
        builder.environment().put("CLUELAB_GAME_STORE_ROOT", unused.toString());
        Process rejected = builder.start();
        try {
            assertTrue(rejected.waitFor(8, TimeUnit.SECONDS)); assertNotEquals(0, rejected.exitValue());
            assertTrue(new String(rejected.getInputStream().readAllBytes(), StandardCharsets.UTF_8).contains("JVM startup options"));
            assertFalse(Files.exists(unused));
        } finally { if (rejected.isAlive()) rejected.destroyForcibly(); }
    }

    @Test void slowHeadersAreClosedByServerAndAllWorkersRecover() throws Exception {
        byte[] before = Files.readAllBytes(save()); long start = System.nanoTime();
        for (int i = 0; i < 4; i++) {
            Socket socket = socket(); write(socket, "GET /api/session HTTP/1.1\r\nHost: " + URI.create(url).getAuthority() + "\r\nX-Slow:");
        }
        for (Socket socket : sockets) closed(socket);
        assertTrue(System.nanoTime() - start < TimeUnit.SECONDS.toNanos(6));
        assertArrayEquals(before, Files.readAllBytes(save())); identity();
    }

    @Test void slowBodiesAreClosedByServerWithoutCreatingOwnersOrMutatingSave() throws Exception {
        byte[] before = Files.readAllBytes(save()); long start = System.nanoTime();
        for (int i = 0; i < 2; i++) { Socket socket = socket(); write(socket, bodyHeaders(18) + "{"); }
        for (Socket socket : sockets) closed(socket);
        assertTrue(System.nanoTime() - start < TimeUnit.SECONDS.toNanos(6));
        assertArrayEquals(before, Files.readAllBytes(save())); identity();
    }

    @Test void expiredQueuedRequestsGetRetryGuidanceAndOverflowConnectionsAreClosed() throws Exception {
        String denied = "{\"confirmed\":false}";
        Socket a = socket(), b = socket(); write(a, bodyHeaders(denied.length()) + "{"); write(b, bodyHeaders(denied.length()) + "{");
        Thread.sleep(80);
        String get = "GET /api/session HTTP/1.1\r\nHost: " + URI.create(url).getAuthority() + "\r\nConnection: close\r\n\r\n";
        Socket queued = socket(), queued2 = socket(); write(queued, get); write(queued2, get);
        Thread.sleep(80);
        Socket overflow = socket(); write(overflow, get); closed(overflow);
        Thread.sleep(180); write(a, denied.substring(1)); write(b, denied.substring(1));
        String response = read(queued), second = read(queued2);
        assertTrue(response.startsWith("HTTP/1.1 503"), response); assertTrue(second.startsWith("HTTP/1.1 503"), second);
        assertTrue(response.toLowerCase(Locale.ROOT).contains("retry-after: 2"));
        assertTrue(response.contains("Reconnect")); assertFalse(response.contains("Set-Cookie"));
        identity();
    }

    static JsonObject start(boolean replay) {
        return Json.createObjectBuilder().add("requestId", UUID.randomUUID().toString()).add("topicId", "solar-system-exploration")
                .add("difficulty", "standard").add("packVersion", "1.0.2").add("replay", replay).build();
    }
    JsonObject ready(JsonObject game) throws Exception {
        for (int i = 0; i < 100; i++) {
            game = json(call("GET", "/api/games/" + game.getString("id"), null, cookie));
            if (!game.getJsonObject("round").getString("state").equals("THINKING")) return game;
            Thread.sleep(10);
        }
        throw new AssertionError("Computer did not finish");
    }
    @Test void engineFailureCompletesFiveCluesWithStableDuplicateReceiptsReplayAndRestartRecovery() throws Exception {
        identity(); JsonObject game = json(call("POST", "/api/games", start(false), cookie));
        String id = game.getString("id");
        for (int i = 0; i < 5; i++) {
            game = ready(game); JsonObject round = game.getJsonObject("round");
            assertFalse(round.containsKey("acceptedAnswers")); assertFalse(round.containsKey("computerAnswer"));
            JsonObject answer = Json.createObjectBuilder().add("roundId", round.getString("id")).add("answer", "Wrong on purpose").build();
            game = json(call("POST", "/api/games/" + id + "/answer", answer, cookie));
            assertEquals(game, json(call("POST", "/api/games/" + id + "/answer", Json.createObjectBuilder(answer).add("answer", "Changed").build(), cookie)));
            JsonObject receipt = i == 4 ? game.getJsonArray("rounds").getJsonObject(i) : game.getJsonObject("round");
            assertEquals("unavailable", receipt.getString("computerStatus")); assertEquals(0, receipt.getInt("computerPoints"));
            if (i < 4) {
                JsonObject next = Json.createObjectBuilder().add("roundId", round.getString("id")).build();
                game = json(call("POST", "/api/games/" + id + "/advance", next, cookie));
                assertEquals(game.getJsonObject("round").getString("id"), json(call("POST", "/api/games/" + id + "/advance", next, cookie)).getJsonObject("round").getString("id"));
            }
        }
        assertEquals("COMPLETED", game.getString("state")); assertEquals(5, game.getInt("completedRounds"));
        stop(); boot(); assertEquals(game, json(call("GET", "/api/games/" + id, null, cookie)));
        JsonObject replay = json(call("POST", "/api/games", start(true), cookie)); assertNotEquals(id, replay.getString("id"));
        assertEquals(game, json(call("GET", "/api/games/" + id, null, cookie)));
    }
}
