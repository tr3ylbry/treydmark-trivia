package main;

import jakarta.json.*;
import java.io.*;
import java.nio.file.*;
import java.util.*;
import static main.PackCatalog.*;

/** Immutable player-only content closure and inventory, not deployment or rights approval. */
public final class PlayerRelease {
    static final String INVENTORY = "release-inventory.json";
    static final String DEFAULT_CATALOG_ID = "cluelab-release-catalog", DEFAULT_CATALOG_VERSION = "1.0.0";
    private PlayerRelease() {}

    public static void main(String[] args) throws Exception {
        String catalogId = DEFAULT_CATALOG_ID, catalogVersion = DEFAULT_CATALOG_VERSION;
        if (args.length >= 4 && args[args.length - 3].equals("--catalog")) {
            require(Set.of("prepare", "prepare-c2", "prepare-c3", "prepare-c4").contains(args[0]), "--catalog is only supported by release preparation commands");
            catalogId = args[args.length - 2]; catalogVersion = args[args.length - 1];
            args = Arrays.copyOf(args, args.length - 3);
        }
        if (args.length == 8 && Set.of("prepare-c3", "prepare-c4").contains(args[0])) {
            Path root = Path.of("").toRealPath(), output = Path.of(args[3]).toAbsolutePath().normalize();
            require(output.startsWith(root.resolve("data/releases")) && !output.equals(root.resolve("data/releases")), "Prepare C3 in a separate data/releases bundle");
            PlayerOperations operations = PlayerOperations.parse(IntakeFiles.read(Path.of(args[4])));
            Path data = operations.dataRoot(System.getenv());
            prepare(Path.of(args[1]), Path.of(args[2]), output, data.resolve("indexes"), args[5], args[6], Integer.parseInt(args[7]), PlayerLimits.defaults(), operations,
                    args[0].equals("prepare-c4") ? "1.3.0" : "1.2.0", catalogId, catalogVersion);
            System.out.println(verify(GameConfig.load(output.resolve("game.json"))));
            return;
        }
        if ((args.length == 8 && args[0].equals("prepare"))
                || ((args.length == 8 || args.length == 9) && args[0].equals("prepare-c2"))) {
            Path root = Path.of("").toAbsolutePath().normalize();
            for (int i = 1; i <= 4; i++) {
                Path path = Path.of(args[i]).toAbsolutePath().normalize();
                require(path.startsWith(root.resolve("drafts")) || path.startsWith(root.resolve("data"))
                        || path.startsWith(root.resolve("indexes")) || path.startsWith(root.resolve("target")),
                        "Release paths must stay in this checkout's data/draft/index/target workspace");
            }
            Path output = Path.of(args[3]).toAbsolutePath().normalize();
            require((output.startsWith(root.resolve("data/releases")) && !output.equals(root.resolve("data/releases")))
                    || (output.startsWith(root.resolve("drafts/local")) && !output.equals(root.resolve("drafts/local")))
                    || (output.startsWith(root.resolve("target")) && !output.equals(root.resolve("target"))), "Use a separate release output, never the normal catalog");
            require(Path.of(args[4]).toAbsolutePath().normalize().startsWith(root.resolve("indexes")), "Use the ignored indexes workspace for generated release indexes");
            PlayerLimits limits = args[0].equals("prepare-c2")
                    ? args.length == 9 ? PlayerLimits.parse(IntakeFiles.read(Path.of(args[8]))) : PlayerLimits.defaults() : null;
            prepare(Path.of(args[1]), Path.of(args[2]), output, Path.of(args[4]), args[5], args[6], Integer.parseInt(args[7]), limits, null,
                    limits == null ? "1.0.0" : "1.1.0", catalogId, catalogVersion);
            System.out.println(verify(GameConfig.load(output.resolve("game.json"))));
        } else if (args.length == 2 && args[0].equals("verify")) {
            System.out.println(verify(GameConfig.load(Path.of(args[1]))));
        } else if (args.length == 2 && args[0].equals("jvm-options")) {
            GameConfig config = GameConfig.load(Path.of(args[1]));
            require(config.limits != null, "jvm-options needs a C2 release bundle");
            System.out.println(config.limits.jvmOptions());
        } else throw new IOException("PlayerRelease: prepare|prepare-c2 <candidate-catalog> <credits.json> <separate-output> <index-base> <topic-id> <difficulty> <port> [C2-limits.json] | prepare-c3|prepare-c4 <candidate-catalog> <credits.json> <separate-output> <operations.json> <topic-id> <difficulty> <port> | verify|jvm-options <game.json>. Preparation optionally ends with --catalog <id> <version>; choose a fresh identity/version for changed catalog content.");
    }

    static void prepare(Path input, Path creditsFile, Path output, Path indexes, String topic, String difficulty, int port) throws IOException {
        prepare(input, creditsFile, output, indexes, topic, difficulty, port, null);
    }
    static void prepare(Path input, Path creditsFile, Path output, Path indexes, String topic, String difficulty, int port, PlayerLimits limits) throws IOException {
        prepare(input, creditsFile, output, indexes, topic, difficulty, port, limits, null);
    }
    static void prepare(Path input, Path creditsFile, Path output, Path indexes, String topic, String difficulty, int port, PlayerLimits limits, PlayerOperations operations) throws IOException {
        prepare(input, creditsFile, output, indexes, topic, difficulty, port, limits, operations,
                operations != null ? "1.2.0" : limits == null ? "1.0.0" : "1.1.0");
    }
    static void prepare(Path input, Path creditsFile, Path output, Path indexes, String topic, String difficulty, int port, PlayerLimits limits, PlayerOperations operations, String version) throws IOException {
        prepare(input, creditsFile, output, indexes, topic, difficulty, port, limits, operations, version, DEFAULT_CATALOG_ID, DEFAULT_CATALOG_VERSION);
    }
    static void prepare(Path input, Path creditsFile, Path output, Path indexes, String topic, String difficulty, int port, PlayerLimits limits, PlayerOperations operations, String version, String catalogId, String catalogVersion) throws IOException {
        JsonObject identity = Json.createObjectBuilder().add("id", catalogId).add("version", catalogVersion).build();
        IntakeFiles.slug(identity, "id"); IntakeFiles.version(identity);
        require(operations == null || limits != null, "C3 requires C2 limits");
        require((operations != null ? Set.of("1.2.0", "1.3.0") : Set.of(limits == null ? "1.0.0" : "1.1.0")).contains(version), "Unsupported release preparation version");
        Path destination = output.toAbsolutePath().normalize();
        Path source = input.toAbsolutePath().normalize();
        require(!destination.startsWith(source.getParent()) && !source.startsWith(destination), "Release output must not overlap the source candidate");
        for (Path parent = destination.getParent(); parent != null; parent = parent.getParent())
            require(!Files.exists(parent.resolve(INVENTORY)), "Do not create another release inside an immutable release bundle");
        Map<String, byte[]> original = PackActivation.closure(input);
        PackCatalog catalog = PackCatalog.load(input);
        require(ContentReview.hashes(original).equals(ContentReview.hashes(PackActivation.closure(input))), "Candidate changed while preparing release");
        require(catalog.topics.size() == 1 && catalog.collections.size() == 1, "Use a single-topic reviewed candidate, not a copied multi-topic catalog");
        Pack pack = catalog.topics.get(topic);
        require(pack != null && pack.reviewed && !pack.review.getString("status").equals("legacy-preserved"), "Explicitly choose the source-checked candidate topic");
        require(catalog.difficulties.containsKey(difficulty) && pack.clues.size() == 5 && pack.eligible(difficulty).size() == 5,
                "Initial release needs exactly five eligible clues, all at the explicitly selected difficulty");
        require(port >= 1024 && port <= 65535, "Use an unprivileged local verification port");
        Path indexRoot = indexes.toAbsolutePath().normalize();
        require(!indexRoot.startsWith(destination), "Generated indexes must be outside the immutable content bundle");
        byte[] credits = IntakeFiles.read(creditsFile, 1024 * 1024);
        checkCredits(IntakeFiles.parse(IntakeFiles.utf8(credits), "source credits"), pack.collection);

        Map<String, byte[]> files = new TreeMap<>(original);
        // Runtime keys/support stay server-only. Authoring decisions remain in the original candidate.
        files.keySet().removeIf(name -> name.endsWith("/review-decision.json"));
        JsonObject sourceCatalog = IntakeFiles.parse(IntakeFiles.utf8(original.get("catalog.json")), "candidate catalog");
        JsonObject releaseCatalog = Json.createObjectBuilder(sourceCatalog).add("id", catalogId).add("version", catalogVersion)
                .add("defaults", Json.createObjectBuilder().add("topicId", topic).add("difficulty", difficulty))
                .add("difficulties", Json.createArrayBuilder().add(Json.createObjectBuilder().add("id", difficulty).add("label", catalog.difficulties.get(difficulty))))
                .build();
        files.put("catalog.json", IntakeFiles.json(releaseCatalog));
        files.put("credits.json", credits);
        JsonObjectBuilder config = Json.createObjectBuilder().add("schemaVersion", 1).add("id", "cluelab-release-player").add("version", version)
                .add("playerProfile", "release").add("catalog", "catalog.json")
                .add("indexBase", operations != null ? "@data/indexes" : destination.relativize(indexRoot).toString().replace(File.separatorChar, '/'))
                .add("indexType", 1).add("scorer", 4).add("port", port);
        if (limits != null) config.add("playerLimits", limits.json);
        if (operations != null) config.add("playerOperations", operations.json);
        files.put("game.json", IntakeFiles.json(config.build()));
        JsonObjectBuilder provenance = Json.createObjectBuilder().add("candidateCatalogSha256", sha256(original.get("catalog.json")))
                .add("packSha256", pack.digest).add("reviewStatus", pack.review.getString("status"));
        if (original.containsKey("private/review-decision.json")) provenance.add("reviewDecisionSha256", sha256(original.get("private/review-decision.json")));
        JsonObject inventory = Json.createObjectBuilder().add("schemaVersion", 1).add("id", "cluelab-player-release").add("version", version)
                .add("status", "local-verification-not-launch-approval").add("selection", selection(pack, difficulty))
                .add("serverFiles", ContentReview.hashes(files)).add("publicAssets", assets()).add("provenance", provenance).build();
        files.put(INVENTORY, IntakeFiles.json(inventory));
        IntakeFiles.publish(destination, files, new WikiApi.Budget(null));
    }

    static JsonObject verify(GameConfig config) throws IOException {
        require(config.releasePlayer, "Use an explicit release playerProfile");
        Path root = config.configPath.getParent();
        require(config.configPath.getFileName().toString().equals("game.json") && config.catalogPath.equals(root.resolve("catalog.json")), "Release config/catalog must be inside the inventoried bundle");
        require(!config.indexBase.toAbsolutePath().normalize().startsWith(root), "Generated indexes must stay outside the immutable content bundle");
        require(config.indexType == 1 && config.scorer == 4, "Initial release preserves the plain-text/Jelinek-Mercer baseline");
        Map<String, byte[]> files = IntakeFiles.tree(root);
        Set<String> expected = new HashSet<>(PackActivation.closure(config.catalogPath).keySet());
        expected.addAll(Set.of("game.json", "credits.json", INVENTORY));
        require(files.keySet().equals(expected), "Release contains missing or unexpected runtime files");
        byte[] inventoryBytes = files.remove(INVENTORY);
        require(inventoryBytes != null, "Missing release inventory; prepare a new immutable bundle");
        JsonObject inventory = IntakeFiles.parse(IntakeFiles.utf8(inventoryBytes), "release inventory");
        IntakeFiles.schema(inventory, "id version status selection serverFiles publicAssets provenance");
        String version = IntakeFiles.parse(IntakeFiles.utf8(files.get("game.json")), "release config").getString("version");
        require((config.operations != null ? Set.of("1.2.0", "1.3.0") : Set.of(config.limits == null ? "1.0.0" : "1.1.0")).contains(version), "Unsupported release config version");
        require("cluelab-player-release".equals(string(inventory, "id", 100)) && version.equals(string(inventory, "version", 40))
                && "local-verification-not-launch-approval".equals(string(inventory, "status", 100)), "Unsupported release inventory identity/status");
        require(ContentReview.hashes(files).equals(object(inventory, "serverFiles")), "Release file membership/hash changed; prepare a new immutable bundle");
        require(sha256(files.get("game.json")).equals(config.configSha256) && sha256(files.get("catalog.json")).equals(config.catalogSha256), "Release configuration changed after loading");
        require(assets().equals(object(inventory, "publicAssets")), "Packaged player assets changed; prepare a new release inventory");
        PackCatalog catalog = config.catalog;
        require(catalog.topics.size() == 1 && catalog.collections.size() == 1 && catalog.difficulties.size() == 1, "Release advertises exactly one topic/difficulty/source collection");
        Pack pack = catalog.topics.values().iterator().next();
        require(catalog.defaultTopic.equals(pack.topicId) && catalog.difficulties.containsKey(catalog.defaultDifficulty)
                && pack.reviewed && !pack.review.getString("status").equals("legacy-preserved")
                && pack.clues.size() == 5 && pack.eligible(catalog.defaultDifficulty).size() == 5, "Release selection must contain exactly five eligible clues");
        require(selection(pack, catalog.defaultDifficulty).equals(object(inventory, "selection")), "Release selection differs from the inventory");
        checkCredits(IntakeFiles.parse(IntakeFiles.utf8(files.get("credits.json")), "source credits"), pack.collection);
        return Json.createObjectBuilder().add("verified", true).add("playerProfile", "release").add("topicRequestsEnabled", false)
                .add("selection", object(inventory, "selection")).add("serverFiles", files.size()).add("publicAssets", GameServer.PLAYER_ASSETS.size())
                .add("inventorySha256", sha256(inventoryBytes)).add("note", "Local configuration verification only; public hosting, capacity, rights and accessibility gates remain.").build();
    }

    private static JsonObject selection(Pack pack, String difficulty) {
        return Json.createObjectBuilder().add("topicId", pack.topicId).add("difficulty", difficulty).add("clues", pack.clues.size())
                .add("packId", pack.id).add("packVersion", pack.version).add("packSha256", pack.digest)
                .add("collectionId", pack.collection.scope.id).add("collectionVersion", pack.collection.scope.version)
                .add("collectionDigest", pack.collection.scope.digest).add("documents", pack.collection.sources.size()).build();
    }

    private static JsonObject assets() throws IOException {
        JsonObjectBuilder rows = Json.createObjectBuilder();
        for (var entry : new TreeMap<>(GameServer.PLAYER_ASSETS).entrySet()) {
            try (InputStream in = GameServer.class.getResourceAsStream("/web/" + entry.getValue().resource())) {
                require(in != null, "Missing packaged player asset");
                byte[] bytes = in.readNBytes(128 * 1024 + 1);
                require(bytes.length <= 128 * 1024, "Player asset exceeds server bound");
                rows.add(entry.getKey(), Json.createObjectBuilder().add("resource", entry.getValue().resource())
                        .add("contentType", entry.getValue().contentType()).add("bytes", bytes.length).add("sha256", sha256(bytes)));
            }
        }
        return rows.build();
    }

    private static void checkCredits(JsonObject credits, PackCatalog.Collection collection) throws IOException {
        JsonArray rows = array(credits, "sources");
        require(rows.size() == collection.sources.size(), "Credits must cover the selected source collection exactly");
        Set<String> seen = new HashSet<>();
        for (JsonValue value : rows) {
            JsonObject row = object(value, "source credit");
            String url = string(row, "articleUrl", 2000);
            Source source = collection.sources.values().stream().filter(s -> s.url.equals(url)).findFirst().orElseThrow(() -> new IOException("Credit refers to an excluded source"));
            require(seen.add(url) && source.title.equals(string(row, "title", 200))
                    && source.snapshotSha256.equals(string(row, "snapshotSha256", 64)), "Duplicate or mismatched source credit");
        }
    }
}
