'use client'
import {useEffect,useState} from 'react'
import {useRouter} from 'next/navigation'
import {loadCart,storeCart} from '@/lib/browser-cart'
import {readFavorites,subscribeFavorites,writeFavorites} from '@/lib/favorites-client'
import {track} from '@/lib/tracking-shared'
import {syncFavorites,writeWishlist} from './customer-actions'

type Lang='fr'|'ar'|'en'
type L={fr:string;ar:string;en:string}
export type FavoriteProduct={slug:string;colorKey:string;name:L;title:L;hex:string;price:number;compareAt:number;thumb:string;hover?:string;
  sizes:{size:string;sku:string;stock:number;price:number}[]}

const t={
  title:{fr:'Mes favoris',ar:'المفضلة',en:'My favourites'},
  empty:{fr:'Aucun favori pour le moment. Touchez ♡ sur un modèle pour le retrouver ici.',ar:'لا توجد منتجات في المفضلة بعد. اضغط ♡ على أي موديل لتجده هنا.',en:'No favourites yet. Tap ♡ on a model to keep it here.'},
  discover:{fr:'Découvrir la collection',ar:'اكتشف التشكيلة',en:'Discover the collection'},
  size:{fr:'Pointure',ar:'المقاس',en:'Size'},choose:{fr:'Choisir',ar:'اختر',en:'Choose'},
  add:{fr:'Ajouter au panier',ar:'أضف إلى السلة',en:'Add to cart'},order:{fr:'Commander maintenant',ar:'اطلب الآن',en:'Order now'},
  remove:{fr:'Supprimer des favoris',ar:'حذف من المفضلة',en:'Remove from favourites'},
  added:{fr:'Ajouté au panier',ar:'أُضيف إلى السلة',en:'Added to cart'},checkout:{fr:'Voir le panier',ar:'عرض السلة',en:'View cart'},
  inStock:{fr:'En stock',ar:'متوفر',en:'In stock'},low:(n:number)=>({fr:`Plus que ${n} paire(s)`,ar:`بقي ${n} فقط`,en:`Only ${n} left`}),out:{fr:'Rupture de stock',ar:'نفد المخزون',en:'Out of stock'},
  colors:{fr:'Couleurs disponibles',ar:'الألوان المتوفرة',en:'Available colours'},sizes:{fr:'Pointures disponibles',ar:'المقاسات المتوفرة',en:'Available sizes'},
  needSize:{fr:'Choisissez une pointure.',ar:'اختر المقاس.',en:'Choose a size.'},
  synced:{fr:'Synchronisés avec votre compte',ar:'متزامنة مع حسابك',en:'Synced with your account'},
}

export function FavoritesView({lang,products,signedIn,initial=[]}:{lang:Lang;products:FavoriteProduct[];signedIn:boolean;initial?:string[]}){
  const [favorites,setFavorites]=useState<string[]>(initial)
  const [sizes,setSizes]=useState<Record<string,string>>({})
  const [notice,setNotice]=useState<Record<string,string>>({})
  const [synced,setSynced]=useState(false)
  const router=useRouter()
  useEffect(()=>{
    let active=true
    const refresh=()=>setFavorites(previous=>[...new Set([...readFavorites(),...previous])])
    queueMicrotask(()=>{if(active)refresh()})
    if(signedIn)syncFavorites(readFavorites()).then(saved=>{
      if(!active||!saved)return
      const merged=[...new Set([...readFavorites(),...saved])]
      writeFavorites(merged);setFavorites(merged);setSynced(true)
    }).catch(()=>{})
    const stop=subscribeFavorites(()=>setFavorites(readFavorites()))
    return ()=>{active=false;stop()}
  // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  },[])

  const list=products.filter(product=>favorites.includes(product.slug))
  const remove=async(slug:string)=>{
    const next=favorites.filter(value=>value!==slug)
    setFavorites(next);writeFavorites(next)
    if(signedIn){try{await writeWishlist(slug,false)}catch{}}
  }
  const pick=(product:FavoriteProduct)=>{
    const size=sizes[product.slug]??(product.sizes.filter(entry=>entry.stock>0).length===1?product.sizes.find(entry=>entry.stock>0)?.size:undefined)
    const variant=product.sizes.find(entry=>entry.size===size&&entry.stock>0)
    if(!variant){setNotice(previous=>({...previous,[product.slug]:t.needSize[lang]}));return null}
    return variant
  }
  const addToCart=(product:FavoriteProduct)=>{
    const variant=pick(product);if(!variant)return
    const lines=loadCart(),existing=lines.find(line=>line.sku===variant.sku)
    const next=existing?lines.map(line=>line.sku===variant.sku?{...line,qty:Math.min(10,Math.min(variant.stock,line.qty+1))}:line):[...lines,{sku:variant.sku,qty:1}]
    storeCart(next)
    track('AddToCart',{value:variant.price,items:[{id:variant.sku,quantity:1,price:variant.price,name:product.title.fr+' '+product.slug}]})
    setNotice(previous=>({...previous,[product.slug]:'added'}))
  }
  const orderNow=(product:FavoriteProduct)=>{
    const variant=pick(product);if(!variant)return
    try{sessionStorage.setItem('mips-studio-direct',JSON.stringify([{colorKey:product.colorKey,size:variant.size,quantity:1}]))}catch{}
    router.push('/'+lang+'/checkout?direct=1')
  }

  if(!list.length)return <div className="acct-empty" data-testid="favorites-empty">
    <span aria-hidden="true" style={{fontSize:32}}>♡</span><p>{t.empty[lang]}</p>
    <a className="acct-button" href={'/'+lang+'#catalog-section'}>{t.discover[lang]}</a>
  </div>

  return <div style={{display:'grid',gap:12}}>
    {signedIn&&synced&&<small style={{color:'#6E655A'}}>✓ {t.synced[lang]}</small>}
    <ul className="fav-grid" data-testid="favorites-list">
      {list.map(product=>{
        const stock=product.sizes.reduce((sum,entry)=>sum+entry.stock,0)
        const available=product.sizes.filter(entry=>entry.stock>0)
        const href='/'+lang+'/product/'+product.slug
        // The colour is shown on its own line just below, so the title is the product name only.
        const label=product.title[lang]
        return <li key={product.slug} className="fav-card" data-testid={'favorite-'+product.slug}>
          <a href={href} className="fav-media" tabIndex={-1} aria-hidden="true">
            <img src={product.thumb} alt="" width={800} height={800} loading="lazy"/>
            {product.hover&&<img src={product.hover} alt="" aria-hidden="true" width={800} height={800} loading="lazy" className="fav-hover"/>}
          </a>
          <button type="button" className="fav-remove" aria-label={t.remove[lang]} title={t.remove[lang]} onClick={()=>void remove(product.slug)}>✕</button>
          <div className="fav-body">
            <a href={href} className="fav-title">{label}</a>
            <span className="fav-colour"><span style={{background:product.hex}} aria-hidden="true"/>{product.name[lang]}</span>
            <span className="fav-price">{product.compareAt>product.price&&<s>{product.compareAt} MAD</s>}<b>{product.price} MAD</b></span>
            <span className={'fav-stock '+(stock===0?'out':stock<=3?'low':'')}>{stock===0?t.out[lang]:stock<=3?t.low(stock)[lang]:t.inStock[lang]}</span>
            <label className="fav-size">{t.size[lang]}
              <select value={sizes[product.slug]??''} onChange={event=>{setSizes(previous=>({...previous,[product.slug]:event.target.value}));setNotice(previous=>({...previous,[product.slug]:''}))}} disabled={!available.length}>
                <option value="">{t.choose[lang]}</option>
                {product.sizes.map(entry=><option key={entry.size} value={entry.size} disabled={entry.stock<=0}>{entry.size}{entry.stock<=0?' — '+t.out[lang]:''}</option>)}
              </select>
            </label>
            <small className="fav-sizes" aria-label={t.sizes[lang]}>{t.sizes[lang]} : {available.map(entry=>entry.size).join(' · ')||'—'}</small>
            <div className="fav-actions">
              <button type="button" className="acct-button" disabled={!available.length} onClick={()=>addToCart(product)}>{t.add[lang]}</button>
              <button type="button" className="acct-button secondary" disabled={!available.length} onClick={()=>orderNow(product)}>{t.order[lang]}</button>
            </div>
            {notice[product.slug]==='added'?<p role="status" className="fav-note ok">✓ {t.added[lang]} · <a href={'/'+lang+'/checkout'}>{t.checkout[lang]}</a></p>
              :notice[product.slug]?<p role="alert" className="fav-note">{notice[product.slug]}</p>:null}
          </div>
        </li>
      })}
    </ul>
    <div className="fav-colours"><small>{t.colors[lang]} :</small>{products.map(product=><a key={product.slug} href={'/'+lang+'/product/'+product.slug} title={product.name[lang]}><span style={{background:product.hex}} aria-hidden="true"/>{product.name[lang]}</a>)}</div>
  </div>
}
