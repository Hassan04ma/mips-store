import type {ColorKey,ProductConfig} from './shared/commerce'

export const colorSlugs:Record<ColorKey,string>={black:'noir',brown:'marron',grey:'gris',olive:'olive',beige:'beige'}

export function studioColor(slug:string){
  return (Object.keys(colorSlugs) as ColorKey[]).find(color=>colorSlugs[color]===slug||color===slug)
}

export function studioVariant(product:ProductConfig,color:ColorKey,size:string){
  return product.colors.find(item=>item.key===color)?.variants?.[size]
}

export function studioPrice(product:ProductConfig,color:ColorKey,size?:string){
  const variants=product.colors.find(item=>item.key===color)?.variants
  return (size?variants?.[size]:Object.values(variants??{}).sort((a,b)=>a.price-b.price)[0])?.price??product.priceMad
}
