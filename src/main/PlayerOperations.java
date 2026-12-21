package main;

import com.sun.net.httpserver.HttpExchange;
import jakarta.json.*;
import java.io.IOException;
import java.net.*;
import java.nio.file.*;
import java.util.*;
import static main.PackCatalog.*;

/** Opt-in, single-host HTTPS proxy contract. No inferred forwarding trust or storage fallback. */
final class PlayerOperations {
    final JsonObject json;
    final String origin, authority, deploymentId;
    private final Set<InetAddress> proxies;

    private PlayerOperations(JsonObject json, URI uri, String id, Set<InetAddress> proxies) {
        this.json = json; origin = uri.toString(); authority = uri.getRawAuthority(); deploymentId = id; this.proxies = Set.copyOf(proxies);
    }
    static PlayerOperations parse(JsonObject row) throws IOException {
        IntakeFiles.schema(row, "publicOrigin deploymentId trustedProxyAddresses");
        String origin = string(row, "publicOrigin", 300), id = IntakeFiles.slug(row, "deploymentId");
        URI uri;
        try { uri = URI.create(origin); } catch (IllegalArgumentException error) { throw new IOException("Invalid publicOrigin", error); }
        require("https".equals(uri.getScheme()) && uri.getHost() != null && uri.getRawUserInfo() == null
                && uri.getRawQuery() == null && uri.getRawFragment() == null && "".equals(uri.getRawPath())
                && uri.getPort() != 443 && uri.getPort() != 0 && uri.getPort() <= 65535
                && origin.equals(origin.toLowerCase(Locale.ROOT)), "publicOrigin must be a canonical HTTPS origin without path, credentials, query or explicit default port");
        JsonArray addresses = array(row, "trustedProxyAddresses");
        require(!addresses.isEmpty() && addresses.size() <= 4, "Configure one to four literal loopback proxy addresses");
        Set<InetAddress> proxies = new HashSet<>();
        for (JsonValue value : addresses) {
            require(value instanceof JsonString, "Proxy address must be a string");
            InetAddress address = literal(((JsonString) value).getString());
            require(address.isLoopbackAddress() && proxies.add(address), "Proxy addresses must be distinct loopback literals; backend remains loopback-only");
        }
        return new PlayerOperations(row, uri, id, proxies);
    }
    static InetAddress literal(String value) throws IOException {
        require(value != null && value.length() <= 45 && (value.matches("[0-9]+(?:\\.[0-9]+){3}") || value.matches("[0-9a-fA-F:]*:[0-9a-fA-F:]+")), "Expected a single literal IP address, never a hostname or chain");
        if (!value.contains(":")) for (String part : value.split("\\."))
            require(part.length() <= 3 && (part.equals("0") || !part.startsWith("0")) && Integer.parseInt(part) <= 255, "Invalid IPv4 literal");
        InetAddress result = InetAddress.getByName(value); // Syntax above prevents DNS resolution.
        require(!result.isAnyLocalAddress() && !result.isMulticastAddress(), "Unspecified/multicast client addresses are not accepted");
        return result;
    }
    InetAddress client(HttpExchange exchange, String backendAuthority) {
        try {
            require(proxies.contains(exchange.getRemoteAddress().getAddress()), "Untrusted proxy peer");
            require(single(exchange, "Host").equals(backendAuthority), "Unexpected backend Host");
            require(!exchange.getRequestHeaders().containsKey("Forwarded"), "Forwarded is unsupported; use the explicit single-hop contract");
            require(single(exchange, "X-Forwarded-Proto").equals("https") && single(exchange, "X-Forwarded-Host").equals(authority), "Proxy origin mismatch");
            return literal(single(exchange, "X-Forwarded-For"));
        } catch (IOException error) { throw new GameService.GameError(403, "Invalid HTTPS proxy request."); }
    }
    private static String single(HttpExchange exchange, String key) throws IOException {
        List<String> values = exchange.getRequestHeaders().get(key);
        require(values != null && values.size() == 1 && !values.get(0).contains(","), "Missing or ambiguous proxy header: " + key);
        return values.get(0);
    }
    Path dataRoot(Map<String, String> env) throws IOException {
        String raw = env.get("CLUELAB_DATA_ROOT");
        require(raw != null && !raw.isBlank(), "C3 requires an explicit absolute CLUELAB_DATA_ROOT on persistent private storage");
        require(!env.containsKey("CLUELAB_GAME_STORE_ROOT"), "C3 uses CLUELAB_DATA_ROOT; remove CLUELAB_GAME_STORE_ROOT to avoid ambiguous storage");
        return privateRoot(Path.of(raw));
    }
    static Path privateRoot(Path root) throws IOException {
        require(root.isAbsolute() && !root.toString().contains("..") && root.equals(root.normalize()) && root.getParent() != null, "CLUELAB_DATA_ROOT must be an absolute normalized non-root path");
        Path checkout = Path.of("").toRealPath();
        require(!checkout.startsWith(root), "Persistent storage must not enclose this checkout");
        if (root.startsWith(checkout)) require(root.startsWith(checkout.resolve("drafts/local")) && !root.equals(checkout.resolve("drafts/local")), "In-checkout C3 storage must be below ignored drafts/local");
        for (Path part : root) require(!Set.of(".git", "target", "public", "node_modules").contains(part.toString()), "Persistent storage must be outside build/public/repository internals");
        IntakeFiles.safe(root);
        return root;
    }
    String target() { return GameStore.identity("public-player-v1:" + deploymentId + ":" + origin); }
}
