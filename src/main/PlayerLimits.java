package main;

import jakarta.json.*;
import java.io.IOException;
import java.util.Map;
import java.util.TreeMap;

/** Inventoried C2 settings. Transport properties must be selected before JDK HTTP initialization. */
final class PlayerLimits {
    final JsonObject json;
    final int activeSessions, peerSessions, peerEntries, peerStarts, globalStarts, windowSeconds;
    final int httpWorkers, httpQueue, httpQueueMs, requestSeconds, responseSeconds, connections;
    final int searchQueue, searchWaitMs, searchRunMs;

    static PlayerLimits defaults() throws IOException {
        return parse(Json.createObjectBuilder().add("schemaVersion", 1)
                .add("activeSessions", 24).add("peerSessions", 6).add("peerEntries", 128)
                .add("peerStarts", 3).add("globalStarts", 12).add("windowSeconds", 60)
                .add("httpWorkers", 4).add("httpQueue", 16).add("httpQueueMs", 1000)
                .add("requestSeconds", 5).add("responseSeconds", 10).add("connections", 48)
                .add("searchQueue", 8).add("searchWaitMs", 2000).add("searchRunMs", 5000).build());
    }

    static PlayerLimits parse(JsonObject row) throws IOException { return new PlayerLimits(row); }
    private PlayerLimits(JsonObject row) throws IOException {
        PackCatalog.keys(row, "playerLimits", "schemaVersion activeSessions peerSessions peerEntries peerStarts globalStarts windowSeconds httpWorkers httpQueue httpQueueMs requestSeconds responseSeconds connections searchQueue searchWaitMs searchRunMs");
        PackCatalog.require(PackCatalog.integer(row, "schemaVersion") == 1, "Unsupported playerLimits schemaVersion");
        activeSessions = number(row, "activeSessions", 1, 24);
        peerSessions = number(row, "peerSessions", 1, activeSessions);
        peerEntries = number(row, "peerEntries", 1, 1024);
        peerStarts = number(row, "peerStarts", 1, 32);
        globalStarts = number(row, "globalStarts", peerStarts, 64);
        windowSeconds = number(row, "windowSeconds", 1, 300);
        httpWorkers = number(row, "httpWorkers", 1, 8);
        httpQueue = number(row, "httpQueue", 1, 64);
        requestSeconds = number(row, "requestSeconds", 2, 30);
        responseSeconds = number(row, "responseSeconds", 2, 60);
        httpQueueMs = number(row, "httpQueueMs", 10, requestSeconds * 1000 - 1000);
        connections = number(row, "connections", httpWorkers + httpQueue, 256);
        searchQueue = number(row, "searchQueue", 1, 32);
        searchWaitMs = number(row, "searchWaitMs", 10, 10000);
        searchRunMs = number(row, "searchRunMs", 10, 15000);
        json = row;
    }
    private static int number(JsonObject row, String key, int min, int max) throws IOException {
        int value = PackCatalog.integer(row, key);
        PackCatalog.require(value >= min && value <= max, "playerLimits." + key + " must be " + min + "-" + max);
        return value;
    }

    Map<String, String> transportProperties() {
        Map<String, String> values = new TreeMap<>();
        // Verified with the shipped JDK 21 source and real sockets: these two values are SECONDS.
        values.put("sun.net.httpserver.maxReqTime", "" + requestSeconds);
        values.put("sun.net.httpserver.maxRspTime", "" + responseSeconds);
        values.put("jdk.httpserver.maxConnections", "" + connections);
        values.put("sun.net.httpserver.maxIdleConnections", "8");
        values.put("sun.net.httpserver.idleInterval", "5");
        values.put("sun.net.httpserver.clockTick", "1000");
        values.put("sun.net.httpserver.timerMillis", "1000");
        values.put("sun.net.httpserver.drainAmount", "0");
        values.put("sun.net.httpserver.maxReqHeaders", "40");
        values.put("sun.net.httpserver.maxReqHeaderSize", "8192");
        return values;
    }
    String jvmOptions() {
        return String.join(" ", transportProperties().entrySet().stream().map(e -> "-D" + e.getKey() + "=" + e.getValue()).toList());
    }
    void requireTransport() throws IOException {
        for (var setting : transportProperties().entrySet()) {
            PackCatalog.require(setting.getValue().equals(System.getProperty(setting.getKey())),
                    "C2 requires a dedicated JDK 21 process with JVM startup options: " + jvmOptions()
                            + ". Declared " + setting.getKey() + "=" + setting.getValue() + ", running=" + System.getProperty(setting.getKey()));
        }
        PackCatalog.require(!Boolean.getBoolean("sun.net.httpserver.disableHostValidation"), "Do not disable JDK Host validation");
    }
}
