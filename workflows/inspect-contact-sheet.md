# Workflow: Inspect Contact Sheet

Reference: [../references/quality-control.md](../references/quality-control.md).

## Steps
1. Run:
   ```bash
   npx tsx scripts/generate-contact-sheet.ts renders/preview.mp4 reports/contact-sheet.png
   ```
2. Verify the script's black-frame check reports no unintended black segments (`> 0.1s`).
3. Open and visually inspect every tile in `reports/contact-sheet.png`.
4. Check specifically:
   - Character framing & headroom across every cut.
   - Feet grounded on floor (no floating/sinking).
   - Face readability & consistent outfits/accessories.
   - No Z-fighting, missing textures, or wall clipping.
   - Caption safe-zone placement.
5. Log any defects with exact frame number / shot ID and jump to [fix-visual-defects.md](./fix-visual-defects.md).
