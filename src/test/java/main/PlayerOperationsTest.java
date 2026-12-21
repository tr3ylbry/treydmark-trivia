package main;

import jakarta.json.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import java.io.IOException;
import java.net.*;
import java.net.http.*;
import java.nio.file.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import static org.junit.jupiter.api.Assertions.*;

class PlayerOperationsTest {
    @TempDir Path temp;
    Path bundle, root;
    GameConfig config;
    GameServer server;
    PlayerRuntime runtime;
    final Map<String, String> previousProperties = new HashMap<>();
    final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
    static JsonObject settings() {
        return Json.createObjectBuilder().add("schemaVersion", 1).add("publicOrigin", "https://game.example.test")
                .add("deploymentId", "solar-public-test").add("trustedProxyAddresses", Json.createArrayBuilder().add("127.0.0.1")).build();
    }
    @BeforeEach void setup() throws Exception {
        temp = temp.toRealPath(); bundle = temp.resolve("bundle"); root = temp.resolve("data");
        prepare(bundle, PlayerOperations.parse(settings())); config = load(bundle, root);
    }
    void prepare(Path output, PlayerOperations operations) throws Exception {
        PlayerRelease.prepare(SolarFixtures.CATALOG, SolarFixtures.CREDITS,
                output, root.resolve("indexes"), "solar-system-exploration", "standard", 18814, PlayerLimits.defaults(), operations);
    }
    GameConfig load(Path source, Path data) throws IOException { return GameConfig.load(source.resolve("game.json"), Map.of("CLUELAB_DATA_ROOT", data.toString())); }
    @AfterEach void cleanup() {
        if (server != null) server.close(); if (runtime != null) runtime.close();
        previousProperties.forEach((key, value) -> { if (value == null) System.clearProperty(key); else System.setProperty(key, value); });
    }
    void start(boolean monitor) throws Exception {
        config.limits.transportProperties().forEach((key, value) -> { previousProperties.putIfAbsent(key, System.getProperty(key)); System.setProperty(key, value); });
        if (monitor) { PlayerAdmin.index(config); runtime = new PlayerRuntime(config); }
        GameService game = new GameService(config.catalog, (scope, category, clue) -> { throw new IOException("Offline test engine"); })
                .limited(config.limits).durable(new GameStore(root.resolve("games"), config.gameTarget()));
        server = GameServer.configured(0, game, config, temp.resolve("requests-must-not-exist")); server.start();
        if (monitor) runtime.start(server);
    }
    HttpResponse<String> call(String method, String path, JsonObject body, String cookie, Map<String, String> overrides) throws Exception {
        Map<String, String> headers = new HashMap<>(Map.of("X-Forwarded-Proto", "https", "X-Forwarded-Host", config.operations.authority, "X-Forwarded-For", "192.0.2.10"));
        headers.putAll(overrides);
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create(server.url() + path)).timeout(Duration.ofSeconds(5));
        headers.forEach((key, value) -> { if (!value.isEmpty()) request.header(key, value); });
        if (cookie != null) request.header("Cookie", cookie);
        if (body != null) {
            request.header("X-ClueLab-Request", "1").header("Content-Type", "application/json");
            if (!overrides.containsKey("Origin")) request.header("Origin", config.operations.origin);
        }
        return client.send(request.method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body.toString())).build(), HttpResponse.BodyHandlers.ofString());
    }
    static JsonObject json(HttpResponse<String> response) throws IOException { return IntakeFiles.parse(response.body(), "HTTP test"); }
    String identity() throws Exception {
        var response = call("GET", "/api/session", null, null, Map.of()); assertEquals(200, response.statusCode());
        return response.headers().firstValue("Set-Cookie").orElseThrow().split(";", 2)[0];
    }
    JsonObject choice() { return Json.createObjectBuilder().add("requestId", UUID.randomUUID().toString()).add("topicId", "solar-system-exploration").add("difficulty", "standard").add("packVersion", "1.0.2").add("replay", false).build(); }
    @Test void c4AssetReleaseUsesANewImmutableVersionWithoutChangingContent() throws Exception {
        JsonObject before = ContentReview.hashes(IntakeFiles.tree(bundle)); Path c4 = temp.resolve("c4");
        PlayerRelease.prepare(SolarFixtures.CATALOG, SolarFixtures.CREDITS,
                c4, root.resolve("indexes"), "solar-system-exploration", "standard", 18815, PlayerLimits.defaults(), config.operations, "1.3.0");
        assertEquals("1.3.0", IntakeFiles.read(c4.resolve("release-inventory.json")).getString("version"));
        assertTrue(PlayerRelease.verify(load(c4, root)).getBoolean("verified"));
        assertArrayEquals(Files.readAllBytes(bundle.resolve("private/pack.json")), Files.readAllBytes(c4.resolve("private/pack.json")));
        assertArrayEquals(Files.readAllBytes(bundle.resolve("collection.json")), Files.readAllBytes(c4.resolve("collection.json")));
        assertEquals(before, ContentReview.hashes(IntakeFiles.tree(bundle)));
        assertThrows(IOException.class, () -> prepare(c4, config.operations));
    }
    @Test void mismatchedConfigAndInventoryVersionsAreNotAcceptedAsAnOlderRelease() throws Exception {
        Path c4 = temp.resolve("c4");
        PlayerRelease.prepare(SolarFixtures.CATALOG, SolarFixtures.CREDITS,
                c4, root.resolve("indexes"), "solar-system-exploration", "standard", 18815, PlayerLimits.defaults(), config.operations, "1.3.0");
        Path file = c4.resolve("release-inventory.json");
        Files.write(file, IntakeFiles.json(Json.createObjectBuilder(IntakeFiles.read(file)).add("version", "1.2.0").build()));
        assertThrows(IOException.class, () -> load(c4, root));
    }
    @ParameterizedTest @ValueSource(strings = {"http://game.example.test", "https://game.example.test/", "https://game.example.test/path", "https://u:p@game.example.test", "https://game.example.test?x=y", "https://game.example.test#x", "https://game.example.test:443", "https://game.example.test:0", "https://game.example.test:65536", "https://GAME.example.test"})
    void invalidOriginIsRejected(String origin) {
        assertThrows(IOException.class, () -> PlayerOperations.parse(Json.createObjectBuilder(settings()).add("publicOrigin", origin).build()));
    }
    @ParameterizedTest @ValueSource(strings = {"localhost", "192.168.1.1", "0.0.0.0", "127.0.0.1,127.0.0.2", "127.000.0.1"})
    void invalidProxyIsRejected(String proxy) {
        assertThrows(IOException.class, () -> PlayerOperations.parse(Json.createObjectBuilder(settings()).add("trustedProxyAddresses", Json.createArrayBuilder().add(proxy)).build()));
    }
    @Test void storageRequiresExplicitSafeRootAndNoLegacySetting() throws Exception {
        assertThrows(IOException.class, () -> GameConfig.load(bundle.resolve("game.json"), Map.of()));
        assertThrows(IOException.class, () -> GameConfig.load(bundle.resolve("game.json"), Map.of("CLUELAB_DATA_ROOT", root.toString(), "CLUELAB_GAME_STORE_ROOT", root.toString())));
        for (String path : List.of("relative", "/", temp + "/../escape", Path.of("").toRealPath().resolve("src/private").toString()))
            assertThrows(IOException.class, () -> GameConfig.load(bundle.resolve("game.json"), Map.of("CLUELAB_DATA_ROOT", path)));
        Files.createSymbolicLink(temp.resolve("link"), temp); assertThrows(IOException.class, () -> load(bundle, temp.resolve("link/data")));
        assertFalse(Files.exists(root));
    }
    @Test void targetIsStableAcrossPathsButSeparatedByDeploymentAndOrigin() throws Exception {
        Path other = temp.resolve("other"); prepare(other, config.operations);
        assertEquals(config.gameTarget(), load(other, temp.resolve("new-data")).gameTarget());
        Path c2 = temp.resolve("c2");
        PlayerRelease.prepare(SolarFixtures.CATALOG, SolarFixtures.CREDITS,
                c2, root.resolve("indexes"), "solar-system-exploration", "standard", 18814, PlayerLimits.defaults());
        assertNotEquals(config.gameTarget(), GameConfig.load(c2.resolve("game.json")).gameTarget());
        for (var setting : List.of(Json.createObjectBuilder(settings()).add("deploymentId", "different").build(), Json.createObjectBuilder(settings()).add("publicOrigin", "https://other.example.test").build()))
            assertNotEquals(config.gameTarget(), PlayerOperations.parse(setting).target());
        assertEquals("@data/indexes", IntakeFiles.read(bundle.resolve("game.json")).getString("indexBase"));
    }
    @Test void directAndAmbiguousProxyRequestsDoNotAllocateOrChangeSaves() throws Exception {
        start(false); String owner = identity(); Path state = root.resolve("games/" + config.gameTarget() + "/state.json"); byte[] before = Files.readAllBytes(state);
        for (Map<String, String> headers : List.of(Map.of("X-Forwarded-Proto", "http"), Map.of("X-Forwarded-Host", "evil.example"), Map.of("X-Forwarded-For", "192.0.2.1,192.0.2.2"),
                Map.of("X-Forwarded-For", "localhost"), Map.of("X-Forwarded-For", ""), Map.of("Forwarded", "for=192.0.2.1"))) {
            var response = call("GET", "/api/session", null, null, headers); assertEquals(403, response.statusCode()); assertTrue(response.headers().allValues("Set-Cookie").isEmpty());
        }
        assertEquals(403, client.send(HttpRequest.newBuilder(URI.create(server.url() + "/api/session")).GET().build(), HttpResponse.BodyHandlers.ofString()).statusCode());
        HttpRequest duplicate = HttpRequest.newBuilder(URI.create(server.url() + "/api/session")).header("X-Forwarded-Proto", "https").header("X-Forwarded-Host", config.operations.authority)
                .header("X-Forwarded-For", "192.0.2.1").header("X-Forwarded-For", "192.0.2.2").GET().build();
        assertEquals(403, client.send(duplicate, HttpResponse.BodyHandlers.ofString()).statusCode());
        assertArrayEquals(before, Files.readAllBytes(state)); assertEquals(200, call("GET", "/api/session", null, owner, Map.of()).statusCode());
    }
    @Test void secureCookieOriginAndNavigationPolicyPreserveOwnership() throws Exception {
        start(false); var response = call("GET", "/api/session", null, "cluelab=old-local-cookie", Map.of()); assertEquals(200, response.statusCode());
        String header = response.headers().firstValue("Set-Cookie").orElseThrow(), owner = header.split(";", 2)[0];
        assertTrue(header.startsWith("__Host-cluelab_game_"));
        for (String field : List.of("Path=/", "HttpOnly", "SameSite=Strict", "Secure", "Max-Age=")) assertTrue(header.contains(field));
        assertFalse(header.contains("Domain=")); assertEquals(200, call("GET", "/api/session", null, owner, Map.of()).statusCode());
        assertEquals(403, call("POST", "/api/games", choice(), owner, Map.of("Origin", "https://evil.example")).statusCode());
        assertEquals(403, call("POST", "/api/games", choice(), owner, Map.of("Origin", "")).statusCode());
        assertEquals(403, call("GET", "/api/session", null, owner, Map.of("Sec-Fetch-Site", "cross-site")).statusCode());
        assertEquals(200, call("GET", "/", null, null, Map.of("Sec-Fetch-Site", "cross-site", "Sec-Fetch-Mode", "navigate")).statusCode());
        assertEquals(410, call("GET", "/api/session", null, owner.split("=", 2)[0] + "=\"", Map.of()).statusCode());
        assertEquals(404, call("GET", "/api/topic-requests", null, null, Map.of()).statusCode());
        assertFalse(Files.exists(temp.resolve("requests-must-not-exist")));
    }
    @Test void admissionUsesValidatedClientAndCanonicalIpv6NotProxyPeer() throws Exception {
        start(false);
        for (int i = 0; i < 3; i++) assertEquals(200, call("GET", "/api/session", null, null, Map.of("X-Forwarded-For", "2001:db8::1")).statusCode());
        var response = call("GET", "/api/session", null, null, Map.of("X-Forwarded-For", "2001:0db8:0:0:0:0:0:1"));
        assertEquals(429, response.statusCode()); assertTrue(response.headers().firstValue("Retry-After").isPresent());
        assertEquals(200, call("GET", "/api/session", null, null, Map.of("X-Forwarded-For", "192.0.2.11")).statusCode());
        String save = Files.readString(root.resolve("games/" + config.gameTarget() + "/state.json"));
        assertFalse(save.contains("2001:db8")); assertFalse(save.contains("192.0.2.11"));
    }
    @Test void untrustedSocketPeerRejectsForwarding() throws Exception {
        Path other = temp.resolve("other"); prepare(other, PlayerOperations.parse(Json.createObjectBuilder(settings()).add("trustedProxyAddresses", Json.createArrayBuilder().add("127.0.0.2")).build()));
        config = load(other, root); start(false); assertEquals(403, call("GET", "/", null, null, Map.of()).statusCode());
        assertTrue(GameStore.decode(Files.readAllBytes(root.resolve("games/" + config.gameTarget() + "/state.json")), config.gameTarget()).getJsonObject("sessions").isEmpty());
    }
    @Test void unsafePermissionsAndSymlinksFailWithoutChangingThem() throws Exception {
        Files.createDirectory(root); Files.setPosixFilePermissions(root, java.nio.file.attribute.PosixFilePermissions.fromString("rwxr-xr-x"));
        assertThrows(IOException.class, () -> new PlayerRuntime(config)); assertEquals("rwxr-xr-x", java.nio.file.attribute.PosixFilePermissions.toString(Files.getPosixFilePermissions(root)));
        Files.setPosixFilePermissions(root, PlayerStorage.DIR); PlayerStorage.writeNew(temp.resolve("private-file"), new byte[0]);
        Files.createSymbolicLink(root.resolve("health.json"), temp.resolve("private-file"));
        assertThrows(IOException.class, () -> new PlayerRuntime(config));
    }
    @Test void healthIsPrivateFreshBoundedAndStaleIsNotOk() throws Exception {
        start(true); String owner = identity(); call("GET", "/api/no-such-route", null, owner, Map.of());
        Path health = root.resolve("health.json"); long end = System.nanoTime() + TimeUnit.SECONDS.toNanos(7);
        while (!Files.exists(health) && System.nanoTime() < end) Thread.sleep(10);
        JsonObject record = PlayerAdmin.status(config, System.currentTimeMillis()); assertEquals("ok", record.getString("status"));
        assertEquals("stale", PlayerAdmin.status(config, record.getJsonNumber("updatedAt").longValueExact() + 15001).getString("status"));
        String text = record.toString(); assertFalse(text.contains(owner.split("=", 2)[1])); assertFalse(text.contains("192.0.2.10")); assertFalse(text.contains("acceptedAnswers"));
        assertEquals(PlayerStorage.FILE, Files.getPosixFilePermissions(health)); assertTrue(Files.size(health) < 4096);
        assertThrows(IOException.class, () -> new PlayerRuntime(config));
        assertThrows(IOException.class, () -> PlayerAdmin.backup(config, temp.resolve("live-backup")));
        assertFalse(Files.exists(temp.resolve("live-backup")));
    }
    @Test void coldRestorePreservesBytesTargetOwnerAndScoredReceipt() throws Exception {
        start(true); String owner = identity(), token = owner.split("=", 2)[1];
        JsonObject match = json(call("POST", "/api/games", choice(), owner, Map.of())); String id = match.getString("id");
        for (int i = 0; i < 100 && match.getJsonObject("round").getString("state").equals("THINKING"); i++) { Thread.sleep(10); match = json(call("GET", "/api/games/" + id, null, owner, Map.of())); }
        JsonObject answer = Json.createObjectBuilder().add("roundId", match.getJsonObject("round").getString("id")).add("answer", "wrong answer").build();
        JsonObject receipt = json(call("POST", "/api/games/" + id + "/answer", answer, owner, Map.of()));
        server.close(); runtime.close(); server = null; runtime = null;
        assertEquals("stopped", PlayerAdmin.status(config, System.currentTimeMillis()).getString("status"));
        Path save = root.resolve("games/" + config.gameTarget() + "/state.json"); byte[] before = Files.readAllBytes(save);
        Path backup = temp.resolve("backup"), restored = temp.resolve("restored"); PlayerAdmin.backup(config, backup);
        assertArrayEquals(before, Files.readAllBytes(save)); PlayerAdmin.restore(backup, restored);
        assertArrayEquals(before, Files.readAllBytes(restored.resolve("games/" + config.gameTarget() + "/state.json")));
        GameConfig recovered = load(restored.resolve("release"), restored); assertEquals(config.gameTarget(), recovered.gameTarget());
        try (GameService game = new GameService(recovered.catalog, (scope, category, clue) -> { throw new IOException("offline"); }).limited(recovered.limits)
                .durable(new GameStore(restored.resolve("games"), recovered.gameTarget()))) {
            assertEquals(receipt, game.getGame(token, id)); assertEquals(receipt, game.answerGame(token, id, answer.getString("roundId"), "different answer"));
            assertThrows(GameService.GameError.class, () -> game.getGame(UUID.randomUUID().toString(), id));
        }
        assertThrows(IOException.class, () -> PlayerAdmin.restore(backup, restored));
        assertThrows(IOException.class, () -> PlayerAdmin.backup(config, backup));
        PlayerAdmin.checkPrivateTree(backup); PlayerAdmin.checkPrivateTree(restored);
    }
    @Test void corruptBackupAndRuntimeMismatchLeaveNoRestoredDirectory() throws Exception {
        PlayerAdmin.index(config); Path backup = temp.resolve("backup"); PlayerAdmin.backup(config, backup);
        Path file = backup.resolve("release/credits.json"); byte[] original = Files.readAllBytes(file); Files.write(file, new byte[]{1});
        Path destination = temp.resolve("restored"); assertThrows(IOException.class, () -> PlayerAdmin.restore(backup, destination)); assertFalse(Files.exists(destination)); Files.write(file, original);
        Path manifest = backup.resolve("backup.json"); JsonObject row = IntakeFiles.read(manifest);
        Files.write(manifest, IntakeFiles.json(Json.createObjectBuilder(row).add("nlpVersion", "0.0.0").build()));
        assertThrows(IOException.class, () -> PlayerAdmin.restore(backup, destination)); assertFalse(Files.exists(destination));
    }
    @Test void corruptCommittedStateCannotBeBackedUp() throws Exception {
        start(true); identity(); server.close(); runtime.close(); server = null; runtime = null;
        Path state = root.resolve("games/" + config.gameTarget() + "/state.json"); byte[] before = "{\"invalid\":true}".getBytes(java.nio.charset.StandardCharsets.UTF_8); Files.write(state, before);
        assertThrows(IOException.class, () -> PlayerAdmin.backup(config, temp.resolve("bad-backup")));
        assertArrayEquals(before, Files.readAllBytes(state)); assertFalse(Files.exists(temp.resolve("bad-backup")));
    }
    @Test void recoveryStillExpiresAtOriginalAbsoluteDeadlineAfterRestore() throws Exception {
        PlayerAdmin.index(config);
        java.time.Instant created = java.time.Instant.parse("2026-11-10T00:00:00Z"); String token;
        try (GameService game = new GameService(config.catalog, (scope, category, clue) -> { throw new IOException("offline"); }, java.time.Clock.fixed(created, java.time.ZoneOffset.UTC), 5000)
                .limited(config.limits).durable(new GameStore(root.resolve("games"), config.gameTarget()))) { token = game.openSession(null); }
        Path backup = temp.resolve("backup"), restored = temp.resolve("restored"); PlayerAdmin.backup(config, backup); PlayerAdmin.restore(backup, restored);
        GameConfig recovered = load(restored.resolve("release"), restored);
        try (GameService game = new GameService(recovered.catalog, (scope, category, clue) -> { throw new IOException("offline"); }, java.time.Clock.fixed(created.plusSeconds(7200), java.time.ZoneOffset.UTC), 5000)
                .limited(recovered.limits).durable(new GameStore(restored.resolve("games"), recovered.gameTarget()))) {
            assertEquals(410, assertThrows(GameService.GameError.class, () -> game.current(token)).status);
        }
    }
    @Test void missingIndexesDegradeHealthWithoutCreatingReplacementDirectories() throws Exception {
        start(true); CollectionIndex indexes = new CollectionIndex(config); Path base = indexes.base(config.catalog.collections.values().iterator().next().scope);
        Path removed = base.resolveSibling("removed-index"); Files.move(base, removed);
        long end = System.nanoTime() + TimeUnit.SECONDS.toNanos(8); JsonObject health = null;
        while (System.nanoTime() < end) {
            if (Files.exists(root.resolve("health.json"))) { health = PlayerAdmin.status(config, System.currentTimeMillis()); if (health.getString("status").equals("degraded")) break; }
            Thread.sleep(20);
        }
        assertNotNull(health); assertEquals("degraded", health.getString("status")); assertFalse(Files.exists(base));
    }
    @Test void stuckEngineAndFailedStorageAreVisibleWithoutTakingGameMonitor() throws Exception {
        CountDownLatch entered = new CountDownLatch(1), release = new CountDownLatch(1);
        PlayerLimits policy = PlayerLimits.parse(Json.createObjectBuilder(config.limits.json).add("searchRunMs", 50).build());
        try (GameService game = new GameService(config.catalog, (scope, category, clue) -> {
            entered.countDown(); while (release.getCount() > 0) try { release.await(); } catch (InterruptedException ignored) { /* Simulate noncooperative native work. */ }
            throw new IOException("offline");
        }).limited(policy)) {
            String token = game.openSession(null); game.startGame(token, UUID.randomUUID().toString(), "solar-system-exploration", "standard", "1.0.2", false);
            assertTrue(entered.await(1, TimeUnit.SECONDS)); Thread.sleep(1150);
            JsonObject status = game.operationalStatus(); assertTrue(status.getBoolean("degraded")); assertEquals(1, status.getInt("activeSearches"));
        } finally { release.countDown(); }
        java.util.concurrent.atomic.AtomicBoolean failSave = new java.util.concurrent.atomic.AtomicBoolean();
        try (GameService game = new GameService(config.catalog, (scope, category, clue) -> { throw new IOException("offline"); })
                .durable(new GameStore(temp.resolve("failed-save"), config.gameTarget(), phase -> { if (failSave.get() && phase.equals("before-write")) throw new IOException("disk failure"); }))) {
            failSave.set(true); assertEquals(503, assertThrows(GameService.GameError.class, () -> game.openSession(null)).status);
            assertTrue(game.operationalStatus().getBoolean("degraded")); assertTrue(game.operationalStatus().getBoolean("storageFailed"));
        }
    }
    @Test void unsafeBackupPathsAndOversizedTreesAreRejected() throws Exception {
        PlayerAdmin.index(config);
        for (Path output : List.of(root.resolve("backup"), bundle.resolve("backup"), Path.of("src/private-backup")))
            assertThrows(IOException.class, () -> PlayerAdmin.backup(config, output));
        Path file = root.resolve("too-large.bin");
        try (var data = new java.io.RandomAccessFile(file.toFile(), "rw")) { data.setLength(GameStore.MAX_BYTES + 1L); }
        Files.setPosixFilePermissions(file, PlayerStorage.FILE);
        assertThrows(IOException.class, () -> PlayerAdmin.backup(config, temp.resolve("oversize-backup")));
        assertFalse(Files.exists(temp.resolve("oversize-backup")));
    }
    @Test void c3PackCliRejectsInPlaceRebuildBeforeChangingIndexes() throws Exception {
        PlayerAdmin.index(config); JsonObject before = ContentReview.hashes(IntakeFiles.tree(config.indexBase));
        ProcessBuilder process = new ProcessBuilder(Path.of(System.getProperty("java.home"), "bin/java").toString(), "-cp", System.getProperty("java.class.path"),
                "main.PackTool", "index", bundle.resolve("game.json").toString(), "--rebuild").redirectErrorStream(true);
        process.environment().put("CLUELAB_DATA_ROOT", root.toString()); process.environment().remove("CLUELAB_GAME_STORE_ROOT"); process.environment().put("CLUELAB_ASSISTANCE_ENABLED", "false");
        Process child = process.start(); assertTrue(child.waitFor(8, TimeUnit.SECONDS)); assertNotEquals(0, child.exitValue());
        assertTrue(new String(child.getInputStream().readAllBytes(), java.nio.charset.StandardCharsets.UTF_8).contains("never rebuilds"));
        assertEquals(before, ContentReview.hashes(IntakeFiles.tree(config.indexBase)));
    }
    @Test void changedBundleCannotProduceAnApparentlySuccessfulBackup() throws Exception {
        PlayerAdmin.index(config); Path credits = bundle.resolve("credits.json"); Files.writeString(credits, "{}");
        assertThrows(IOException.class, () -> PlayerAdmin.backup(config, temp.resolve("changed-backup")));
        assertFalse(Files.exists(temp.resolve("changed-backup")));
        try (var children = Files.list(temp)) { assertTrue(children.noneMatch(path -> path.getFileName().toString().startsWith(".cluelab-private-"))); }
    }
    int externalLockProbe() throws Exception {
        Process probe = new ProcessBuilder(Path.of(System.getProperty("java.home"), "bin/java").toString(), "-cp", System.getProperty("java.class.path"),
                "main.PlayerLockProbe", root.toString()).redirectErrorStream(true).start();
        assertTrue(probe.waitFor(8, TimeUnit.SECONDS)); return probe.exitValue();
    }
    @Test void nativeLockSurvivesTreeInspectionStatusAndRejectedSameProcessLock() throws Exception {
        start(true); assertEquals(2, externalLockProbe()); PlayerAdmin.checkPrivateTree(root); assertEquals(2, externalLockProbe());
        long end = System.nanoTime() + TimeUnit.SECONDS.toNanos(7); while (!Files.exists(root.resolve("health.json")) && System.nanoTime() < end) Thread.sleep(10);
        assertEquals("ok", PlayerAdmin.status(config, System.currentTimeMillis()).getString("status")); assertEquals(2, externalLockProbe());
        assertThrows(IOException.class, () -> new PlayerRuntime(config)); assertEquals(2, externalLockProbe());
        server.close(); runtime.close(); server = null; runtime = null; assertEquals(0, externalLockProbe());
        assertEquals("stopped", PlayerAdmin.status(config, System.currentTimeMillis()).getString("status"));
    }
}
