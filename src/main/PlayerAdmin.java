package main;

import jakarta.json.*;
import java.io.IOException;
import java.nio.file.*;
import java.util.*;
import static main.PackCatalog.*;

/** Private operator CLI. There are deliberately no HTTP administration/monitoring routes. */
public final class PlayerAdmin {
    private static final int MAX_FILES = 2048, MAX_BYTES = 128 * 1024 * 1024;
    private PlayerAdmin() {}
    public static void main(String[] args) throws Exception {
        if (args.length == 3 && args[0].equals("restore")) { restore(Path.of(args[1]), Path.of(args[2])); System.out.println("Restored a new private data root; select it explicitly before launch."); return; }
        if (args.length < 2 || args.length > 3) throw new IOException("PlayerAdmin: index|status <C3-game.json> | backup <C3-game.json> <new-private-backup> | restore <backup> <new-data-root>");
        GameConfig config = GameConfig.load(Path.of(args[1])); require(config.operations != null, "Use a C3 operations configuration");
        switch (args[0]) {
            case "index" -> { require(args.length == 2, "index accepts only the config"); index(config); System.out.println("Verified private indexes; no rebuild or game-state changes."); }
            case "status" -> {
                require(args.length == 2, "status accepts only the config"); JsonObject status = status(config, System.currentTimeMillis());
                System.out.println(status); if (!status.getString("status").equals("ok")) System.exit(1);
            }
            case "backup" -> { require(args.length == 3, "Select a new private backup directory"); backup(config, Path.of(args[2])); System.out.println("Cold backup complete. Contains private answer keys and saves; never publish it."); }
            default -> throw new IOException("Unknown private operator command");
        }
    }
    static void index(GameConfig config) throws IOException {
        try (var lease = PlayerStorage.lock(config.dataRoot)) {
            checkPrivateTree(config.dataRoot);
            PlayerStorage.directory(config.indexBase);
            // New Lucene files inherit normal process permissions; seal them before releasing the offline lock.
            try { new CollectionIndex(config).build(false); }
            finally {
                try (var paths = Files.walk(config.indexBase)) {
                    for (Path path : paths.toList()) { IntakeFiles.safe(path); Files.setPosixFilePermissions(path, Files.isDirectory(path) ? PlayerStorage.DIR : PlayerStorage.FILE); }
                }
            }
            verifyIndexes(config);
        }
    }
    static void verifyIndexes(GameConfig config) throws IOException {
        CollectionIndex indexes = new CollectionIndex(config);
        for (PackCatalog.Collection collection : config.catalog.collections.values()) {
            Path directory = Path.of(new Indexer(indexes.base(collection.scope).toString(), config.indexType).getIndexPath());
            require(Files.isDirectory(directory, LinkOption.NOFOLLOW_LINKS), "Missing private source index; use the offline index command");
            indexes.verify(collection);
        }
    }
    static JsonObject status(GameConfig config, long now) throws IOException {
        Path file = config.dataRoot.resolve("health.json"); PlayerStorage.check(file, false);
        JsonObject row = IntakeFiles.read(file);
        require(row.getInt("schemaVersion") == 1 && config.operations.target().equals(row.getString("target"))
                && config.configSha256.equals(row.getString("configSha256")), "Health record belongs to a different runtime/configuration");
        long age = now - row.getJsonNumber("updatedAt").longValueExact();
        boolean running = PlayerStorage.locked(config.dataRoot.resolve("runtime.lock"));
        return Json.createObjectBuilder(row).add("ageMs", age).add("runtimeLocked", running)
                .add("status", !running ? "stopped" : age < 0 || age > 15000 ? "stale" : row.getString("status")).build();
    }
    static void checkPrivateTree(Path root) throws IOException { tree(root, true); }
    private static Map<String, byte[]> tree(Path root, boolean privateFiles) throws IOException {
        IntakeFiles.safe(root); Map<String, byte[]> files = new TreeMap<>(); long total = 0; int entries = 0;
        try (var paths = Files.walk(root)) {
            Iterator<Path> iterator = paths.iterator();
            while (iterator.hasNext()) {
                Path path = iterator.next(); IntakeFiles.safe(path);
                require(++entries <= MAX_FILES * 2, "Private tree exceeds the bounded entry count");
                boolean directory = Files.isDirectory(path, LinkOption.NOFOLLOW_LINKS);
                if (privateFiles) PlayerStorage.check(path, directory);
                if (directory) continue;
                // Opening then closing our own POSIX lock file can release the native lock.
                // Validate its attributes above; lock bytes are never backup or health inputs.
                if (Set.of("runtime.lock", "writer.lock", "write.lock").contains(path.getFileName().toString())) continue;
                require(Files.isRegularFile(path, LinkOption.NOFOLLOW_LINKS) && files.size() < MAX_FILES, "Too many or nonregular private files");
                long size = Files.size(path); require(size <= GameStore.MAX_BYTES && (total += size) <= MAX_BYTES, "Private snapshot exceeds bounded capacity");
                files.put(root.relativize(path).toString().replace('\\', '/'), IntakeFiles.read(path, GameStore.MAX_BYTES));
            }
        }
        return files;
    }
    static void backup(GameConfig config, Path output) throws IOException {
        Path destination = PlayerOperations.privateRoot(output.toAbsolutePath().normalize());
        require(!destination.startsWith(config.dataRoot) && !config.dataRoot.startsWith(destination)
                && !destination.startsWith(config.configPath.getParent()) && !config.configPath.startsWith(destination), "Backup must be separate from live storage and content");
        try (var lease = PlayerStorage.lock(config.dataRoot)) {
            checkPrivateTree(config.dataRoot); verifyIndexes(config);
            try (var writer = writerLock(config)) {
                Map<String, byte[]> files = new TreeMap<>();
                for (var entry : IntakeFiles.tree(config.configPath.getParent()).entrySet()) files.put("release/" + entry.getKey(), entry.getValue());
                for (var entry : tree(config.indexBase, true).entrySet()) if (!entry.getKey().endsWith("write.lock")) files.put("indexes/" + entry.getKey(), entry.getValue());
                Path save = config.dataRoot.resolve("games/" + config.operations.target() + "/state.json");
                if (Files.exists(save, LinkOption.NOFOLLOW_LINKS)) {
                    byte[] bytes = IntakeFiles.read(save, GameStore.MAX_BYTES); validateState(bytes, config); files.put("games/" + config.operations.target() + "/state.json", bytes);
                }
                JsonObject manifest = Json.createObjectBuilder().add("schemaVersion", 1).add("id", "cluelab-cold-backup")
                        .add("createdAt", System.currentTimeMillis()).add("target", config.operations.target())
                        .add("luceneVersion", RuntimeInfo.lucene()).add("nlpVersion", RuntimeInfo.nlp()).add("files", ContentReview.hashes(files)).build();
                files.put("backup.json", IntakeFiles.json(manifest));
                publish(destination, files, stage -> {
                    GameConfig captured = GameConfig.load(stage.resolve("release/game.json"), Map.of("CLUELAB_DATA_ROOT", stage.toString()));
                    require(captured.configSha256.equals(config.configSha256) && captured.operations.target().equals(config.operations.target()), "Release changed during backup");
                    verifyIndexes(captured);
                    byte[] state = files.get("games/" + config.operations.target() + "/state.json"); if (state != null) validateState(state, captured);
                });
            }
        }
    }
    private static PlayerStorage.Lease writerLock(GameConfig config) throws IOException {
        Path games = config.dataRoot.resolve("games"), target = games.resolve(config.operations.target());
        PlayerStorage.directory(games); PlayerStorage.directory(target);
        return new PlayerStorage.Lease(target.resolve("writer.lock"));
    }
    private static void validateState(byte[] bytes, GameConfig config) throws IOException {
        JsonObject state = GameStore.decode(bytes, config.operations.target()); GameState.read(state);
        for (JsonValue value : state.getJsonObject("collections").values()) {
            PackCatalog.Collection collection = GameContent.collection((JsonObject) value);
            new CollectionIndex(Map.of(collection.scope.id, collection), config.indexBase, config.indexType, config.scorer).verify(collection);
        }
    }
    static void restore(Path backup, Path destination) throws IOException {
        Path source = backup.toAbsolutePath().normalize(), output = PlayerOperations.privateRoot(destination.toAbsolutePath().normalize());
        require(!output.startsWith(source) && !source.startsWith(output), "Restore must be separate from backup");
        Map<String, byte[]> files = tree(source, true); byte[] manifest = files.remove("backup.json");
        require(manifest != null, "Missing backup manifest"); JsonObject row = IntakeFiles.parse(IntakeFiles.utf8(manifest), "backup manifest");
        IntakeFiles.schema(row, "id createdAt target luceneVersion nlpVersion files");
        require(row.getString("id").equals("cluelab-cold-backup") && row.getString("luceneVersion").equals(RuntimeInfo.lucene())
                && row.getString("nlpVersion").equals(RuntimeInfo.nlp()) && object(row, "files").equals(ContentReview.hashes(files)), "Backup identity/runtime/checksum mismatch");
        String target = string(row, "target", 64); require(target.matches("[a-f0-9]{64}"), "Invalid backup target");
        for (String name : files.keySet()) require(name.startsWith("release/") || name.startsWith("indexes/") || name.equals("games/" + target + "/state.json"), "Unexpected backup file");
        publish(output, files, stage -> {
            GameConfig config = GameConfig.load(stage.resolve("release/game.json"), Map.of("CLUELAB_DATA_ROOT", stage.toString()));
            require(config.operations != null && config.operations.target().equals(target), "Restore target mismatch"); verifyIndexes(config);
            byte[] state = files.get("games/" + target + "/state.json"); if (state != null) validateState(state, config);
        });
    }
    private interface Check { void run(Path stage) throws IOException; }
    private static void publish(Path output, Map<String, byte[]> files, Check validate) throws IOException {
        IntakeFiles.safe(output); require(!Files.exists(output, LinkOption.NOFOLLOW_LINKS), "Choose a new destination; restore/backup never overwrites existing data");
        require(output.getParent() != null && Files.isDirectory(output.getParent()), "Create the destination parent first");
        long total = 0; require(files.size() <= MAX_FILES, "Too many backup files");
        for (byte[] bytes : files.values()) require(bytes.length <= GameStore.MAX_BYTES && (total += bytes.length) <= MAX_BYTES, "Backup capacity exceeded");
        Path stage = Files.createTempDirectory(output.getParent(), ".cluelab-private-", java.nio.file.attribute.PosixFilePermissions.asFileAttribute(PlayerStorage.DIR));
        try {
            for (var entry : files.entrySet()) {
                Path relative = Path.of(entry.getKey()), file = stage.resolve(relative).normalize();
                require(!relative.isAbsolute() && !entry.getKey().contains("..") && file.startsWith(stage), "Private backup path escape");
                PlayerStorage.parents(stage, file.getParent()); PlayerStorage.writeNew(file, entry.getValue());
            }
            validate.run(stage); Files.move(stage, output, StandardCopyOption.ATOMIC_MOVE);
        } finally {
            if (Files.exists(stage)) try (var paths = Files.walk(stage)) { for (Path path : paths.sorted(Comparator.reverseOrder()).toList()) Files.delete(path); }
        }
    }
}
