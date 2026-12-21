package main;

import jakarta.json.*;
import java.io.IOException;
import java.nio.file.*;
import java.util.concurrent.*;

/** One private data root, one process. Monitoring never takes the game-state monitor. */
final class PlayerRuntime implements AutoCloseable {
    private final GameConfig config;
    private final PlayerStorage.Lease lease;
    private final ScheduledExecutorService monitor = Executors.newSingleThreadScheduledExecutor(GameService.daemonThreads("cluelab-health"));
    private volatile boolean closed;
    PlayerRuntime(GameConfig config) throws IOException {
        PackCatalog.require(config.operations != null, "C3 operations required"); this.config = config;
        lease = PlayerStorage.lock(config.dataRoot);
        try {
            PlayerStorage.directory(config.dataRoot.resolve("games"));
            PlayerAdmin.checkPrivateTree(config.dataRoot);
            PlayerAdmin.verifyIndexes(config);
        } catch (IOException | RuntimeException error) { lease.close(); throw error; }
    }
    void start(GameServer server) {
        monitor.scheduleWithFixedDelay(() -> {
            try {
                JsonObject metrics = server.operationalStatus(); boolean indexes = true;
                try { PlayerAdmin.verifyIndexes(config); } catch (IOException error) { indexes = false; }
                JsonObject health = Json.createObjectBuilder().add("schemaVersion", 1).add("updatedAt", System.currentTimeMillis())
                        .add("target", config.operations.target()).add("configSha256", config.configSha256)
                        .add("status", indexes && !metrics.getJsonObject("game").getBoolean("degraded") ? "ok" : "degraded")
                        .add("indexesReady", indexes).add("metrics", metrics).build();
                if (!closed) PlayerStorage.atomic(config.dataRoot.resolve("health.json"), IntakeFiles.json(health));
            } catch (Exception error) { System.err.println("ClueLab private health update failed (" + error.getClass().getSimpleName() + "); check status freshness."); }
        }, 0, 5, TimeUnit.SECONDS);
    }
    @Override public synchronized void close() {
        if (closed) return; closed = true; monitor.shutdownNow();
        try { if (!monitor.awaitTermination(2, TimeUnit.SECONDS)) { System.err.println("Health writer is stuck; runtime lock retained until process exit."); return; } }
        catch (InterruptedException error) { Thread.currentThread().interrupt(); return; }
        try { lease.close(); } catch (IOException error) { System.err.println("Private runtime lock could not be closed cleanly."); }
    }
}
