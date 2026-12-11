/** SEO texts for the Moroccan market (FR / AR / EN). Admin values (SEO tab, product SEO fields) always win. */
type L='fr'|'ar'|'en'
export const siteUrl=()=>(process.env.NEXT_PUBLIC_SITE_URL??'https://mipsstore.com').replace(/\/$/,'')
export const homeSeo={
  title:{fr:'Sabot homme premium au Maroc — Livraison gratuite | MIPS STORE',ar:'صابو رجالي مريح بالمغرب — توصيل مجاني والدفع عند الاستلام | MIPS STORE',en:'Premium men’s clogs in Morocco — Free delivery | MIPS STORE'},
  description:{fr:'Sabots homme en suède et liège, cousus tout autour et confortables au quotidien. 5 coloris, livraison gratuite partout au Maroc et paiement à la livraison.',
    ar:'صابو رجالي من الجلد السويدي والفلين، مخيط بالكامل ومريح طوال اليوم. 5 ألوان، توصيل مجاني لكل مدن المغرب والدفع عند الاستلام.',
    en:'Men’s suede and cork clogs, stitched all around and comfortable every day. 5 colours, free delivery across Morocco and cash on delivery.'},
  keywords:['sabot homme Maroc','sabot premium Maroc','sabot confortable homme','sabot livraison gratuite Maroc','chaussures homme Maroc','صابو رجالي المغرب','صابو مريح للرجال','صابو رجالي توصيل مجاني'],
}
export function productSeo(lang:L,colour:string,price?:number){
  const p=price?` ${price} MAD`:''
  return {
    title:{fr:`Sabot homme ${colour} en suède et liège${p} | MIPS STORE Maroc`,ar:`صابو رجالي ${colour} من الجلد السويدي والفلين${p} | MIPS STORE`,en:`Men’s ${colour} suede & cork clog${p} | MIPS STORE Morocco`}[lang],
    description:{fr:`Sabot homme ${colour} cousu tout autour, semelle en liège confortable. Livraison gratuite partout au Maroc, paiement à la livraison et échange de pointure.`,
      ar:`صابو رجالي ${colour} مخيط بالكامل بنعل من الفلين مريح. توصيل مجاني لكل المغرب، الدفع عند الاستلام واستبدال المقاس.`,
      en:`Men’s ${colour} clog stitched all around with a comfortable cork footbed. Free delivery across Morocco, cash on delivery and size exchange.`}[lang],
  }
}
export const ogLocale={fr:'fr_MA',ar:'ar_MA',en:'en_US'} as const
export function languages(path:string){return {fr:'/fr'+path,ar:'/ar'+path,en:'/en'+path,'x-default':'/fr'+path}}
