/** Large photos converted to WebP (originals kept in public/assets). Applied to image URLs saved in the admin. */
const optimized:Record<string,string>={
  '/assets/hero.jpg':'/assets/hero.webp',
  '/assets/editorial/editorial-stitch-closeup.jpg':'/assets/editorial/editorial-stitch-closeup.webp',
  '/assets/editorial/slider-wearing-beige.jpg':'/assets/editorial/slider-wearing-beige.webp',
  '/assets/editorial/slider-wearing-black.jpg':'/assets/editorial/slider-wearing-black.webp',
  '/assets/editorial/slider-wearing-olive.jpg':'/assets/editorial/slider-wearing-olive.webp',
  '/assets/editorial/hero-duo-architectural.jpg':'/assets/editorial/hero-duo-architectural.webp',
  '/assets/aistudio/Sabot_mule_en_daim_beige_textur__aa9dc41b.png':'/assets/aistudio/Sabot_mule_en_daim_beige_textur__aa9dc41b.webp',
  '/assets/aistudio/Sabot_gris_en_su_de_Birkenstock_dda4a0a4.png':'/assets/aistudio/Sabot_gris_en_su_de_Birkenstock_dda4a0a4.webp',
  '/assets/aistudio/Sabot_olive_en_su_de_Buckle_en_laiton_antique_9d11eb45.png':'/assets/aistudio/Sabot_olive_en_su_de_Buckle_en_laiton_antique_9d11eb45.webp',
  '/assets/aistudio/Sabot_noir_en_daim___boucle_m_tallis_e_38677ec7.png':'/assets/aistudio/Sabot_noir_en_daim___boucle_m_tallis_e_38677ec7.webp',
  '/assets/aistudio/Sabot_Birkenstock_en_daim_gris-3_bd16f0d6.png':'/assets/aistudio/Sabot_Birkenstock_en_daim_gris-3_bd16f0d6.webp',
  '/assets/aistudio/Sabot_en_daim_vert_olive__vue_studio-2_e52202d7.png':'/assets/aistudio/Sabot_en_daim_vert_olive__vue_studio-2_e52202d7.webp',
  '/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.png':'/assets/aistudio/Sabot_beige_en_studio_avec_d_tails_en_li_ge-5_45593b2b.webp',
  '/assets/aistudio/Sabot_en_daim_brun__vue_rapproch_e-4_8ac58671.png':'/assets/aistudio/Sabot_en_daim_brun__vue_rapproch_e-4_8ac58671.webp',
  '/assets/aistudio/Matte_black_suede_clog_close-up_f56a4168.png':'/assets/aistudio/Matte_black_suede_clog_close-up_f56a4168.webp',
  '/assets/aistudio/Sabot_noir_en_su_de__d_tails_en_li_ge-1_35ca87ac.png':'/assets/aistudio/Sabot_noir_en_su_de__d_tails_en_li_ge-1_35ca87ac.webp',
  '/assets/aistudio/Sabot_en_daim_brun___semelle_li_ge_30ee8a19.png':'/assets/aistudio/Sabot_en_daim_brun___semelle_li_ge_30ee8a19.webp',
  '/assets/real-studio/olive-sides.jpg':'/assets/real-studio/olive-sides.webp',
  '/assets/real-studio/brown-sides.jpg':'/assets/real-studio/brown-sides.webp',
  '/assets/real-studio/beige-sides.jpg':'/assets/real-studio/beige-sides.webp',
  '/assets/real-studio/black-sides.jpg':'/assets/real-studio/black-sides.webp',
  '/assets/real-studio/grey-sides.jpg':'/assets/real-studio/grey-sides.webp'
}
export const optimizedAsset=<T extends string|undefined|null>(url:T):T=>(url&&optimized[url]?optimized[url]:url) as T
