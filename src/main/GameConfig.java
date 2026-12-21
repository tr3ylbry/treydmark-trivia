package main;

import jakarta.json.JsonObject;
import java.io.IOException;
import java.nio.file.Path;

/** Local operator settings are separate from reusable collection and private pack files. */
public final class GameConfig {
    public final PackCatalog catalog;
    public final Path indexBase;
    final Path configPath, catalogPath;
    final String configSha256, catalogSha256;
    public final int indexType, scorer, port;
    public final boolean releasePlayer;
    final PlayerLimits limits;
    final PlayerOperations operations;
    final Path dataRoot;
    private GameConfig(PackCatalog catalog, Path indexBase, int indexType, int scorer, int port, Path configPath, Path catalogPath, String configHash, String catalogHash, boolean releasePlayer, PlayerLimits limits, PlayerOperations operations, Path dataRoot) {
        this.catalog = catalog; this.indexBase = indexBase; this.indexType = indexType; this.scorer = scorer; this.port = port;
        this.configPath = configPath; this.catalogPath = catalogPath; this.configSha256 = configHash; this.catalogSha256 = catalogHash;
        this.releasePlayer = releasePlayer;
        this.limits = limits;
        this.operations = operations; this.dataRoot = dataRoot;
    }
    public static GameConfig load(Path file) throws IOException {
        return load(file, System.getenv());
    }
    static GameConfig load(Path file, java.util.Map<String, String> env) throws IOException {
        byte[] configBytes = IntakeFiles.read(file.toRealPath(), 4 * 1024 * 1024);
        JsonObject row = IntakeFiles.parse(IntakeFiles.utf8(configBytes), "game configuration");
        PackCatalog.keys(row, "game configuration", "schemaVersion id version catalog indexBase indexType scorer port playerProfile playerLimits playerOperations");
        String profile = row.containsKey("playerProfile") ? PackCatalog.string(row, "playerProfile", 40) : "local";
        PackCatalog.require(java.util.Set.of("local", "release").contains(profile), "playerProfile must be local or release");
        boolean releasePlayer = profile.equals("release");
        PackCatalog.require(!row.containsKey("playerLimits") || releasePlayer, "playerLimits requires the release playerProfile");
        PlayerLimits limits = row.containsKey("playerLimits") ? PlayerLimits.parse(PackCatalog.object(row, "playerLimits")) : null;
        PlayerOperations operations = row.containsKey("playerOperations") ? PlayerOperations.parse(PackCatalog.object(row, "playerOperations")) : null;
        PackCatalog.require(operations == null || (releasePlayer && limits != null), "playerOperations requires the release profile and playerLimits");
        Path dataRoot = operations == null ? null : operations.dataRoot(env);
        String index = PackCatalog.string(row, "indexBase", 500);
        PackCatalog.require(operations == null ? !index.startsWith("@") : index.equals("@data/indexes"), "C3 indexes must use @data/indexes; local indexes remain explicit paths");
        Path absoluteConfig = file.toAbsolutePath().normalize();
        PackCatalog.require(dataRoot == null || !absoluteConfig.startsWith(dataRoot) || absoluteConfig.equals(dataRoot.resolve("release/game.json")), "Keep runtime content outside the data root or in the exact restored release/game.json location");
        PackCatalog.require(PackCatalog.integer(row, "schemaVersion") == 1, "Unsupported game configuration schemaVersion");
        PackCatalog.require(PackCatalog.string(row, "id", 100).matches("[a-z][a-z0-9-]*"), "Invalid game configuration ID");
        PackCatalog.require(PackCatalog.string(row, "version", 40).matches("[0-9]+\\.[0-9]+\\.[0-9]+"), "Invalid game configuration version");
        Path parent = file.toAbsolutePath().getParent();
        int type = PackCatalog.integer(row, "indexType"), scorer = PackCatalog.integer(row, "scorer"), port = PackCatalog.integer(row, "port");
        PackCatalog.require(type >= 1 && type <= 3 && scorer >= 1 && scorer <= 4 && port >= 1 && port <= 65535,
                "Configuration requires indexType 1-3, scorer 1-4, port 1-65535");
        Path catalogFile = parent.resolve(PackCatalog.string(row, "catalog", 500)).normalize();
        byte[] catalogBytes = IntakeFiles.read(catalogFile.toRealPath(), 4 * 1024 * 1024); PackCatalog catalog = PackCatalog.load(catalogFile);
        PackCatalog.require(java.util.Arrays.equals(configBytes, IntakeFiles.read(file.toRealPath(), 4 * 1024 * 1024))
                && java.util.Arrays.equals(catalogBytes, IntakeFiles.read(catalogFile.toRealPath(), 4 * 1024 * 1024)), "Configuration/catalog changed while loading; retry startup");
        GameConfig config = new GameConfig(catalog, operations == null ? parent.resolve(index).normalize() : dataRoot.resolve("indexes"), type, scorer, port,
                absoluteConfig, catalogFile, PackCatalog.sha256(configBytes), PackCatalog.sha256(catalogBytes), releasePlayer, limits, operations, dataRoot);
        if (releasePlayer) PlayerRelease.verify(config);
        return config;
    }

    /** A mode change at the same path must not import local games into a release. */
    String gameTarget() throws IOException {
        if (operations != null) return operations.target();
        String target = PlayerReadiness.targetKey(configPath);
        return releasePlayer ? GameStore.identity("release-player-v1:" + target) : target;
    }
}
