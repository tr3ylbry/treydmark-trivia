package main;

import jakarta.json.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import java.net.*;
import java.net.http.*;
import java.nio.file.*;
import java.util.*;
import java.util.stream.Stream;
import static org.junit.jupiter.api.Assertions.*;

class SolarAliasTest {
    static final Path OLD = SolarFixtures.OLD;
    static final Path NEW = SolarFixtures.NEW;
    static final String TOPIC = "solar-system-exploration", VOYAGER = "solar-voyager-interstellar-01";
    @TempDir Path temp;
    GameService service; GameServer server;
    @BeforeEach void setup() throws Exception { temp = temp.toRealPath(); }
    final HttpClient client = HttpClient.newBuilder().cookieHandler(new CookieManager(null, CookiePolicy.ACCEPT_ALL)).build();
    @AfterEach void close() { if (server != null) server.close(); if (service != null) service.close(); }
    static PackCatalog.Clue clue(PackCatalog catalog, String text) {
        return catalog.topics.get(TOPIC).clues.stream().filter(c -> c.text.equals(text)).findFirst().orElseThrow();
    }
    static Stream<Arguments> answers() {
        return Stream.concat(Stream.of("Voyager I", "voyager i", "  VOYAGER   I  ", "Voyager 1", "Voyager1", "  voyager   1  ").map(s -> Arguments.of(s, 100)),
                Stream.of("Voyager", "Voyager program", "Voyager 2", "Voyager II", "Voyager I or II", "Voyager 1 or Voyager 2",
                        "VoyagerI", "Voyager l", "Voyager \u2160", "Voyager 11", "Voyager I?", "What is Voyager I?", "Pioneer 10", "Cassini").map(s -> Arguments.of(s, 0)));
    }
    JsonObject call(String path, JsonObject body) throws Exception {
        HttpRequest.Builder r = HttpRequest.newBuilder(URI.create(server.url() + path)).timeout(java.time.Duration.ofSeconds(10));
        if (body == null) r.GET(); else r.header("Origin", server.url()).header("X-ClueLab-Request", "1").header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body.toString()));
        var response = client.send(r.build(), HttpResponse.BodyHandlers.ofString());
        assertEquals(200, response.statusCode(), response.body()); return IntakeFiles.parse(response.body(), "alias HTTP regression");
    }
    JsonObject ready(String id) throws Exception {
        for (int i = 0; i < 500; i++) {
            JsonObject g = call("/api/games/" + id, null);
            if (!g.getJsonObject("round").getString("state").equals("THINKING")) return g;
            Thread.sleep(10);
        }
        throw new AssertionError("Search did not finish");
    }
    @Test void onlyTheVersionAndOneExplicitAliasChangeInTheNewPack() throws Exception {
        JsonObject before = IntakeFiles.read(OLD.resolve("private/pack.json")), after = IntakeFiles.read(NEW.resolve("private/pack.json"));
        JsonArrayBuilder clues = Json.createArrayBuilder();
        for (JsonValue value : before.getJsonArray("clues")) {
            JsonObject row = (JsonObject) value;
            clues.add(row.getString("id").equals(VOYAGER) ? Json.createObjectBuilder(row).add("aliases", Json.createArrayBuilder(row.getJsonArray("aliases")).add("Voyager I")).build() : row);
        }
        assertEquals(Json.createObjectBuilder(before).add("version", "1.0.3").add("clues", clues).build(), after);
        assertArrayEquals(Files.readAllBytes(OLD.resolve("collection.json")), Files.readAllBytes(NEW.resolve("collection.json")));
        assertArrayEquals(Files.readAllBytes(OLD.resolve("credits.json")), Files.readAllBytes(NEW.resolve("credits.json")));
        for (var entry : IntakeFiles.tree(OLD.resolve("snapshots")).entrySet()) assertArrayEquals(entry.getValue(), Files.readAllBytes(NEW.resolve("snapshots").resolve(entry.getKey())));
        PackCatalog old = PackCatalog.load(OLD.resolve("catalog.json")), next = PackCatalog.load(NEW.resolve("catalog.json"));
        assertEquals(old.collections.values().iterator().next().scope.digest, next.collections.values().iterator().next().scope.digest);
        for (PackCatalog.Clue c : next.topics.get(TOPIC).clues) if (!c.id.equals(VOYAGER)) assertFalse(Evaluation.accepts(c.answers(), "Voyager I"));
    }
    @ParameterizedTest @MethodSource("answers")
    void realHttpScoringIsNarrowIndependentAndIdempotent(String guess, int expected) throws Exception {
        Path bundle = temp.resolve("release");
        PlayerRelease.prepare(NEW.resolve("catalog.json"), NEW.resolve("credits.json"), bundle, temp.resolve("indexes"), TOPIC, "standard", 18817);
        GameConfig config = GameConfig.load(bundle.resolve("game.json"));
        PackCatalog old = PackCatalog.load(OLD.resolve("catalog.json")); List<String> queries = Collections.synchronizedList(new ArrayList<>());
        service = new GameService(config.catalog, (scope, category, text) -> {
            assertEquals(old.collections.values().iterator().next().scope.digest, scope.digest);
            assertTrue(old.topics.get(TOPIC).clues.stream().anyMatch(c -> c.category.equals(category) && (c.text + " Hint: " + c.hint).equals(text)));
            queries.add(text); return GameServiceTest.response("Voyager 1");
        });
        server = GameServer.configured(0, service, config, temp.resolve("requests-must-not-exist")); server.start();
        call("/api/session", null);
        JsonObject g = call("/api/games", Json.createObjectBuilder().add("requestId", UUID.randomUUID().toString()).add("topicId", TOPIC)
                .add("difficulty", "standard").add("packVersion", "1.0.3").add("replay", false).build());
        String id = g.getString("id");
        for (int i = 1; i <= 5; i++) {
            g = ready(id);
            for (String forbidden : List.of("acceptedAnswers", "computerAnswer", "curatedEvidence", "aliases", "answerSourceId", "support")) assertFalse(g.toString().contains("\"" + forbidden + "\""), forbidden);
            JsonObject round = g.getJsonObject("round"); PackCatalog.Clue c = clue(old, round.getString("clue"));
            String answer = c.id.equals(VOYAGER) ? guess : c.id.equals("solar-apollo-first-landing-01") ? "Apollo" : c.aliases.get(0);
            String path = "/api/games/" + id + "/answer";
            g = call(path, Json.createObjectBuilder().add("roundId", round.getString("id")).add("answer", answer).build());
            JsonObject receipt = i == 5 ? g.getJsonArray("rounds").getJsonObject(4) : g.getJsonObject("round");
            assertEquals(c.id.equals(VOYAGER) ? expected : c.id.equals("solar-apollo-first-landing-01") ? 0 : 100, receipt.getInt("playerPoints"));
            assertEquals(g, call(path, Json.createObjectBuilder().add("roundId", round.getString("id")).add("answer", "Changed duplicate").build()));
            if (i < 5) g = call("/api/games/" + id + "/advance", Json.createObjectBuilder().add("roundId", round.getString("id")).build());
        }
        assertEquals(300 + expected, g.getInt("playerScore")); assertEquals(5, queries.size()); assertFalse(Files.exists(temp.resolve("requests-must-not-exist")));
    }
    @Test void anOldRejectedReceiptIsNotRescoredWhenANewCatalogIsLoaded() throws Exception {
        PackCatalog old = PackCatalog.load(OLD.resolve("catalog.json")), next = PackCatalog.load(NEW.resolve("catalog.json"));
        String target = GameStore.identity("alias-restart-regression"); Path store = temp.resolve("games");
        service = new GameService(old, (s,c,q) -> GameServiceTest.response("Voyager 1")).durable(new GameStore(store, target));
        String owner = service.openSession(null);
        JsonObject g = service.startGame(owner, UUID.randomUUID().toString(), TOPIC, "standard", "1.0.2", false);
        for (int i = 1; i <= 5; i++) {
            String round = g.getJsonObject("round").getString("id"); GameServiceTest.ready(service, owner, round);
            PackCatalog.Clue c = clue(old, g.getJsonObject("round").getString("clue"));
            g = service.answerGame(owner, g.getString("id"), round, c.id.equals(VOYAGER) ? "Voyager I" : c.aliases.get(0));
            if (i < 5) g = service.advanceGame(owner, g.getString("id"), round);
        }
        JsonObject original = g; service.close(); byte[] before = Files.readAllBytes(store.resolve(target).resolve("state.json"));
        service = new GameService(next, (s,c,q) -> GameServiceTest.response("Voyager 1")).durable(new GameStore(store, target));
        assertEquals(original, service.getGame(owner, original.getString("id")));
        JsonObject rejected = original.getJsonArray("rounds").stream().map(v -> (JsonObject) v).filter(r -> r.getString("clueId").equals(VOYAGER)).findFirst().orElseThrow();
        assertEquals("1.0.2", rejected.getString("packVersion")); assertEquals(0, rejected.getInt("playerPoints"));
        assertEquals(original, service.answerGame(owner, original.getString("id"), rejected.getString("id"), "Voyager 1"));
        assertArrayEquals(before, Files.readAllBytes(store.resolve(target).resolve("state.json")));
        JsonObject fresh = service.startGame(owner, UUID.randomUUID().toString(), TOPIC, "standard", "1.0.3", false);
        assertEquals("1.0.3", fresh.getString("packVersion"));
    }
    @Test void realRetrievalInputsRankingsEvidenceAndIndexBytesAreUnchanged() throws Exception {
        PackCatalog old = PackCatalog.load(OLD.resolve("catalog.json")), next = PackCatalog.load(NEW.resolve("catalog.json"));
        Path indexes = temp.resolve("indexes");
        CollectionIndex before = new CollectionIndex(old.collections, indexes, 1, 4), after = new CollectionIndex(next.collections, indexes, 1, 4);
        before.build(false);
        JsonObject bytes = ContentReview.hashes(IntakeFiles.tree(indexes));
        for (PackCatalog.Clue c : old.topics.get(TOPIC).clues) {
            PackCatalog.Clue revised = next.topics.get(TOPIC).clues.stream().filter(row -> row.id.equals(c.id)).findFirst().orElseThrow();
            JsonObject first = before.ask(old.collections.values().iterator().next().scope, c.category, c.text + " Hint: " + c.hint).toJson();
            JsonObject second = after.ask(next.collections.values().iterator().next().scope, revised.category, revised.text + " Hint: " + revised.hint).toJson();
            assertEquals(Json.createObjectBuilder(first).remove("responseTimeMs").build(), Json.createObjectBuilder(second).remove("responseTimeMs").build());
        }
        assertEquals(bytes, ContentReview.hashes(IntakeFiles.tree(indexes)));
    }
}
