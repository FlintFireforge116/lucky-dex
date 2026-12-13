package com.example.luckydex;

import java.io.File;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public final class NativeCardArtIndexTest {
    static void check(boolean ok, String message) { if (!ok) throw new AssertionError(message); }
    static void eq(String expected, String got) { check(expected.equals(got), "expected " + expected + ", got " + got); }
    static NativeCardArtIndex.Index single(String file) {
        NativeCardArtIndex.Index index = new NativeCardArtIndex.Index();
        index.add(new NativeCardArtIndex.Row("id", "001", "Pokémon", file));
        return index;
    }
    static String oldLookup(List<String[]> rows, String id, String number, String name) {
        String wantedId = id == null ? "" : id.trim();
        String wantedNumber = NativeCardArtIndex.normalizeNumber(number);
        String wantedName = NativeCardArtIndex.normalizeName(name);
        String[] hit = null;
        for (String[] row : rows) {
            boolean idMatch = !wantedId.isEmpty() && wantedId.equals(row[0]);
            boolean nameMatch = wantedName.isEmpty() || wantedName.equals(NativeCardArtIndex.normalizeName(row[2]));
            boolean numberMatch = !wantedNumber.isEmpty() && wantedNumber.equals(NativeCardArtIndex.normalizeNumber(row[1]));
            if ((idMatch && nameMatch) || (!wantedNumber.isEmpty() && !wantedName.isEmpty() && numberMatch && nameMatch)) {
                if (hit != null) return "";
                hit = row;
            }
        }
        return hit == null ? "" : hit[3];
    }
    public static void main(String[] args) throws Exception {
        NativeCardArtIndex.Index index = single("card.webp");
        eq("card.webp", index.lookup(" id ", "1", "Pokemon"));
        eq("card.webp", index.lookup("id", "", ""));
        eq("card.webp", index.lookup("", "0001", "POKÉMON"));
        eq("", index.lookup("", "1", ""));
        eq("", index.lookup("id", "1", "Other"));
        index.add(new NativeCardArtIndex.Row("different", "2", "Pokémon", "other.webp"));
        eq("", index.lookup("id", "2", "Pokemon"));
        index.add(new NativeCardArtIndex.Row("id", "001", "Pokémon", "card.webp"));
        eq("", index.lookup("id", "1", "Pokemon"));
        System.out.println("PASS exact matching and ambiguity");

        List<String[]> rows = new ArrayList<>();
        NativeCardArtIndex.Index many = new NativeCardArtIndex.Index();
        for (int i = 0; i < 300; i++) {
            String[] row = {"set-" + (i % 287), String.valueOf(i % 293), i % 2 == 0 ? "Pokémon" : "Mr. Mime", "img/" + i + ".webp"};
            rows.add(row); many.add(new NativeCardArtIndex.Row(row[0], row[1], row[2], row[3]));
        }
        Random rng = new Random(1214);
        for (int i = 0; i < 1200; i++) {
            String[] row = rows.get(rng.nextInt(rows.size()));
            String id = i % 3 == 0 ? "" : row[0];
            String number = i % 4 == 0 ? "" : "00" + rows.get(rng.nextInt(rows.size()))[1];
            String name = i % 5 == 0 ? "" : row[2];
            eq(oldLookup(rows, id, number, name), many.lookup(id, number, name));
        }
        System.out.println("PASS 1200 legacy scan parity queries");

        File manifest = new File(args[0], "manifest.json");
        Files.writeString(manifest.toPath(), "first");
        NativeCardArtIndex cache = new NativeCardArtIndex();
        int[] loads = {0};
        NativeCardArtIndex.Loader loader = file -> { loads[0]++; return single(Files.readString(file.toPath())); };
        for (int i = 0; i < 3000; i++) eq("first", cache.get("set", manifest, loader).lookup("id", "1", "Pokemon"));
        check(loads[0] == 1, "expected one load for 3000 warm requests");
        System.out.println("PASS 3000 requests, 1 manifest load");
        Files.writeString(manifest.toPath(), "second-longer");
        eq("second-longer", cache.get("set", manifest, loader).lookup("id", "1", "Pokemon"));
        cache.invalidate("set");
        eq("second-longer", cache.get("set", manifest, loader).lookup("id", "1", "Pokemon"));
        check(loads[0] == 3, "metadata refresh and explicit invalidation");
        Files.delete(manifest.toPath());
        check(cache.get("set", manifest, loader) == null, "deleted set is absent");
        Files.writeString(manifest.toPath(), "third");
        eq("third", cache.get("set", manifest, loader).lookup("id", "1", "Pokemon"));
        System.out.println("PASS replacement and deletion invalidation");
        cache.clear();
        for (int i = 0; i < 12; i++) cache.get("set" + i, manifest, loader);
        cache.get("set0", manifest, loader);
        cache.get("set12", manifest, loader);
        int before = loads[0];
        cache.get("set0", manifest, loader);
        check(loads[0] == before, "recent index should remain");
        cache.get("set1", manifest, loader);
        check(loads[0] == before + 1, "least recently used index should be evicted");
        System.out.println("PASS bounded LRU cache");
    }
}
