# Skill Hack and Apex Dragon — v0.69.1192

EX Power Keepers Shiftry ex (EX16-97) printed text in source explicitly waives only the copied attack Energy symbol cost. Skill Hack previously resolved damage in a bespoke post-attack handler with no nested choices passed. Newly declared attacks reveal the opponent hand through the normal observation hook, select a physical donor without consuming it, pass nested attack/payment/target choices to the shared attack path, and revalidate donor UID. Staged Max Burst payment and shared GX usage are verified. Old saved pending handlers remain. Nested/recursive copied donors are deliberately outside the migrated scope (the new choice menu excludes direct copyAttack and selected bespoke copy rules), and copying Skill Hack itself from another attack is not migrated in this pass.

Both Silver Tempest Regidrago VSTAR prints already pass the new Apex Dragon tests for own symbol cost, own Dragon discard source, source conservation and partial typed discards. No gameplay changes to Apex Dragon.

Identical suite 30/44 baseline, 44/44 corrected. Additional historical 565/565. Full generated catalogue, APK and device acceptance pending.

Final validation: 3,085/3,085 local release gate (2,890 focused + 195 historical), clean exit. Diagnostic 20,022 records, 38 flags, zero exceptions.
