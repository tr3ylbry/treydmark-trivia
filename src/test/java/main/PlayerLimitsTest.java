package main;

import jakarta.json.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import java.io.IOException;
import java.net.InetAddress;
import java.nio.file.*;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.util.stream.Stream;
import static org.junit.jupiter.api.Assertions.*;

class PlayerLimitsTest {
    @TempDir Path temp;
    GameService game;
    final CountDownLatch release = new CountDownLatch(1);
    @BeforeEach void canonicalTemp() throws Exception { temp = temp.toRealPath(); }
    @AfterEach void close() { release.countDown(); if (game != null) game.close(); }
    PlayerLimits policy(String key, int value) throws IOException {
        return PlayerLimits.parse(Json.createObjectBuilder(PlayerLimits.defaults().json).add(key, value).build());
    }
    GameService service(PlayerLimits limits) throws Exception {
        Path questions = temp.resolve("questions.txt");
        Files.writeString(questions, "CATEGORY\nPublic clue\nPrivate Answer\n");
        return new GameService(questions, (category, clue) -> GameServiceTest.response(null)).limited(limits);
    }
    @TestFactory Stream<DynamicTest> settingsRejectMissingUnknownMalformedAndUnboundedValues() throws Exception {
        JsonObject defaults = PlayerLimits.defaults().json;
        return Stream.of(
                Json.createObjectBuilder(defaults).add("unexpected", 1).build(),
                Json.createObjectBuilder(defaults).remove("httpQueue").build(),
                Json.createObjectBuilder(defaults).add("httpWorkers", 0).build(),
                Json.createObjectBuilder(defaults).add("httpWorkers", 10000).build(),
                Json.createObjectBuilder(defaults).add("searchRunMs", -1).build(),
                Json.createObjectBuilder(defaults).add("activeSessions", 33).build(),
                Json.createObjectBuilder(defaults).add("peerEntries", 0).build(),
                Json.createObjectBuilder(defaults).add("requestSeconds", 0).build(),
                Json.createObjectBuilder(defaults).add("httpQueueMs", 5000).build(),
                Json.createObjectBuilder(defaults).add("peerStarts", "3").build(),
                Json.createObjectBuilder(defaults).add("searchQueue", JsonValue.NULL).build(),
                Json.createObjectBuilder(defaults).add("schemaVersion", 2).build()
        ).map(row -> DynamicTest.dynamicTest(row.toString(), () -> assertThrows(IOException.class, () -> PlayerLimits.parse(row))));
    }

    @Test void repeatedNewVisitorsCannotFillStoreAndSharedAddressAllowsSeveralPeople() throws Exception {
        PlayerLimits limits = PlayerLimits.defaults(); game = service(limits);
        AtomicLong time = new AtomicLong(); VisitorAdmission admission = new VisitorAdmission(limits, game, time::get);
        InetAddress peer = InetAddress.getByName("127.0.0.1");
        List<String> owners = new ArrayList<>();
        for (int i = 0; i < 3; i++) owners.add(admission.create(peer));
        for (int i = 0; i < 100; i++) {
            var denied = assertThrows(GameService.GameError.class, () -> admission.create(peer));
            assertEquals(429, denied.status); assertTrue(denied.retryAfter > 0);
            assertTrue(game.current(owners.get(0)).isNull("round"));
        }
        time.set(TimeUnit.SECONDS.toNanos(61));
        for (int i = 0; i < 3; i++) owners.add(admission.create(peer));
        time.set(TimeUnit.SECONDS.toNanos(122));
        assertEquals(429, assertThrows(GameService.GameError.class, () -> admission.create(peer)).status);
        assertNotNull(admission.create(InetAddress.getByName("127.0.0.2")));
        assertEquals(6, new HashSet<>(owners).size());
        for (String owner : owners) assertEquals(owner, game.openSession(owner));
    }

    @Test void rateBookkeepingHasHardBoundAndExpiredEntriesAreReclaimed() throws Exception {
        PlayerLimits limits = policy("peerEntries", 2); game = service(limits);
        AtomicLong time = new AtomicLong(); VisitorAdmission admission = new VisitorAdmission(limits, game, time::get);
        admission.create(InetAddress.getByName("127.0.0.1")); admission.create(InetAddress.getByName("127.0.0.2"));
        for (int i = 3; i < 100; i++) {
            InetAddress address = InetAddress.getByName("127.0.0." + i);
            assertEquals(429, assertThrows(GameService.GameError.class, () -> admission.create(address)).status);
        }
        assertEquals(2, admission.trackedPeers());
        time.set(TimeUnit.SECONDS.toNanos(61)); admission.create(InetAddress.getByName("127.0.0.3"));
        assertEquals(1, admission.trackedPeers());
    }

    @Test void globalCapacityNeverEvictsPlayersAndDoesNotChangeAbsoluteExpiry() throws Exception {
        PlayerLimits limits = policy("activeSessions", 6); game = service(limits);
        AtomicLong time = new AtomicLong(); VisitorAdmission admission = new VisitorAdmission(limits, game, time::get);
        List<String> owners = new ArrayList<>();
        for (int i = 1; i <= 6; i++) owners.add(admission.create(InetAddress.getByName("127.0.0." + i)));
        assertEquals(429, assertThrows(GameService.GameError.class, () -> admission.create(InetAddress.getByName("127.0.0.7"))).status);
        for (String owner : owners) {
            assertNotNull(game.authorizedIdentity(owner));
            assertTrue(game.remainingSeconds(owner) <= 7200);
        }
    }

    @Test void globalCreationRateAndDefaultSoftCapacityRemainBoundedAcrossDifferentAddresses() throws Exception {
        PlayerLimits limits = PlayerLimits.defaults(); game = service(limits);
        AtomicLong time = new AtomicLong(); VisitorAdmission admission = new VisitorAdmission(limits, game, time::get);
        List<String> owners = new ArrayList<>();
        for (int i = 1; i <= 12; i++) owners.add(admission.create(InetAddress.getByName("127.0.0." + i)));
        assertEquals(429, assertThrows(GameService.GameError.class, () -> admission.create(InetAddress.getByName("127.0.0.20"))).status);
        assertEquals(12, admission.trackedPeers());
        time.set(TimeUnit.SECONDS.toNanos(61));
        for (int i = 21; i <= 32; i++) owners.add(admission.create(InetAddress.getByName("127.0.0." + i)));
        time.set(TimeUnit.SECONDS.toNanos(122));
        assertEquals(429, assertThrows(GameService.GameError.class, () -> admission.create(InetAddress.getByName("127.0.0.40"))).status);
        for (String owner : owners) assertNotNull(game.authorizedIdentity(owner));
        assertEquals(24, owners.size());
    }

    @Test void c2BundleIsImmutableAndKeepsC1AndFrozenSourceBytesUnchanged() throws Exception {
        Path candidate = SolarFixtures.CATALOG, credits = SolarFixtures.CREDITS;
        Path c1 = temp.resolve("c1"), c2 = temp.resolve("c2");
        PlayerRelease.prepare(candidate, credits, c1, temp.resolve("indexes"), "solar-system-exploration", "standard", 18813);
        JsonObject original = ContentReview.hashes(IntakeFiles.tree(c1));
        PlayerLimits limits = PlayerLimits.defaults();
        PlayerRelease.prepare(candidate, credits, c2, temp.resolve("indexes"), "solar-system-exploration", "standard", 18814, limits);
        JsonObject snapshot = ContentReview.hashes(IntakeFiles.tree(c2));
        PlayerRelease.prepare(candidate, credits, c2, temp.resolve("indexes"), "solar-system-exploration", "standard", 18814, limits);
        assertEquals(snapshot, ContentReview.hashes(IntakeFiles.tree(c2)));
        assertEquals(limits.json, GameConfig.load(c2.resolve("game.json")).limits.json);
        assertEquals(original, ContentReview.hashes(IntakeFiles.tree(c1)));
        assertArrayEquals(Files.readAllBytes(c1.resolve("private/pack.json")), Files.readAllBytes(c2.resolve("private/pack.json")));
        assertArrayEquals(Files.readAllBytes(c1.resolve("collection.json")), Files.readAllBytes(c2.resolve("collection.json")));
        assertThrows(IOException.class, () -> PlayerRelease.prepare(candidate, credits, c2, temp.resolve("indexes"),
                "solar-system-exploration", "standard", 18814, policy("peerStarts", 2)));
        assertEquals(snapshot, ContentReview.hashes(IntakeFiles.tree(c2)));
    }

    @Test void admissionBindingSurvivesRestartAndRejectedAdmissionLeavesSaveUnchanged() throws Exception {
        PlayerLimits limits = policy("peerSessions", 1); game = service(limits);
        Path root = temp.resolve("saves"); String target = "a".repeat(64);
        game.durable(new GameStore(root, target));
        String peer = "b".repeat(64), owner = game.admitSession(peer, limits);
        JsonObject before = game.current(owner);
        Path file = root.resolve(target).resolve("state.json");
        byte[] bytes = Files.readAllBytes(file);
        assertEquals(429, assertThrows(GameService.GameError.class, () -> game.admitSession(peer, limits)).status);
        assertArrayEquals(bytes, Files.readAllBytes(file));
        game.close(); game = service(limits).durable(new GameStore(root, target));
        assertEquals(before, game.current(owner));
        assertEquals(429, assertThrows(GameService.GameError.class, () -> game.admitSession(peer, limits)).status);
        assertFalse(game.current(owner).toString().contains(peer));
    }

    @Test void expiredAdmissionBindingsAreReclaimedWithoutRenewingAnOwner() throws Exception {
        PlayerLimits limits = policy("peerSessions", 1);
        AtomicLong now = new AtomicLong(1000);
        Clock clock = new Clock() {
            public ZoneId getZone() { return ZoneOffset.UTC; }
            public Clock withZone(ZoneId zone) { return this; }
            public Instant instant() { return Instant.ofEpochMilli(now.get()); }
        };
        Path questions = temp.resolve("questions.txt"); Files.writeString(questions, "CATEGORY\nPublic clue\nPrivate Answer\n");
        game = new GameService(questions, (category, clue) -> GameServiceTest.response(null), clock, 1000).limited(limits);
        game.durable(new GameStore(temp.resolve("saves"), "c".repeat(64)));
        String peer = "d".repeat(64), owner = game.admitSession(peer, limits);
        now.addAndGet(GameService.SESSION_MS + 1);
        assertEquals(410, assertThrows(GameService.GameError.class, () -> game.authorizedIdentity(owner)).status);
        assertNotEquals(owner, game.admitSession(peer, limits));
        assertEquals(410, assertThrows(GameService.GameError.class, () -> game.current(owner)).status);
    }

    @Test void stuckSearchDoesNotSpawnReplacementsQueuedTasksExpireAndLateResultCannotChangeReceipt() throws Exception {
        PlayerLimits limits = PlayerLimits.parse(Json.createObjectBuilder(PlayerLimits.defaults().json)
                .add("searchQueue", 1).add("searchWaitMs", 70).add("searchRunMs", 120).build());
        Path questions = temp.resolve("questions.txt"); Files.writeString(questions, "CATEGORY\nPublic clue\nPrivate Answer\n");
        AtomicInteger calls = new AtomicInteger(); CountDownLatch entered = new CountDownLatch(1), returned = new CountDownLatch(1);
        game = new GameService(questions, (category, clue) -> {
            calls.incrementAndGet(); entered.countDown();
            while (release.getCount() != 0) try { release.await(); } catch (InterruptedException ignored) { /* Deliberately non-cooperative test engine. */ }
            returned.countDown(); return GameServiceTest.response("Private Answer");
        }).limited(limits);
        game.durable(new GameStore(temp.resolve("late-saves"), "e".repeat(64)));
        String first = game.openSession(null), second = game.openSession(null), third = game.openSession(null);
        String a = game.start(first).getString("id"); assertTrue(entered.await(1, TimeUnit.SECONDS));
        String b = game.start(second).getString("id"), c = game.start(third).getString("id");
        GameServiceTest.ready(game, first, a); GameServiceTest.ready(game, second, b); GameServiceTest.ready(game, third, c);
        JsonObject receipt = game.submit(first, a, "Private Answer");
        assertEquals("timeout", receipt.getString("computerStatus"));
        assertEquals("timeout", game.submit(second, b, "Private Answer").getString("computerStatus"));
        assertEquals("unavailable", game.submit(third, c, "Private Answer").getString("computerStatus"));
        for (int i = 0; i < 5; i++) {
            String id = game.start(first).getString("id"); GameServiceTest.ready(game, first, id); game.submit(first, id, "Private Answer");
        }
        assertEquals(1, calls.get()); assertEquals(1, game.searchThreads());
        assertEquals(0, game.queuedSearches()); assertEquals(0, game.scheduledSearches());
        Path saved = temp.resolve("late-saves").resolve("e".repeat(64)).resolve("state.json");
        byte[] committed = Files.readAllBytes(saved);
        release.countDown(); assertTrue(returned.await(1, TimeUnit.SECONDS));
        Thread.sleep(30);
        assertEquals(receipt, game.submit(first, a, "Changed")); assertEquals(0, receipt.getInt("computerPoints"));
        assertTrue(receipt.isNull("evidence"));
        assertArrayEquals(committed, Files.readAllBytes(saved));
    }

    @Test void aQueuedSearchStartsOnlyWithinItsBudgetAndNormalResultsRetainTheirEvidence() throws Exception {
        PlayerLimits limits = PlayerLimits.parse(Json.createObjectBuilder(PlayerLimits.defaults().json)
                .add("searchWaitMs", 2000).add("searchRunMs", 2000).build());
        Path questions = temp.resolve("questions.txt"); Files.writeString(questions, "CATEGORY\nPublic clue\nPrivate Answer\n");
        AtomicInteger calls = new AtomicInteger(); CountDownLatch entered = new CountDownLatch(1);
        game = new GameService(questions, (category, clue) -> {
            if (calls.incrementAndGet() == 1) { entered.countDown(); release.await(); }
            return GameServiceTest.response("Private Answer");
        }).limited(limits);
        String first = game.openSession(null), second = game.openSession(null);
        String a = game.start(first).getString("id"); assertTrue(entered.await(1, TimeUnit.SECONDS));
        String b = game.start(second).getString("id"); assertEquals(1, game.queuedSearches()); release.countDown();
        GameServiceTest.ready(game, first, a); GameServiceTest.ready(game, second, b);
        assertEquals("answered", game.submit(second, b, "Private Answer").getString("computerStatus"));
        assertEquals(2, calls.get()); assertEquals(1, game.searchThreads());
    }

    @Test void staleQueuedTimeoutCannotSealAWorkerThatHasStartedWithANewDeadline() throws Exception {
        game = service(PlayerLimits.defaults());
        GameService.Round round = new GameService.Round(new GameService.Question(new String[]{"Category", "Public clue", "Private answer"}), 1, "standard");
        long queuedDeadline = System.nanoTime() - 1000;
        round.searchDeadline = queuedDeadline + TimeUnit.SECONDS.toNanos(5);
        game.expireSearch(round, queuedDeadline);
        assertEquals(GameService.State.THINKING, round.state);
        assertNull(round.candidate);
        game.expireSearch(round, round.searchDeadline);
        assertEquals(GameService.State.THINKING, round.state);
        round.searchDeadline = System.nanoTime() - 1000;
        game.expireSearch(round, round.searchDeadline);
        assertEquals(GameService.State.READY, round.state);
        assertEquals("timeout", round.computerStatus);
    }
}
