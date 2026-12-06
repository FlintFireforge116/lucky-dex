# LuckyDex 0.69.1030 — final XY promo families

Eight final prints: XY166 M Gengar-EX; XY198/198a M Camerupt-EX; XY199 Camerupt Spirit Link; XY200/200a M Sharpedo-EX; XY201 Sharpedo Spirit Link; XY211 Lucario Spirit Link. These use genuine historical EX dependencies from generated XY3/XY4/XY5, not synthetic player cards. The source checkout with placeholder catalogues remains at 208/216; completed generated catalogues must pass 216/216 in the dedicated Gradle audit. All promos stay mixed-only.

Hollow Geist uses normal poison and confusion effects. Magma Eruption offers the optional mill of up to three physical cards from both decks; it counts basic and special Energy actually discarded, respecting deck protection and not inventing Energy Zone discards. Torpedo Dive uses the shared bench damage pipeline and each target's live retreat cost, including reductions and protection. Matching Spirit Links reuse the existing evolution exemption.

Printed rules checked against https://limitlesstcg.com/cards/xyp/166, https://limitlesstcg.com/cards/xyp/198 and https://limitlesstcg.com/cards/xyp/200. Offline test fixtures are restricted to an isolated test process; APK validation requires real generated catalogues. Local network unavailable for pinned source downloads. Full generated catalogue, artwork and APK verification remain CI/device checks.
