# SWSH promo cross-set metadata hotfix

CI 1037 run 47685961437 failed in auditMcDonaldsForApk on strict attack equality. McDonald’s mcd24-9 Umbreon and mcd24-14 Rayquaza lacked explicit vstarPower:false on their four regular attacks; their newly playable SWSH129 and SWSH029 origins have this flag. Align only these four flags. No attack effect or gameplay changes, no relaxed assertions. Include McDonald’s regression suites in the promo full preparation command.
