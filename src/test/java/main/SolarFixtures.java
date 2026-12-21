package main;

import java.nio.file.Path;

/** Default to synthetic, distributable data. An explicit private root must be complete. */
final class SolarFixtures {
    private static final String ROOT = System.getProperty("trivia.releaseRoot");
    private static final Path TEST = Path.of("data/test-fixtures/solar");
    static final Path OLD = resolve("before", "data/releases/solar-standard-c4");
    static final Path NEW = resolve("after", "data/releases/solar-standard-alias-v1-0-3");
    static final Path CATALOG = resolve("before/catalog.json", "drafts/solar-system-v2/preview/candidate/catalog.json");
    static final Path CREDITS = resolve("before/credits.json", "drafts/solar-system-v1/credits.json");

    private static Path resolve(String fixture, String historical) {
        return ROOT == null ? TEST.resolve(fixture) : Path.of(ROOT).resolve(historical);
    }
}
