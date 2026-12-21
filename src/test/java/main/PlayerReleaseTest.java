package main;

import jakarta.json.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import java.io.IOException;
import java.net.*;
import java.net.http.*;
import java.nio.file.*;
import java.util.*;
import java.util.stream.Stream;
import static org.junit.jupiter.api.Assertions.*;

class PlayerReleaseTest {
    private static final Path CANDIDATE = SolarFixtures.CATALOG;
    private static final Path CREDITS = SolarFixtures.CREDITS;
    private static final String TOPIC = "solar-system-exploration";
    @TempDir Path temp;
    private Path bundle;
    private GameServer server;
    private final HttpClient client = HttpClient.newBuilder().cookieHandler(new CookieManager(null, CookiePolicy.ACCEPT_ALL)).build();

    @BeforeEach void setup() throws Exception {
        temp = temp.toRealPath(); bundle = temp.resolve("release");
        PlayerRelease.prepare(CANDIDATE, CREDITS, bundle, temp.resolve("indexes"), TOPIC, "standard", 18812);
    }
    @AfterEach void cleanup() { if (server != null) server.close(); }
    private GameConfig config() throws IOException { return GameConfig.load(bundle.resolve("game.json")); }
    private static JsonObject json(HttpResponse<String> response) throws IOException { return IntakeFiles.parse(response.body(), "test response"); }
    private void write(String name, JsonObject data) throws IOException { Files.write(bundle.resolve(name), IntakeFiles.json(data)); }
    private JsonObject read(String name) throws IOException { return IntakeFiles.read(bundle.resolve(name)); }
    private void start(boolean realEngine) throws Exception {
        GameConfig config = config();
        CollectionIndex index = new CollectionIndex(config);
        if (realEngine) index.build(false);
        GameService.ScopedComputer computer = realEngine ? index::ask : (scope, category, clue) -> { throw new IOException("Test-only engine unavailable"); };
        GameService game = new GameService(config.catalog, computer).durable(new GameStore(temp.resolve("games"), config.gameTarget()));
        server = GameServer.configured(0, game, config, temp.resolve("request-ledger")); server.start();
    }
    private HttpResponse<String> call(String method, String path, JsonObject body) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create(server.url() + path));
        if (method.equals("POST")) request.header("Origin", server.url()).header("X-ClueLab-Request", "1").header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body.toString()));
        else request.GET();
        return client.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }
    private JsonObject choice(String topic, String difficulty, boolean replay) {
        return Json.createObjectBuilder().add("requestId", UUID.randomUUID().toString()).add("topicId", topic)
                .add("difficulty", difficulty).add("packVersion", "1.0.2").add("replay", replay).build();
    }
    private JsonObject ready(String id) throws Exception {
        for (int i = 0; i < 500; i++) {
            JsonObject result = json(call("GET", "/api/games/" + id, null));
            if (!result.getJsonObject("round").getString("state").equals("THINKING")) return result;
            Thread.sleep(10);
        }
        throw new AssertionError("Release game did not finish searching");
    }

    @Test void bundleIsDeterministicAndPreservesSourceAndPackBytes() throws Exception {
        Map<String, byte[]> before = IntakeFiles.tree(bundle);
        PlayerRelease.prepare(CANDIDATE, CREDITS, bundle, temp.resolve("indexes"), TOPIC, "standard", 18812);
        Path second = temp.resolve("another-release");
        PlayerRelease.prepare(CANDIDATE, CREDITS, second, temp.resolve("indexes"), TOPIC, "standard", 18812);
        assertEquals(ContentReview.hashes(before), ContentReview.hashes(IntakeFiles.tree(bundle)));
        assertEquals(ContentReview.hashes(before), ContentReview.hashes(IntakeFiles.tree(second)));
        assertArrayEquals(Files.readAllBytes(CANDIDATE.getParent().resolve("collection.json")), Files.readAllBytes(bundle.resolve("collection.json")));
        assertArrayEquals(Files.readAllBytes(CANDIDATE.getParent().resolve("private/pack.json")), Files.readAllBytes(bundle.resolve("private/pack.json")));
        assertFalse(Files.exists(bundle.resolve("private/review-decision.json")));
        assertEquals(5, PlayerRelease.verify(config()).getInt("publicAssets"));
    }

    @Test void immutableOutputRejectsDifferentSettingsWithoutChangingExistingFiles() throws Exception {
        JsonObject before = ContentReview.hashes(IntakeFiles.tree(bundle));
        assertThrows(IOException.class, () -> PlayerRelease.prepare(CANDIDATE, CREDITS, bundle, temp.resolve("indexes"), TOPIC, "standard", 18813));
        assertEquals(before, ContentReview.hashes(IntakeFiles.tree(bundle)));
    }

    @Test void preparationCannotNestIntoOrEnclosePreservedInputArtifacts() throws Exception {
        Path source = temp.resolve("source");
        for (var entry : PackActivation.closure(CANDIDATE).entrySet()) {
            Path file = source.resolve(entry.getKey()); Files.createDirectories(file.getParent()); Files.write(file, entry.getValue());
        }
        JsonObject sourceBefore = ContentReview.hashes(IntakeFiles.tree(source));
        JsonObject bundleBefore = ContentReview.hashes(IntakeFiles.tree(bundle));
        assertThrows(IOException.class, () -> PlayerRelease.prepare(source.resolve("catalog.json"), CREDITS, source.resolve("nested"), temp.resolve("indexes"), TOPIC, "standard", 18812));
        assertThrows(IOException.class, () -> PlayerRelease.prepare(source.resolve("catalog.json"), CREDITS, temp, temp.resolveSibling("indexes"), TOPIC, "standard", 18812));
        assertThrows(IOException.class, () -> PlayerRelease.prepare(CANDIDATE, CREDITS, bundle.resolve("nested"), temp.resolve("indexes"), TOPIC, "standard", 18812));
        assertEquals(sourceBefore, ContentReview.hashes(IntakeFiles.tree(source)));
        assertEquals(bundleBefore, ContentReview.hashes(IntakeFiles.tree(bundle)));
    }

    @Test void preparationRejectsBroaderCatalogWrongChoiceAndWrongCredits() throws Exception {
        assertThrows(IOException.class, () -> PlayerRelease.prepare(Path.of("data/packs/catalog.json"), CREDITS, temp.resolve("bad-wide"), temp.resolve("indexes"), "music", "easy", 18812));
        assertThrows(IOException.class, () -> PlayerRelease.prepare(CANDIDATE, CREDITS, temp.resolve("bad-topic"), temp.resolve("indexes"), "music", "standard", 18812));
        assertThrows(IOException.class, () -> PlayerRelease.prepare(CANDIDATE, CREDITS, temp.resolve("bad-level"), temp.resolve("indexes"), TOPIC, "hard", 18812));
        Path credits = temp.resolve("bad-credits.json");
        Files.write(credits, IntakeFiles.json(Json.createObjectBuilder(IntakeFiles.read(CREDITS)).add("sources", Json.createArrayBuilder()).build()));
        assertThrows(IOException.class, () -> PlayerRelease.prepare(CANDIDATE, credits, temp.resolve("bad-credits"), temp.resolve("indexes"), TOPIC, "standard", 18812));
        assertThrows(IOException.class, () -> PlayerRelease.prepare(CANDIDATE, CREDITS, temp.resolve("bad-index"), temp.resolve("bad-index/indexes"), TOPIC, "standard", 18812));
        assertFalse(Files.exists(temp.resolve("bad-wide")));
    }

    @TestFactory Stream<DynamicTest> invalidProfilesFailRatherThanEnableLocalFeatures() {
        return Stream.of(Json.createValue("typo"), JsonValue.NULL, JsonValue.TRUE, Json.createValue(12)).map(value -> DynamicTest.dynamicTest(value.toString(), () -> {
            JsonObject original = read("game.json");
            try {
                write("game.json", Json.createObjectBuilder(original).add("playerProfile", value).build());
                assertThrows(IOException.class, this::config);
            } finally { write("game.json", original); }
        }));
    }

    @TestFactory Stream<DynamicTest> releaseDriftAndPrivateAdditionsFailClosed() {
        return Stream.of("missing-inventory", "extra-file", "changed-pack", "changed-config", "changed-catalog", "changed-assets", "changed-selection").map(kind -> DynamicTest.dynamicTest(kind, () -> {
            Map<String, byte[]> original = IntakeFiles.tree(bundle);
            try {
                switch (kind) {
                    case "missing-inventory": Files.delete(bundle.resolve(PlayerRelease.INVENTORY)); break;
                    case "extra-file": Files.writeString(bundle.resolve("operator-secret.json"), "{}"); break;
                    case "changed-pack": Files.writeString(bundle.resolve("private/pack.json"), Files.readString(bundle.resolve("private/pack.json")) + " "); break;
                    case "changed-config": write("game.json", Json.createObjectBuilder(read("game.json")).add("port", 18813).build()); break;
                    case "changed-catalog": {
                        JsonObject catalog = read("catalog.json");
                        write("catalog.json", Json.createObjectBuilder(catalog).add("difficulties", Json.createArrayBuilder(catalog.getJsonArray("difficulties"))
                                .add(Json.createObjectBuilder().add("id", "easy").add("label", "Easy"))).build()); break;
                    }
                    case "changed-assets": write(PlayerRelease.INVENTORY, Json.createObjectBuilder(read(PlayerRelease.INVENTORY)).add("publicAssets", Json.createObjectBuilder()).build()); break;
                    case "changed-selection": write(PlayerRelease.INVENTORY, Json.createObjectBuilder(read(PlayerRelease.INVENTORY)).add("selection", Json.createObjectBuilder()).build()); break;
                }
                assertThrows(IOException.class, this::config);
            } finally {
                Files.deleteIfExists(bundle.resolve("operator-secret.json"));
                for (var file : original.entrySet()) Files.write(bundle.resolve(file.getKey()), file.getValue());
            }
        }));
    }

    @Test void defaultLocalProfileAndItsExistingRecoveryIdentityRemainUnchanged() throws Exception {
        GameConfig local = GameConfig.load(Path.of("data/game.json"));
        assertFalse(local.releasePlayer);
        assertEquals(PlayerReadiness.targetKey(local.configPath), local.gameTarget());
        GameConfig release = config(); String releaseTarget = release.gameTarget();
        JsonObject original = read("game.json");
        write("game.json", Json.createObjectBuilder(original).add("playerProfile", "local").build());
        GameConfig samePathLocal = config();
        assertFalse(samePathLocal.releasePlayer);
        assertNotEquals(samePathLocal.gameTarget(), releaseTarget);
        assertEquals(PlayerReadiness.targetKey(samePathLocal.configPath), samePathLocal.gameTarget());
    }

    @Test void changingProfileAtTheSamePathCannotImportOrAlterLocalSavedGames() throws Exception {
        JsonObject releaseJson = read("game.json");
        write("game.json", Json.createObjectBuilder(releaseJson).add("playerProfile", "local").build());
        GameConfig local = config(); String owner, gameId;
        Path storeRoot = temp.resolve("separate-games");
        try (GameService game = new GameService(local.catalog, (scope, category, clue) -> { throw new IOException("Test engine"); })
                .durable(new GameStore(storeRoot, local.gameTarget()))) {
            owner = game.openSession(null);
            gameId = game.startGame(owner, UUID.randomUUID().toString(), TOPIC, "standard", "1.0.2", false).getString("id");
        }
        Path localSave = storeRoot.resolve(local.gameTarget()).resolve("state.json");
        byte[] before = Files.readAllBytes(localSave);
        write("game.json", releaseJson); GameConfig release = config();
        try (GameService game = new GameService(release.catalog, (scope, category, clue) -> { throw new IOException("Test engine"); })
                .durable(new GameStore(storeRoot, release.gameTarget()))) {
            assertEquals(410, assertThrows(GameService.GameError.class, () -> game.openSession(owner)).status);
            assertNotEquals(owner, game.openSession(null));
            assertArrayEquals(before, Files.readAllBytes(localSave));
        }
        write("game.json", Json.createObjectBuilder(releaseJson).add("playerProfile", "local").build());
        try (GameService game = new GameService(local.catalog, (scope, category, clue) -> { throw new IOException("Test engine"); })
                .durable(new GameStore(storeRoot, local.gameTarget()))) {
            assertEquals(gameId, game.getGame(owner, gameId).getString("id"));
        }
    }

    @Test void releaseDoesNotOpenARequestLedgerAndBlockedRoutesNeedNoIdentity() throws Exception {
        Path blocked = temp.resolve("request-ledger"); Files.writeString(blocked, "must remain untouched");
        start(false);
        for (String path : List.of("/api/topic-requests", "/api/topic-requests/identity", "/api/topic-requests/" + UUID.randomUUID() + "/play",
                "/api/jobs", "/api/activation", "/api/assistance", "/api/rounds", "/api/rounds/" + UUID.randomUUID() + "/answer")) {
            HttpRequest request = HttpRequest.newBuilder(URI.create(server.url() + path)).header("Cookie", "cluelab=\"")
                    .POST(HttpRequest.BodyPublishers.ofString("invalid body; no mutation headers")).build();
            HttpResponse<String> result = client.send(request, HttpResponse.BodyHandlers.ofString());
            assertEquals(404, result.statusCode(), path); assertTrue(result.headers().allValues("set-cookie").isEmpty());
        }
        assertEquals("must remain untouched", Files.readString(blocked));
        assertFalse(json(call("GET", "/api/session", null)).getBoolean("topicRequestsEnabled"));
    }

    @Test void localCompositionStillRegistersRequestsAndServesTheLocalWorkflow() throws Exception {
        GameConfig local = GameConfig.load(Path.of("data/game.json"));
        GameService game = new GameService(local.catalog, (scope, category, clue) -> { throw new IOException("Test engine"); });
        server = GameServer.configured(0, game, local, temp.resolve("request-ledger")); server.start();
        assertTrue(json(call("GET", "/api/session", null)).getBoolean("topicRequestsEnabled"));
        assertEquals(200, call("GET", "/api/topic-requests", null).statusCode());
        assertTrue(Files.isDirectory(temp.resolve("request-ledger")));
    }

    @Test void releaseCannotBeAttachedToTheLocalRequestComposition() throws Exception {
        GameConfig config = config();
        try (GameService game = new GameService(config.catalog, (scope, category, clue) -> { throw new IOException("Test engine"); })) {
            assertThrows(IOException.class, () -> new GameServer(0, game, config, new TopicRequests(temp.resolve("requests"))));
        }
    }

    @Test void releaseHttpCatalogRejectsExcludedSelectionsAndPrivateAssets() throws Exception {
        start(false);
        JsonObject session = json(call("GET", "/api/session", null));
        JsonArray topics = session.getJsonObject("catalog").getJsonArray("topics");
        assertEquals(1, topics.size()); assertEquals(TOPIC, topics.getJsonObject(0).getString("id"));
        JsonArray levels = topics.getJsonObject(0).getJsonArray("difficulties");
        assertEquals(1, levels.size()); assertEquals("standard", levels.getJsonObject(0).getString("id")); assertEquals(5, levels.getJsonObject(0).getInt("eligible"));
        for (String topic : List.of("music", "general-knowledge", "kanye-albums-collaborators")) assertEquals(400, call("POST", "/api/games", choice(topic, "standard", false)).statusCode());
        for (String level : List.of("easy", "hard")) assertEquals(400, call("POST", "/api/games", choice(TOPIC, level, false)).statusCode());
        for (String path : List.of("/catalog.json", "/private/pack.json", "/release-inventory.json", "/credits.json", "/data/releases/solar-standard/game.json",
                "/admin", "/builder.js", "/drafts/solar-system-v2/review.json")) assertEquals(404, call("GET", path, null).statusCode(), path);
        JsonObject assets = read(PlayerRelease.INVENTORY).getJsonObject("publicAssets");
        for (String asset : GameServer.PLAYER_ASSETS.keySet()) {
            HttpResponse<byte[]> response = client.send(HttpRequest.newBuilder(URI.create(server.url() + asset)).GET().build(), HttpResponse.BodyHandlers.ofByteArray());
            assertEquals(200, response.statusCode(), asset);
            assertEquals(assets.getJsonObject(asset).getString("sha256"), PackCatalog.sha256(response.body()));
            String body = IntakeFiles.utf8(response.body());
            for (PackCatalog.Clue clue : config().catalog.topics.get(TOPIC).clues) assertFalse(body.contains(clue.text));
        }
        assertFalse(Files.exists(temp.resolve("request-ledger")));
    }

    @Test void releaseRealEngineGameRestartsScoresOnceCompletesAndReplays() throws Exception {
        start(true); call("GET", "/api/session", null);
        JsonObject intention = choice(TOPIC, "standard", false);
        JsonObject game = json(call("POST", "/api/games", intention)); String id = game.getString("id");
        assertEquals(id, json(call("POST", "/api/games", intention)).getString("id"));
        PackCatalog.Pack pack = config().catalog.topics.get(TOPIC);
        for (int i = 0; i < 5; i++) {
            game = ready(id); JsonObject round = game.getJsonObject("round");
            assertFalse(round.containsKey("computerAnswer")); assertFalse(round.containsKey("acceptedAnswers")); assertFalse(round.containsKey("curatedEvidence"));
            PackCatalog.Clue clue = pack.clues.stream().filter(c -> c.text.equals(round.getString("clue"))).findFirst().orElseThrow();
            String answer = i == 0 ? "Definitely incorrect" : clue.aliases.get(clue.aliases.size() - 1);
            JsonObject submission = Json.createObjectBuilder().add("roundId", round.getString("id")).add("answer", answer).build();
            HttpResponse<String> scored = call("POST", "/api/games/" + id + "/answer", submission); assertEquals(200, scored.statusCode()); game = json(scored);
            assertEquals(game, json(call("POST", "/api/games/" + id + "/answer", submission)));
            if (i == 0) {
                assertNotNull(game.getJsonObject("round").getJsonObject("curatedEvidence"));
                server.close(); server = null; start(true);
                assertEquals(game, json(call("GET", "/api/games/" + id, null)));
            }
            if (i < 4) call("POST", "/api/games/" + id + "/advance", Json.createObjectBuilder().add("roundId", round.getString("id")).build());
        }
        assertEquals("COMPLETED", game.getString("state")); assertEquals(400, game.getInt("playerScore")); assertEquals(500, game.getInt("computerScore"));
        assertEquals(5, game.getJsonArray("rounds").size());
        JsonObject replay = json(call("POST", "/api/games", choice(TOPIC, "standard", true)));
        assertNotEquals(id, replay.getString("id")); assertEquals(game, json(call("GET", "/api/games/" + id, null)));
        assertFalse(Files.exists(temp.resolve("request-ledger")));
    }

    @Test void unavailableEngineStillAllowsAllFiveCluesToFinish() throws Exception {
        start(false); call("GET", "/api/session", null);
        JsonObject game = json(call("POST", "/api/games", choice(TOPIC, "standard", false))); String id = game.getString("id");
        for (int i = 0; i < 5; i++) {
            game = ready(id); String round = game.getJsonObject("round").getString("id");
            game = json(call("POST", "/api/games/" + id + "/answer", Json.createObjectBuilder().add("roundId", round).add("answer", "Wrong").build()));
            if (i < 4) call("POST", "/api/games/" + id + "/advance", Json.createObjectBuilder().add("roundId", round).build());
        }
        assertEquals("COMPLETED", game.getString("state")); assertEquals(0, game.getInt("computerScore"));
        assertEquals(5, game.getJsonArray("rounds").size());
    }
}
