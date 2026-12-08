import {orderLabel} from '@/lib/orders'
import {refinements} from '@/lib/refinement'
import Link from 'next/link'
import {cookies} from 'next/headers'
import {accountAuth,accountChange} from './customer-actions'
import {session} from '@/lib/db'
import {money,tr,words,type Lang,type Product} from '@/lib/content'
import {labels} from '@/lib/experience'

export async function Account({lang,query,products}:{lang:Lang;query:Record<string,string|undefined>;products:Product[]}){
  const client=await session(), url='/'+lang+'/account'
  const verified=client?await client.auth.getUser():null
  const user=verified?.data.user
  const change=accountChange.bind(null,lang)
  const authMode=query.mode==='register'?'register':query.mode==='recover'?'recover':'login'
  const message=<>{query.error&&<p role="alert">{words.error[lang]}</p>}{query.sent&&<p role="status">{labels.checkMail[lang]}</p>}{query.saved&&<p role="status">{labels.saved[lang]}</p>}</>
  if(!client||!user)return <div className="account-layout"><form className="panel stack" action={accountAuth.bind(null,lang,authMode)}>
    <h2>{labels[authMode][lang]}</h2>{message}
    <label>Email<input name="email" type="email" maxLength={254} autoComplete="email" required/></label>
    {authMode!=='recover'&&<label>{labels.password[lang]}<input name="password" type="password" minLength={12} maxLength={128} autoComplete={authMode==='register'?'new-password':'current-password'} required/></label>}
    <button className="button" disabled={!client}>{labels[authMode][lang]}</button>
    <div className="account-links">{(['login','register','recover'] as const).filter(v=>v!==authMode).map(v=><Link key={v} href={url+'?mode='+v}>{labels[v][lang]}</Link>)}</div>
  </form></div>
  const jar=await cookies()
  if(jar.get('mips-recovery')?.value===user.id)return <form className="panel stack" action={change}>
    {message}<input type="hidden" name="action" value="password"/>
    <label>{labels.password[lang]}<input name="password" type="password" minLength={12} maxLength={128} autoComplete="new-password" required/></label><button className="button">{words.save[lang]}</button>
  </form>
  const [profile,addresses,orders,wishes]=await Promise.all([
    client.from('customer_profiles').select('name,phone').eq('user_id',user.id).maybeSingle(),
    client.from('customer_addresses').select('id,city,address').eq('user_id',user.id).order('id').limit(50),
    client.from('orders').select('id,status,total,created_at').eq('customer_id',user.id).order('created_at',{ascending:false}).limit(50),
    client.from('customer_wishlist').select('product').eq('user_id',user.id).limit(100)
  ])
  return <div className="stack">
    <form action={change}><button className="button secondary" name="action" value="logout">{labels.logout[lang]}</button></form>
    {message}{[profile,addresses,orders,wishes].some(x=>x.error)&&<p role="alert">{words.error[lang]}</p>}
    <div className="admin-grid">
      <form className="panel stack" action={change}><h2>{labels.profile[lang]}</h2><p>{user.email}</p>
        <label>{words.name[lang]}<input name="name" autoComplete="name" defaultValue={profile.data?.name} maxLength={120}/></label>
        <label>{words.phone[lang]}<input name="phone" type="tel" autoComplete="tel" defaultValue={profile.data?.phone} maxLength={25}/></label>
        <button className="button" name="action" value="profile">{words.save[lang]}</button>
      </form>
      <section className="panel stack"><h2>{labels.addresses[lang]}</h2>
        {addresses.data?.map(a=><form className="basket-row" key={a.id} action={change}><input type="hidden" name="id" value={a.id}/><span>{a.address} · {a.city}</span><button name="action" value="remove-address">{words.remove[lang]}</button></form>)}
        <form className="stack" action={change}>
          <label>{words.city[lang]}<input name="city" required minLength={2} maxLength={80} autoComplete="address-level2"/></label>
          <label>{words.address[lang]}<input name="address" required minLength={5} maxLength={240} autoComplete="street-address"/></label>
          <button className="button" name="action" value="address">{words.save[lang]}</button>
        </form>
      </section>
      <section className="panel stack"><h2>{labels.orders[lang]}</h2>
        {orders.data?.length?orders.data.map(o=><div className="basket-row" key={o.id}>
          <time>{new Date(o.created_at).toLocaleDateString(lang)}</time><bdi>{o.id}</bdi>
          <strong>{money(o.total,lang)}</strong><span>{orderLabel(o.status)[lang]}</span>{o.status==='new'&&<form action={change}><input type="hidden" name="id" value={o.id}/><button name="action" value="cancel-order">{tr('Annuler','إلغاء الطلب','Cancel order')[lang]}</button></form>}</div>):<p>{words.empty[lang]}</p>}
        <Link href={'/'+lang+'/tracking'}>{words.track[lang]}</Link>
      </section>
      <section className="panel stack"><h2>{labels.wishlist[lang]}</h2>
        {wishes.data?.map(w=><form className="basket-row" key={w.product} action={change}><input type="hidden" name="product" value={w.product}/><Link href={'/'+lang+'/product/'+w.product}>{products.find(p=>p.slug===w.product)?.title[lang]??w.product}</Link><button name="action" value="remove-wish">{words.remove[lang]}</button></form>)}
        <Link href={'/'+lang+'/wishlist'}>{labels.localWishlist[lang]}</Link>
      </section>
    </div>
    {query.review&&products.some(p=>p.slug===query.review)&&<form className="panel stack" action={change}>
      <h2>{labels.reviews[lang]}</h2><input type="hidden" name="product" value={query.review}/>
      <label>{labels.rating[lang]}<input name="rating" type="number" min={1} max={5} defaultValue={5} required/></label>
      <label>{refinements.reviewPhoto[lang]} · 700 KB<input type="file" name="photo" accept="image/jpeg,image/png,image/webp"/></label>
      <label>{labels.review[lang]}<textarea name="body" minLength={3} maxLength={800} required/></label>
      <p>{tr('Réservé aux commandes livrées.','خاص بالطلبات المسلّمة.','Available for delivered orders.')[lang]}</p>
      <button className="button" name="action" value="review">{words.save[lang]}</button>
    </form>}
  </div>
}
