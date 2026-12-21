package main;

import java.io.IOException;
import java.nio.file.Path;
import java.util.concurrent.CountDownLatch;

/** Test classpath only: isolated real JDK transport, with an intentionally unavailable opponent. */
public final class PlayerLimitsFixtureServer {
    public static void main(String[] args) throws Exception {
        GameConfig config = GameConfig.load(Path.of(args[0]));
        GameService game = new GameService(config.catalog, (scope, category, clue) -> {
            throw new IOException("Test-only unavailable opponent");
        }).limited(config.limits).durable(new GameStore(Path.of(args[1]), config.gameTarget()));
        GameServer server = GameServer.configured(0, game, config, Path.of(args[1]).resolve("requests-must-not-exist"));
        Runtime.getRuntime().addShutdownHook(new Thread(server::close));
        server.start(); System.out.println("READY " + server.url());
        new CountDownLatch(1).await();
    }
}
