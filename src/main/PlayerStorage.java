package main;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.channels.*;
import java.nio.file.*;
import java.nio.file.attribute.*;
import java.util.*;
import static main.PackCatalog.require;

/** Owner-only POSIX operations. Existing unsafe permissions fail rather than being silently changed. */
final class PlayerStorage {
    private PlayerStorage() {}
    private static final Set<Path> HELD = new HashSet<>();
    static final Set<PosixFilePermission> DIR = PosixFilePermissions.fromString("rwx------"), FILE = PosixFilePermissions.fromString("rw-------");
    static void directory(Path path) throws IOException {
        IntakeFiles.safe(path);
        if (!Files.exists(path, LinkOption.NOFOLLOW_LINKS)) {
            require(path.getParent() != null && Files.isDirectory(path.getParent()), "Create the parent of the private storage root first");
            Files.createDirectory(path, PosixFilePermissions.asFileAttribute(DIR));
        }
        check(path, true);
    }
    static void check(Path path, boolean directory) throws IOException {
        IntakeFiles.safe(path);
        require(directory ? Files.isDirectory(path, LinkOption.NOFOLLOW_LINKS) : Files.isRegularFile(path, LinkOption.NOFOLLOW_LINKS), "Expected a private regular " + (directory ? "directory" : "file"));
        require(Files.getPosixFilePermissions(path, LinkOption.NOFOLLOW_LINKS).equals(directory ? DIR : FILE), "Private storage requires directories 0700 and files 0600");
        require(Files.getOwner(path).equals(Files.getOwner(Path.of(System.getProperty("user.home")))), "Private storage must belong to the current user");
    }
    static void parents(Path root, Path directory) throws IOException {
        require(directory.startsWith(root), "Private path escape"); directory(root);
        Path cursor = root;
        for (Path part : root.relativize(directory)) { cursor = cursor.resolve(part); directory(cursor); }
    }
    static void writeNew(Path file, byte[] bytes) throws IOException {
        IntakeFiles.safe(file);
        try (FileChannel channel = FileChannel.open(file, Set.of(StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE, LinkOption.NOFOLLOW_LINKS), PosixFilePermissions.asFileAttribute(FILE))) {
            ByteBuffer buffer = ByteBuffer.wrap(bytes); while (buffer.hasRemaining()) channel.write(buffer); channel.force(true);
        }
    }
    static void atomic(Path file, byte[] bytes) throws IOException {
        IntakeFiles.safe(file); Path stage = file.resolveSibling("." + file.getFileName() + "-" + UUID.randomUUID());
        try { writeNew(stage, bytes); Files.move(stage, file, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING); }
        finally { Files.deleteIfExists(stage); }
    }
    static Lease lock(Path root) throws IOException {
        directory(root); return new Lease(root.resolve("runtime.lock"));
    }
    static boolean locked(Path file) throws IOException {
        synchronized (HELD) {
            // On POSIX, closing ANY descriptor for this file can drop this process's locks.
            if (HELD.contains(file.toAbsolutePath().normalize())) return true;
            check(file, false);
            try (FileChannel channel = FileChannel.open(file, StandardOpenOption.WRITE, LinkOption.NOFOLLOW_LINKS);
                 FileLock lock = channel.tryLock()) { return lock == null; }
        }
    }
    static final class Lease implements AutoCloseable {
        private final FileChannel channel;
        private final FileLock lock;
        private final Path file;
        private boolean closed;
        Lease(Path file) throws IOException {
            this.file = file.toAbsolutePath().normalize();
            synchronized (HELD) {
                require(!HELD.contains(this.file), "Private runtime is already in use in this process");
                IntakeFiles.safe(this.file);
                if (!Files.exists(this.file, LinkOption.NOFOLLOW_LINKS)) try { writeNew(this.file, new byte[0]); } catch (FileAlreadyExistsException ignored) { /* Another process may have created the lock. */ }
                check(this.file, false); FileChannel opened = FileChannel.open(this.file, StandardOpenOption.WRITE, LinkOption.NOFOLLOW_LINKS);
                try {
                    lock = opened.tryLock(); require(lock != null, "Stop the player before backup/restore or another launch: private runtime is locked");
                    channel = opened; HELD.add(this.file);
                } catch (IOException | RuntimeException error) { opened.close(); throw new IOException("Private runtime is already in use", error); }
            }
        }
        @Override public void close() throws IOException {
            synchronized (HELD) { if (!closed) { closed = true; try { channel.close(); } finally { HELD.remove(file); } } }
        }
    }
}
