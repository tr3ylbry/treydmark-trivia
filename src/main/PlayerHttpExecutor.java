package main;

import java.util.concurrent.*;

/** No caller-runs or replacement pool on overload; the JDK closes unparsed rejected exchanges. */
final class PlayerHttpExecutor implements Executor, AutoCloseable {
    private final ThreadPoolExecutor pool;
    private final ThreadLocal<Long> submitted = new ThreadLocal<>();
    private final long queueNanos;

    PlayerHttpExecutor(PlayerLimits limits) {
        queueNanos = TimeUnit.MILLISECONDS.toNanos(limits.httpQueueMs);
        pool = new ThreadPoolExecutor(limits.httpWorkers, limits.httpWorkers, 0, TimeUnit.SECONDS,
                new ArrayBlockingQueue<>(limits.httpQueue), GameService.daemonThreads("cluelab-http-c2"));
    }
    @Override public void execute(Runnable work) {
        long start = System.nanoTime();
        pool.execute(() -> {
            submitted.set(start);
            try { work.run(); } finally { submitted.remove(); }
        });
    }
    void checkQueue() {
        Long start = submitted.get();
        if (start != null && System.nanoTime() - start >= queueNanos) {
            throw new GameService.GameError(503, "The request queue was busy. Retry in 2 seconds; Reconnect first to recover any committed game action.", 2);
        }
    }
    jakarta.json.JsonObject status() {
        return jakarta.json.Json.createObjectBuilder().add("active", pool.getActiveCount()).add("queued", pool.getQueue().size()).build();
    }
    @Override public void close() { pool.shutdownNow(); }
}
