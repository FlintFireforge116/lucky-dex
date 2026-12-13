package com.example.luckydex;

import java.io.File;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Bounded metadata-only cache. No image bytes, bitmaps or WebView references. */
final class NativeCardArtIndex {
    static final int LIMIT = 12;

    static String normalizeName(String value) {
        if (value == null) return "";
        return Normalizer.normalize(value, Normalizer.Form.NFD)
            .replaceAll("\\p{M}+", "").toLowerCase(Locale.ROOT)
            .replace("pokémon", "pokemon")
            .replaceAll("[^a-z0-9]+", " ").trim();
    }

    static String normalizeNumber(String value) {
        String raw = value == null ? "" : value.trim().toUpperCase(Locale.ROOT);
        if (raw.matches("0*\\d+")) {
            try { return String.valueOf(Long.parseLong(raw)); } catch (Exception ignored) { }
        }
        return raw.replaceAll("[^A-Z0-9]", "");
    }

    static final class Row {
        final String id, number, name, file;
        Row(String id, String number, String name, String file) {
            // The old native lookup compares the printed ID without normalizing it.
            this.id = id;
            this.number = normalizeNumber(number);
            this.name = normalizeName(name);
            this.file = file;
        }
    }

    static final class Index {
        private final Map<String, List<Row>> byId = new HashMap<>();
        private final Map<String, List<Row>> byNumberName = new HashMap<>();

        void add(Row row) {
            if (!row.id.isEmpty()) byId.computeIfAbsent(row.id, k -> new ArrayList<>()).add(row);
            if (!row.number.isEmpty() && !row.name.isEmpty()) {
                byNumberName.computeIfAbsent(row.number + '\0' + row.name, k -> new ArrayList<>()).add(row);
            }
        }

        String lookup(String canonicalId, String number, String name) {
            String wantedId = canonicalId == null ? "" : canonicalId.trim();
            String wantedNumber = normalizeNumber(number);
            String wantedName = normalizeName(name);
            Row hit = null;
            List<Row> idMatches = wantedId.isEmpty() ? null : byId.get(wantedId);
            if (idMatches != null) for (Row row : idMatches) {
                if (!wantedName.isEmpty() && !wantedName.equals(row.name)) continue;
                if (hit != null && hit != row) return "";
                hit = row;
            }
            List<Row> numberMatches = wantedNumber.isEmpty() || wantedName.isEmpty() ? null
                : byNumberName.get(wantedNumber + '\0' + wantedName);
            if (numberMatches != null) for (Row row : numberMatches) {
                // The same physical manifest row may satisfy both lookup paths.
                if (hit != null && hit != row) return "";
                hit = row;
            }
            return hit == null ? "" : hit.file;
        }
    }

    interface Loader { Index load(File manifest) throws Exception; }
    private static final class Entry {
        final long modified, length;
        final Index index;
        Entry(long modified, long length, Index index) {
            this.modified = modified; this.length = length; this.index = index;
        }
    }
    private final LinkedHashMap<String, Entry> cache = new LinkedHashMap<>(16, 0.75f, true);

    synchronized Index get(String setKey, File manifest, Loader loader) throws Exception {
        if (!manifest.isFile()) { cache.remove(setKey); return null; }
        long modified = manifest.lastModified(), length = manifest.length();
        Entry hit = cache.get(setKey);
        if (hit != null && hit.modified == modified && hit.length == length) return hit.index;
        cache.remove(setKey);
        Index index = loader.load(manifest);
        if (index == null) return null;
        cache.put(setKey, new Entry(modified, length, index));
        if (cache.size() > LIMIT) cache.remove(cache.keySet().iterator().next());
        return index;
    }

    synchronized void invalidate(String setKey) { cache.remove(setKey); }
    synchronized void clear() { cache.clear(); }
}
