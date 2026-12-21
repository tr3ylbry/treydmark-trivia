package main;

import java.nio.file.Path;

/** Separate OS process: a JVM's overlapping-lock table can hide a dropped native lock. */
public final class PlayerLockProbe {
    public static void main(String[] args) throws Exception {
        try (var lease = PlayerStorage.lock(Path.of(args[0]))) { System.out.println("acquired"); }
        catch (java.io.IOException error) { System.out.println("locked"); System.exit(2); }
    }
}
