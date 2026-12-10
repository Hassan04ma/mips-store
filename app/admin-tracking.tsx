import {tr,type Lang} from '@/lib/content'
import {service,type staff} from '@/lib/db'
import {emptyTracking,toPublic,type TrackingRow} from '@/lib/tracking'
import {trackingPatterns} from '@/lib/tracking-shared'
import {deleteTracking,saveTracking,testTracking} from './tracking-actions'

type Client=NonNullable<Awaited<ReturnType<typeof staff>>>['client']
const t={
  intro:tr('Saisissez vos identifiants de suivi. Les modifications s’appliquent à la boutique dès l’enregistrement, sans toucher au code.',
    'أدخل معرّفات التتبع. تُطبَّق التغييرات على المتجر فور الحفظ دون أي تعديل في الكود.',
    'Enter your tracking IDs. Changes apply to the store as soon as you save, with no code changes.'),
  active:tr('Actif','مفعّل','Active'),off:tr('Désactivé','معطّل','Off'),missing:tr('Non configuré','غير مُعد','Not configured'),invalid:tr('Identifiant invalide','معرّف غير صالح','Invalid ID'),
  ready:tr('Prêt (activez-le)','جاهز (فعّله)','Ready (enable it)'),
  enable:tr('Activer','تفعيل','Enable'),
  pixel:tr('Meta Pixel ID','معرّف Meta Pixel','Meta Pixel ID'),
  capi:tr('API Conversions Meta','واجهة Conversions API من Meta','Meta Conversions API'),
  token:tr('Jeton d’accès (Access Token)','رمز الوصول (Access Token)','Access token'),
  tokenSaved:tr('Jeton enregistré, chiffré côté serveur, se terminant par','الرمز محفوظ ومشفّر على الخادم وينتهي بـ','Token saved, encrypted on the server, ending in'),
  tokenNone:tr('Aucun jeton enregistré.','لا يوجد رمز محفوظ.','No token saved.'),
  tokenHelp:tr('Laissez vide pour conserver le jeton actuel. Il n’est jamais affiché ni envoyé au navigateur.','اتركه فارغاً للاحتفاظ بالرمز الحالي. لا يُعرض أبداً ولا يُرسل إلى المتصفح.','Leave empty to keep the current token. It is never displayed or sent to the browser.'),
  removeToken:tr('Supprimer le jeton enregistré','حذف الرمز المحفوظ','Remove the saved token'),
  testCode:tr('Code d’événement test (optionnel)','رمز حدث الاختبار (اختياري)','Test event code (optional)'),
  testHelp:tr('Depuis Events Manager → Événements test. Videz-le après vos tests.','من Events Manager ← أحداث الاختبار. احذفه بعد الاختبار.','From Events Manager → Test events. Clear it once testing is done.'),
  tiktok:tr('TikTok Pixel ID','معرّف TikTok Pixel','TikTok Pixel ID'),
  ga4:tr('Google Analytics 4 (ID de mesure)','Google Analytics 4 (معرّف القياس)','Google Analytics 4 Measurement ID'),
  gtm:tr('Google Tag Manager (ID du conteneur)','Google Tag Manager (معرّف الحاوية)','Google Tag Manager container ID'),
  privacy:tr('Confidentialité','الخصوصية','Privacy'),
  consent:tr('Demander le consentement des visiteurs avant de charger les pixels (recommandé)','طلب موافقة الزوار قبل تحميل أدوات التتبع (موصى به)','Ask visitors for consent before loading pixels (recommended)'),
  matching:tr('Correspondance avancée : envoyer à Meta le téléphone et la ville hachés (SHA-256) des commandes, uniquement avec consentement','المطابقة المتقدمة: إرسال الهاتف والمدينة مشفّرين (SHA-256) إلى Meta، فقط بموافقة الزبون','Advanced matching: send hashed (SHA-256) phone and city of orders to Meta, only with consent'),
  save:tr('Enregistrer','حفظ','Save'),
  testing:tr('Test et vérification','الاختبار والتحقق','Testing and verification'),
  testBtn:tr('Tester la connexion Meta','اختبار الاتصال بـ Meta','Test Meta connection'),
  lastTest:tr('Dernier test','آخر اختبار','Last test'),
  debug:tr('Ouvrez la boutique avec ce lien pour afficher chaque événement dans la console du navigateur (F12) :','افتح المتجر بهذا الرابط لعرض كل حدث في وحدة تحكم المتصفح (F12):','Open the store with this link to log every event in the browser console (F12):'),
  helper:tr('Vérifiez aussi avec l’extension Meta Pixel Helper et Events Manager → Événements test.','تحقق أيضاً بإضافة Meta Pixel Helper و Events Manager ← أحداث الاختبار.','Also check with the Meta Pixel Helper extension and Events Manager → Test events.'),
  events:tr('Événements envoyés : PageView, ViewContent, Search, AddToCart, InitiateCheckout et Purchase (après création réelle de la commande, une seule fois, en MAD).',
    'الأحداث المرسلة: PageView و ViewContent و Search و AddToCart و InitiateCheckout و Purchase (بعد إنشاء الطلب فعلياً، مرة واحدة، بالدرهم).',
    'Events sent: PageView, ViewContent, Search, AddToCart, InitiateCheckout and Purchase (after the order is really created, once, in MAD).'),
  danger:tr('Supprimer la configuration','حذف الإعدادات','Delete configuration'),
  dangerHelp:tr('Efface tous les identifiants et le jeton, et désactive le suivi.','يمسح جميع المعرّفات والرمز ويوقف التتبع.','Clears every ID and the token, and turns tracking off.'),
  confirm:tr('Je confirme la suppression','أؤكد الحذف','I confirm the deletion'),
  migration:tr('La table de suivi n’existe pas encore : appliquez la migration 20261210200000_marketing_tracking.sql dans Supabase.','جدول التتبع غير موجود بعد: طبّق ملف 20261210200000_marketing_tracking.sql في Supabase.','The tracking table does not exist yet: apply migration 20261210200000_marketing_tracking.sql in Supabase.'),
  storefront:tr('État sur la boutique','الحالة في المتجر','Storefront status'),
  ok:tr('Réussi','ناجح','Passed'),ko:tr('Échec','فشل','Failed'),
}

function Status({lang,id,enabled,pattern}:{lang:Lang;id:string|null;enabled:boolean;pattern:RegExp}){
  const [label,cls]=!id?[t.missing,'status-new']:!pattern.test(id)?[t.invalid,'status-cancelled']:enabled?[t.active,'status-delivered']:[t.ready,'status-confirmed']
  return <span className={'admin-status '+cls}>{label[lang]}</span>
}

const field={display:'grid',gap:6} as const
const card={display:'grid',gap:14,padding:20,border:'1px solid #e7e5e4',borderRadius:16,background:'white'} as const
const head={display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap'} as const
const hint={margin:0,fontSize:13,color:'#78716c'} as const
const check={display:'flex',alignItems:'center',gap:8} as const

export async function TrackingSettings({lang,client}:{lang:Lang;client:Client}){
  const [settings,secret]=await Promise.all([
    client.from('marketing_tracking').select('*').eq('id',true).maybeSingle(),
    service()?.from('marketing_secrets').select('hint,updated_at').eq('name','meta_capi_token').maybeSingle(),
  ])
  if(settings.error)return <p className="admin-alert error" role="alert">{['42P01','PGRST205'].includes(settings.error.code??'')?t.migration[lang]:settings.error.message}</p>
  const row:TrackingRow={...emptyTracking,...settings.data}
  const hasToken=Boolean(secret?.data)
  const live=toPublic(row,hasToken)
  const site=(process.env.NEXT_PUBLIC_SITE_URL??'https://mipsstore.com').replace(/\/$/,'')
  const save=saveTracking.bind(null,lang)
  return <div className="stack" style={{display:'grid',gap:20}}>
    <p style={{margin:0}}>{t.intro[lang]}</p>
    <section style={card} aria-label={t.storefront[lang]}>
      <h2 style={{margin:0,fontSize:18}}>{t.storefront[lang]}</h2>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(170px,1fr))',gap:10}}>
        {[['Meta Pixel',live.metaPixelId],['Conversions API',live.capi?'on':null],['TikTok',live.tiktokPixelId],['GA4',live.ga4Id],['GTM',live.gtmId]].map(([name,value])=>
          <div key={name} style={{display:'grid',gap:4,padding:12,borderRadius:12,background:'#fafaf9',border:'1px solid #f0eeeb'}}>
            <b>{name}</b><span className={'admin-status '+(value?'status-delivered':'status-new')}>{(value?t.active:t.off)[lang]}</span>
          </div>)}
      </div>
    </section>

    <form action={save} style={{display:'grid',gap:20}}>
      <section style={card}>
        <div style={head}><h2 style={{margin:0,fontSize:18}}>Meta (Facebook / Instagram)</h2><Status lang={lang} id={row.meta_pixel_id} enabled={row.meta_enabled} pattern={trackingPatterns.meta_pixel_id}/></div>
        <label style={field}>{t.pixel[lang]}<input name="meta_pixel_id" inputMode="numeric" dir="ltr" defaultValue={row.meta_pixel_id??''} pattern="[0-9]{10,20}" placeholder="123456789012345" autoComplete="off"/></label>
        <label style={check}><input type="checkbox" name="meta_enabled" defaultChecked={row.meta_enabled}/>{t.enable[lang]} Meta Pixel</label>
        <fieldset style={{...card,background:'#fafaf9'}}>
          <legend style={{fontWeight:700}}>{t.capi[lang]}</legend>
          <div style={head}><span>{hasToken?t.tokenSaved[lang]+' ••••'+(secret?.data?.hint??''):t.tokenNone[lang]}</span><span className={'admin-status '+(live.capi?'status-delivered':'status-new')}>{(live.capi?t.active:t.off)[lang]}</span></div>
          <label style={check}><input type="checkbox" name="meta_capi_enabled" defaultChecked={row.meta_capi_enabled}/>{t.enable[lang]} Conversions API</label>
          <label style={field}>{t.token[lang]}<input name="meta_capi_token" type="password" dir="ltr" autoComplete="new-password" placeholder="EAAB…" minLength={20} maxLength={1024}/></label>
          <p style={hint}>{t.tokenHelp[lang]}</p>
          {hasToken&&<label style={check}><input type="checkbox" name="remove_token"/>{t.removeToken[lang]}</label>}
          <label style={field}>{t.testCode[lang]}<input name="meta_test_event_code" dir="ltr" defaultValue={row.meta_test_event_code??''} placeholder="TEST12345" autoComplete="off"/></label>
          <p style={hint}>{t.testHelp[lang]}</p>
        </fieldset>
      </section>

      <section style={card}>
        <div style={head}><h2 style={{margin:0,fontSize:18}}>TikTok</h2><Status lang={lang} id={row.tiktok_pixel_id} enabled={row.tiktok_enabled} pattern={trackingPatterns.tiktok_pixel_id}/></div>
        <label style={field}>{t.tiktok[lang]}<input name="tiktok_pixel_id" dir="ltr" defaultValue={row.tiktok_pixel_id??''} placeholder="C1ABCDEFGHIJKLMNOPQR" autoComplete="off"/></label>
        <label style={check}><input type="checkbox" name="tiktok_enabled" defaultChecked={row.tiktok_enabled}/>{t.enable[lang]} TikTok Pixel</label>
      </section>

      <section style={card}>
        <div style={head}><h2 style={{margin:0,fontSize:18}}>Google</h2></div>
        <div style={head}><label style={{...field,flex:1}}>{t.ga4[lang]}<input name="ga4_measurement_id" dir="ltr" defaultValue={row.ga4_measurement_id??''} placeholder="G-XXXXXXXXXX" autoComplete="off"/></label><Status lang={lang} id={row.ga4_measurement_id} enabled={row.ga4_enabled} pattern={trackingPatterns.ga4_measurement_id}/></div>
        <label style={check}><input type="checkbox" name="ga4_enabled" defaultChecked={row.ga4_enabled}/>{t.enable[lang]} Google Analytics 4</label>
        <div style={head}><label style={{...field,flex:1}}>{t.gtm[lang]}<input name="gtm_container_id" dir="ltr" defaultValue={row.gtm_container_id??''} placeholder="GTM-XXXXXXX" autoComplete="off"/></label><Status lang={lang} id={row.gtm_container_id} enabled={row.gtm_enabled} pattern={trackingPatterns.gtm_container_id}/></div>
        <label style={check}><input type="checkbox" name="gtm_enabled" defaultChecked={row.gtm_enabled}/>{t.enable[lang]} Google Tag Manager</label>
      </section>

      <section style={card}>
        <h2 style={{margin:0,fontSize:18}}>{t.privacy[lang]}</h2>
        <label style={check}><input type="checkbox" name="consent_required" defaultChecked={row.consent_required}/>{t.consent[lang]}</label>
        <label style={check}><input type="checkbox" name="advanced_matching" defaultChecked={row.advanced_matching}/>{t.matching[lang]}</label>
      </section>
      <div><button className="admin-primary-button">{t.save[lang]}</button></div>
    </form>

    <section style={card}>
      <h2 style={{margin:0,fontSize:18}}>{t.testing[lang]}</h2>
      <p style={hint}>{t.events[lang]}</p>
      <form action={testTracking.bind(null,lang)}><button className="admin-primary-button">{t.testBtn[lang]}</button></form>
      {row.last_test&&<p style={{margin:0}}><b>{t.lastTest[lang]} · {new Date(row.last_test.at).toLocaleString(lang==='ar'?'ar-MA':lang==='en'?'en-GB':'fr-FR',{timeZone:'Africa/Casablanca'})}</b> — <span className={'admin-status '+(row.last_test.ok?'status-delivered':'status-cancelled')}>{(row.last_test.ok?t.ok:t.ko)[lang]}</span> <bdi>{row.last_test.message}</bdi></p>}
      <p style={hint}>{t.debug[lang]} <a href={site+'/'+lang+'?mips_track_debug=1'} target="_blank" rel="noopener noreferrer" dir="ltr">{site}/{lang}?mips_track_debug=1</a></p>
      <p style={hint}>{t.helper[lang]}</p>
    </section>

    <details style={card}>
      <summary style={{fontWeight:700,cursor:'pointer'}}>{t.danger[lang]}</summary>
      <form action={deleteTracking.bind(null,lang)} style={{display:'grid',gap:10,marginTop:10}}>
        <p style={hint}>{t.dangerHelp[lang]}</p>
        <label style={check}><input type="checkbox" name="confirm" value="yes" required/>{t.confirm[lang]}</label>
        <div><button className="admin-logout">{t.danger[lang]}</button></div>
      </form>
    </details>
  </div>
}
