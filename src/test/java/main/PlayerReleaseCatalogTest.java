package main;

import jakarta.json.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import java.io.IOException;
import java.nio.file.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class PlayerReleaseCatalogTest {
    static final Path INPUT = SolarFixtures.OLD.resolve("catalog.json");
    // CLI preparation only accepts inputs in this checkout, even with an external historical root.
    static final Path CLI_INPUT = Path.of("data/test-fixtures/solar/before/catalog.json");
    static final Path CREDITS = INPUT.resolveSibling("credits.json");
    @TempDir Path temp;
    Path cliOutput;
    @BeforeEach void setup() throws Exception { temp = temp.toRealPath(); }
    void prepare(Path output, String id, String version) throws Exception {
        PlayerRelease.prepare(INPUT, CREDITS, output, temp.resolve("indexes"), "solar-system-exploration", "standard", 18817,
                null, null, "1.0.0", id, version);
    }
    @AfterEach void cleanup() throws Exception {
        if (cliOutput != null && Files.exists(cliOutput)) try (var paths = Files.walk(cliOutput)) {
            for (Path p : paths.sorted(Comparator.reverseOrder()).toList()) Files.delete(p);
        }
    }
    @Test void omittedIdentityRetainsTheExactHistoricalCatalogDefaults() throws Exception {
        Path output = temp.resolve("default");
        PlayerRelease.prepare(INPUT, CREDITS, output, temp.resolve("indexes"), "solar-system-exploration", "standard", 18817);
        assertArrayEquals(Files.readAllBytes(INPUT), Files.readAllBytes(output.resolve("catalog.json")));
        assertTrue(PlayerRelease.verify(GameConfig.load(output.resolve("game.json"))).getBoolean("verified"));
    }
    @Test void explicitIdentityExportsDeterministicallyAndCannotOverwriteAnotherIdentity() throws Exception {
        Path output = temp.resolve("explicit"); prepare(output, "solar-explicit-catalog", "1.0.1");
        GameConfig config = GameConfig.load(output.resolve("game.json"));
        assertEquals("solar-explicit-catalog", config.catalog.id); assertEquals("1.0.1", config.catalog.version);
        assertTrue(PlayerRelease.verify(config).getBoolean("verified"));
        JsonObject before = ContentReview.hashes(IntakeFiles.tree(output));
        prepare(output, "solar-explicit-catalog", "1.0.1");
        assertThrows(IOException.class, () -> prepare(output, "another-catalog", "1.0.2"));
        assertEquals(before, ContentReview.hashes(IntakeFiles.tree(output)));
    }
    @ParameterizedTest @CsvSource({"UPPER,1.0.0", "valid,bad", "valid,1.0", "bad--id,1.0.3", "../escape,1.0.1", "valid,1.0.0-extra"})
    void invalidExplicitIdentityFailsBeforePublication(String id, String version) {
        Path output = temp.resolve("invalid");
        assertThrows(IOException.class, () -> prepare(output, id, version)); assertFalse(Files.exists(output));
    }
    @Test void cliAcceptsTheExplicitPairAndRejectsIncompleteOrNonPreparationOptions() throws Exception {
        cliOutput = Path.of("target/catalog-cli-" + UUID.randomUUID()).toAbsolutePath();
        String[] base = {"prepare", CLI_INPUT.toString(), CLI_INPUT.resolveSibling("credits.json").toString(), cliOutput.toString(),
                Path.of("indexes/unused-catalog-cli").toAbsolutePath().toString(), "solar-system-exploration", "standard", "18817"};
        String[] incomplete = Arrays.copyOf(base, 10); incomplete[8] = "--catalog"; incomplete[9] = "missing-version";
        assertThrows(IOException.class, () -> PlayerRelease.main(incomplete)); assertFalse(Files.exists(cliOutput));
        String[] args = Arrays.copyOf(base, 11); args[8] = "--catalog"; args[9] = "cli-solar-catalog"; args[10] = "1.0.1";
        PlayerRelease.main(args);
        assertEquals("cli-solar-catalog", GameConfig.load(cliOutput.resolve("game.json")).catalog.id);
        assertThrows(IOException.class, () -> PlayerRelease.main(new String[]{"verify", cliOutput.resolve("game.json").toString(), "--catalog", "another", "1.0.2"}));
    }
    @Test void explicitCatalogDoesNotRelaxCatalogHashesOrInventoryVersions() throws Exception {
        Path output = temp.resolve("tamper"); prepare(output, "solar-explicit-catalog", "1.0.1");
        Path catalog = output.resolve("catalog.json"); byte[] original = Files.readAllBytes(catalog);
        Files.write(catalog, IntakeFiles.json(Json.createObjectBuilder(IntakeFiles.read(catalog)).add("version", "1.0.2").build()));
        assertThrows(IOException.class, () -> GameConfig.load(output.resolve("game.json")));
        Files.write(catalog, original); Path inventory = output.resolve("release-inventory.json");
        Files.write(inventory, IntakeFiles.json(Json.createObjectBuilder(IntakeFiles.read(inventory)).add("version", "1.3.0").build()));
        assertThrows(IOException.class, () -> GameConfig.load(output.resolve("game.json")));
    }
}
