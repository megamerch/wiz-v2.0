/*
  # Fix pencarrie_colors unique constraint for upsert

  1. Changes
    - Add unique constraint on (style_code, color_code) to pencarrie_colors
    - This allows the sync edge function to upsert colors by style_code + color_code
    - The old constraint on (product_id, color_code) remains but the new one is needed for upserts
      where product_id may not yet be known

  2. Important Notes
    - The edge function upserts with onConflict: "style_code,color_code"
    - Without this constraint, all upserts fail
*/

CREATE UNIQUE INDEX IF NOT EXISTS pencarrie_colors_style_code_color_code_key
  ON pencarrie_colors (style_code, color_code);
