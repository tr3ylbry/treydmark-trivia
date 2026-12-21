package main;

import java.net.InetAddress;
import java.util.HashMap;
import java.util.Map;
import java.util.function.LongSupplier;

/** New identities only. Recovery must authenticate through GameService, never through this table. */
final class VisitorAdmission {
    private static final class Window {
        final long opened;
        int used;
        Window(long opened) { this.opened = opened; }
    }
    private final PlayerLimits limits;
    private final GameService game;
    private final LongSupplier nanos;
    private final Map<String, Window> peers = new HashMap<>();
    private Window global;

    VisitorAdmission(PlayerLimits limits, GameService game) { this(limits, game, System::nanoTime); }
    VisitorAdmission(PlayerLimits limits, GameService game, LongSupplier nanos) {
        this.limits = limits; this.game = game; this.nanos = nanos;
    }
    synchronized String create(InetAddress address) {
        long now = nanos.getAsLong(), interval = limits.windowSeconds * 1_000_000_000L;
        peers.entrySet().removeIf(e -> now - e.getValue().opened >= interval);
        if (global == null || now - global.opened >= interval) global = new Window(now);
        String peer = GameStore.identity("admission-v1:" + game.cookieName() + ":" + address.getHostAddress());
        Window window = peers.get(peer);
        if (global.used >= limits.globalStarts) throw limited("New visitor admission is temporarily busy.", remaining(global, now, interval));
        if (window == null) {
            if (peers.size() >= limits.peerEntries) {
                long earliest = peers.values().stream().mapToLong(w -> w.opened).min().orElse(now);
                throw limited("New visitor admission is temporarily busy.", Math.max(1, (earliest + interval - now + 999_999_999L) / 1_000_000_000L));
            }
            window = new Window(now); peers.put(peer, window);
        }
        if (window.used >= limits.peerStarts) throw limited("Too many new sessions from this shared address.", remaining(window, now, interval));
        window.used++; global.used++;
        return game.admitSession(peer, limits);
    }
    private static long remaining(Window window, long now, long interval) {
        return Math.max(1, (window.opened + interval - now + 999_999_999L) / 1_000_000_000L);
    }
    static GameService.GameError limited(String message, long seconds) {
        return new GameService.GameError(429, message + " Retry in " + seconds
                + " seconds. Keep your game cookie and use Reconnect for an existing session; do not clear cookies.", seconds);
    }
    synchronized int trackedPeers() { return peers.size(); }
}
