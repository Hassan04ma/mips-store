import type {Lang,Translation} from './content'

/** One article. French is always written; Arabic and English are published only when title and text are both filled in. */
export type BlogPost={slug:string;title:Translation;excerpt:Translation;body:Translation;image:string;image_alt:Translation;active:boolean;published_on:string}

export const blogSlug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/
/** Address of an article built from its French title. */
export const slugify=(title:string)=>title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/gi,'oe').replace(/æ/gi,'ae').toLowerCase()
  .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80).replace(/-+$/,'')

export const hasLanguage=(post:BlogPost,lang:Lang)=>Boolean(post.title[lang]?.trim()&&post.body[lang]?.trim())
export const postLanguages=(post:BlogPost)=>(['fr','ar','en'] as const).filter(lang=>hasLanguage(post,lang))
/** Today's date in Morocco, so an article scheduled for a day appears at midnight local time. */
export const today=(now=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'}).format(now)
export const isPublished=(post:BlogPost,day=today())=>post.active&&post.published_on<=day

/** Saved articles replace the built-in one with the same address; newest first. */
export function mergePosts(saved:BlogPost[],builtIn=defaultPosts){
  return [...saved,...builtIn.filter(post=>!saved.some(row=>row.slug===post.slug))]
    .sort((a,b)=>b.published_on.localeCompare(a.published_on))
}

export type Inline={text:string;href?:string}
export type Block={type:'heading'|'paragraph';content:Inline[]}|{type:'list';items:Inline[][]}
/** Links accept store paths and https addresses only; anything else stays plain text. */
export function parseInline(text:string):Inline[]{
  const parts:Inline[]=[]
  let last=0
  for(const match of text.matchAll(/\[([^\]\n]+)\]\(([^()\s]+)\)/g)){
    const [whole,label,href]=match
    if(!/^\/(?!\/)[\w\-/?=&#.%]*$/.test(href)&&!/^https:\/\/[\w.-]+(?:[/?#][^\s"'<>]*)?$/.test(href))continue
    if(match.index>last)parts.push({text:text.slice(last,match.index)})
    parts.push({text:label,href})
    last=match.index+whole.length
  }
  if(last<text.length)parts.push({text:text.slice(last)})
  return parts
}
/** Simple writing rules: "## " for a heading, "- " for a list item, an empty line between paragraphs. */
export function parseBody(body:string):Block[]{
  const blocks:Block[]=[]
  let paragraph:string[]=[],items:Inline[][]=[]
  const flush=()=>{
    if(paragraph.length)blocks.push({type:'paragraph',content:parseInline(paragraph.join(' '))})
    if(items.length)blocks.push({type:'list',items})
    paragraph=[];items=[]
  }
  for(const raw of body.replace(/\r\n?/g,'\n').split('\n')){
    const line=raw.trim()
    if(!line)flush()
    else if(line.startsWith('## ')){flush();blocks.push({type:'heading',content:parseInline(line.slice(3).trim())})}
    else if(/^[-•] /.test(line)){if(paragraph.length)flush();items.push(parseInline(line.slice(2).trim()))}
    else{if(items.length)flush();paragraph.push(line)}
  }
  flush()
  return blocks
}

/**
 * First articles, shown until the store edits or hides them in the admin.
 * Subjects and words follow Google's search suggestions for Morocco (December 2026): "sabot homme prix maroc",
 * "sabot daim homme noir/beige/kaki", "comment nettoyer daim", "pointure 42 en cm", "سابو رجالي", "تنظيف الدان".
 */
export const defaultPosts:BlogPost[]=[
  {
    slug:'sabot-homme-maroc-prix-guide',image:'/assets/blog/sabot-homme-daim-kaki-maroc.webp',active:true,published_on:'2026-12-27',
    image_alt:{fr:'Sabot homme en daim kaki porté avec un pantalon en lin au Maroc',ar:'سابو رجالي من الدان باللون الزيتوني مع سروال كتان في المغرب',en:'Men’s khaki suede clogs worn with linen trousers in Morocco'},
    title:{
      fr:'Sabot homme au Maroc : prix, pointure et guide d’achat',
      ar:'سابو رجالي في المغرب: الثمن والمقاس وكيفية الاختيار',
      en:'Men’s clogs in Morocco: price, size and buying guide',
    },
    excerpt:{
      fr:'Quel prix pour un sabot homme au Maroc ? Daim, semelle en liège, pointure, livraison et paiement : ce qu’il faut vérifier avant d’acheter.',
      ar:'كم ثمن سابو رجالي في المغرب؟ الدان، النعل من الفلين، المقاس، التوصيل والدفع: ما يجب التحقق منه قبل الشراء.',
      en:'How much do men’s clogs cost in Morocco? Suede, cork footbed, size, delivery and payment: what to check before you buy.',
    },
    body:{
      fr:`Le sabot homme en daim est facile à enfiler, plus habillé qu’une claquette et agréable une grande partie de l’année. Mais entre les modèles en plastique, les sabots en cuir et les grandes marques, les prix au Maroc vont du simple au triple. Voici comment choisir.

## Quel est le prix d’un sabot homme au Maroc ?

En décembre 2026, on trouve en ligne des sabots pour homme à moins de 250 DH, et des modèles en cuir de grandes enseignes à plus de 600 DH. Le prix dépend surtout de trois choses :

- La matière du dessus : plastique, synthétique, cuir ou daim.
- La semelle : mousse simple, ou liège avec une semelle extérieure en caoutchouc.
- La marque et les frais de livraison, parfois ajoutés à la fin de la commande.

Comparez donc toujours le prix total, livraison comprise. Chez MIPS STORE, le prix affiché sur la fiche du [sabot noir](/product/noir) ou du [sabot marron](/product/marron) est celui de la paire, et la livraison est gratuite partout au Maroc.

## Daim, cuir ou plastique ?

- Daim : doux et élégant, il s’assouplit en le portant. Il craint l’eau et demande un brossage régulier.
- Cuir lisse : plus facile à essuyer, mais plus rigide au début.
- Plastique : pratique à la plage ou au jardin, moins adapté à une tenue de ville.

Nos sabots sont en daim, aussi appelé suède. Pour les garder propres, lisez notre guide [comment nettoyer un sabot en daim](/blog/nettoyer-sabot-daim).

## Les 5 points à vérifier avant d’acheter

- Des photos nettes du dessus, du côté et de la semelle.
- La longueur du pied en centimètres pour chaque pointure.
- Une bride réglable, pour bien tenir le pied.
- Le paiement à la livraison, si vous ne voulez pas payer en ligne.
- Les conditions d’échange, écrites clairement sur le site.

## Où acheter un sabot homme à Casablanca, Rabat ou Marrakech ?

Vous pouvez essayer des modèles en magasin, ou commander en ligne et payer à la réception. Nous livrons à Casablanca, Rabat, Marrakech, Fès, Tanger, Agadir et dans les autres villes du Maroc. Si la pointure ne va pas, demandez un échange dans les 7 jours, avec une paire non portée : tout est expliqué sur la page [retours et échanges](/pages/returns).

## Quelle pointure commander ?

Nos sabots existent du 40 au 44. Mesurez votre pied, puis comparez avec notre [tableau des pointures en cm](/blog/pointure-homme-en-cm). C’est plus sûr que de reprendre la pointure de vos baskets.`,
      ar:`السابو الرجالي من الدان سهل اللبس، وأكثر أناقة من الكلاكيت، ويناسب جزءاً كبيراً من السنة. لكن بين الموديلات البلاستيكية والجلدية والماركات الكبيرة، يختلف الثمن كثيراً في المغرب. إليك كيف تختار.

## كم ثمن سابو رجالي في المغرب؟

في دجنبر 2026 تجد على الإنترنت سابو رجالي بأقل من 250 درهماً، وموديلات جلدية من متاجر كبيرة بأكثر من 600 درهم. الثمن يتعلق بثلاثة أشياء:

- مادة الوجه: بلاستيك أو جلد صناعي أو جلد أو دان.
- النعل: إسفنج بسيط، أو فلين مع نعل خارجي من المطاط.
- الماركة ومصاريف التوصيل التي تضاف أحياناً في آخر الطلب.

لذلك قارن دائماً الثمن الكامل مع التوصيل. في MIPS STORE، الثمن المكتوب في صفحة [السابو الأسود](/product/noir) أو [السابو البني](/product/marron) هو ثمن الزوج، والتوصيل مجاني لكل مدن المغرب.

## الدان أو الجلد أو البلاستيك؟

- الدان (الشمواه): ناعم وأنيق ويلين مع اللبس، لكنه لا يحب الماء ويحتاج إلى الفرشاة بانتظام.
- الجلد الأملس: أسهل في المسح، لكنه قاسٍ قليلاً في البداية.
- البلاستيك: عملي للبحر والحديقة، وأقل ملاءمة للباس المدينة.

السابو عندنا من الدان، ويسمى أيضاً الشمواه أو السويدي. للحفاظ عليه نظيفاً اقرأ [كيفية تنظيف سابو الدان](/blog/nettoyer-sabot-daim).

## 5 أشياء تحقق منها قبل الشراء

- صور واضحة للوجه والجانب والنعل.
- طول القدم بالسنتيمتر لكل مقاس.
- حزام قابل للضبط يثبّت القدم.
- الدفع عند الاستلام إذا كنت لا تريد الدفع عبر الإنترنت.
- شروط الاستبدال مكتوبة بوضوح في الموقع.

## أين تشتري سابو رجالي في الدار البيضاء أو الرباط أو مراكش؟

يمكنك تجربة الموديلات في المتاجر، أو الطلب عبر الإنترنت والدفع عند الاستلام. نوصل إلى الدار البيضاء والرباط ومراكش وفاس وطنجة وأكادير وباقي مدن المغرب. وإذا لم يناسبك المقاس، اطلب الاستبدال خلال 7 أيام بشرط ألا يكون السابو ملبوساً. التفاصيل في صفحة [الإرجاع والاستبدال](/pages/returns).

## أي مقاس تطلب؟

السابو عندنا متوفر من 40 إلى 44. قِس قدمك ثم قارن مع [جدول المقاسات بالسنتيمتر](/blog/pointure-homme-en-cm). هذا أضمن من الاعتماد على مقاس حذائك الرياضي.`,
      en:`Men’s suede clogs are easy to slip on, smarter than slides and comfortable for much of the year. But between plastic models, leather clogs and big brands, prices in Morocco vary a lot. Here is how to choose.

## How much do men’s clogs cost in Morocco?

In December 2026, men’s clogs can be found online for under 250 MAD, while leather models from large retailers cost more than 600 MAD. The price mainly depends on three things:

- The upper: plastic, synthetic, leather or suede.
- The sole: simple foam, or cork with a rubber outsole.
- The brand and delivery fees, sometimes added at the end of the order.

Always compare the total price, delivery included. At MIPS STORE, the price shown on the [black clog](/product/noir) or [brown clog](/product/marron) page is the price of the pair, and delivery is free across Morocco.

## Suede, leather or plastic?

- Suede: soft and elegant, it loosens as you wear it. It dislikes water and needs regular brushing.
- Smooth leather: easier to wipe clean, but stiffer at first.
- Plastic: handy at the beach or in the garden, less suited to a city outfit.

Our clogs are made of suede. To keep them clean, read [how to clean suede clogs](/blog/nettoyer-sabot-daim).

## 5 things to check before you buy

- Clear photos of the top, side and sole.
- Foot length in centimetres for each size.
- An adjustable strap that holds the foot.
- Cash on delivery, if you do not want to pay online.
- Exchange conditions clearly written on the website.

## Where to buy men’s clogs in Casablanca, Rabat or Marrakech

You can try models in shops, or order online and pay on delivery. We deliver to Casablanca, Rabat, Marrakech, Fes, Tangier, Agadir and other cities in Morocco. If the size is wrong, ask for an exchange within 7 days, with an unworn pair: see [returns and exchanges](/pages/returns).

## Which size should you order?

Our clogs come in EU sizes 40 to 44. Measure your foot, then compare it with our [size chart in cm](/blog/pointure-homme-en-cm). It is safer than relying on your trainer size.`,
    },
  },
  {
    slug:'nettoyer-sabot-daim',image:'/assets/blog/nettoyer-sabot-daim-beige.webp',active:true,published_on:'2026-12-27',
    image_alt:{fr:'Gros plan sur un sabot en daim beige avec semelle en liège',ar:'صورة مقربة لسابو من الدان البيج بنعل من الفلين',en:'Close-up of a beige suede clog with a cork sole'},
    title:{
      fr:'Comment nettoyer un sabot en daim (beige, noir, marron) ?',
      ar:'كيفية تنظيف سابو الدان (الشمواه) البيج والأسود والبني',
      en:'How to clean suede clogs at home (beige, black, brown)',
    },
    excerpt:{
      fr:'Poussière, tache de gras, pluie : comment nettoyer le daim à la maison sans l’abîmer, avec une brosse, une gomme et un peu de patience.',
      ar:'الغبار وبقع الزيت والمطر: كيفية تنظيف الدان في البيت دون إفساده، بالفرشاة والممحاة وقليل من الصبر.',
      en:'Dust, grease, rain: how to clean suede at home without damaging it, with a brush, an eraser and a little patience.',
    },
    body:{
      fr:`Pour nettoyer un sabot en daim, la règle est simple : toujours commencer à sec. L’eau et les produits trop forts laissent facilement des auréoles. Voici la méthode, puis les solutions pour chaque tache.

## Nettoyer le daim en 4 étapes

- Laissez sécher vos sabots complètement, à l’air libre.
- Brossez doucement, toujours dans le même sens, avec une brosse à daim ou une brosse souple.
- Frottez les petites marques avec une gomme à daim ou une gomme blanche propre.
- Brossez encore une fois pour redresser le poil.

## Comment enlever une tache sur du daim ?

- Boue : attendez qu’elle soit sèche, puis brossez. Ne la frottez jamais humide.
- Gras ou huile : couvrez de talc ou de fécule de maïs, laissez agir plusieurs heures, puis brossez.
- Tache d’eau : laissez sécher, puis brossez toute la surface pour uniformiser.

## Peut-on utiliser du vinaigre blanc sur le daim ?

Seulement en dernier recours. Mettez un peu de vinaigre blanc dilué sur un chiffon presque sec, tamponnez sans frotter et laissez sécher. Faites d’abord un essai sur une zone cachée : le vinaigre peut laisser une auréole ou changer la couleur, surtout sur du daim clair.

## Daim beige, noir ou marron : que faut-il savoir ?

- [Beige](/product/beige) : les taches se voient vite. Brossez souvent et évitez les produits liquides.
- [Noir](/product/noir) : il cache les marques, mais la poussière claire se voit. Un brossage rapide suffit souvent.
- [Marron](/product/marron) : le plus facile à vivre au quotidien.

## Que faire si le daim a pris la pluie ?

Tamponnez avec un chiffon sec, mettez du papier à l’intérieur et laissez sécher loin du soleil, du radiateur et du sèche-cheveux. La chaleur durcit le daim et abîme le liège. Une fois vos sabots secs et propres, un spray imperméabilisant pour daim aide à limiter les prochaines taches.

## Les erreurs à éviter

- La machine à laver.
- L’eau de Javel et le cirage classique.
- Frotter fort sur une tache fraîche.

Vous cherchez encore votre paire ? Lisez notre [guide d’achat du sabot homme au Maroc](/blog/sabot-homme-maroc-prix-guide).`,
      ar:`لتنظيف سابو الدان (الشمواه)، القاعدة بسيطة: ابدأ دائماً والسابو جاف. الماء والمواد القوية تترك آثاراً بسهولة. إليك الطريقة، ثم الحل لكل بقعة.

## تنظيف الدان في 4 خطوات

- اترك السابو يجف تماماً في الهواء.
- استعمل فرشاة الدان أو فرشاة ناعمة بلطف، دائماً في الاتجاه نفسه.
- افرك العلامات الصغيرة بممحاة الدان أو ممحاة بيضاء نظيفة.
- استعمل الفرشاة مرة أخرى لإعادة شكل الوبر.

## كيف تزيل بقعة من الدان؟

- الطين: انتظر حتى يجف ثم استعمل الفرشاة. لا تفركه وهو رطب.
- الزيت أو الدهون: غطّ البقعة بالتالك أو نشا الذرة، اتركه عدة ساعات ثم استعمل الفرشاة.
- بقعة الماء: اترك السابو يجف ثم مرّر الفرشاة على السطح كله.

## هل يمكن تنظيف الدان بالخل؟

فقط كحل أخير. ضع قليلاً من الخل الأبيض المخفف على قطعة قماش شبه جافة، واضغط بلطف دون فرك، ثم اترك السابو يجف. جرّب أولاً على جزء غير ظاهر، لأن الخل قد يترك أثراً أو يغيّر اللون، خصوصاً في الدان الفاتح.

## الدان البيج أو الأسود أو البني: ماذا يجب أن تعرف؟

- [البيج](/product/beige): تظهر عليه البقع بسرعة. استعمل الفرشاة كثيراً وتجنب المواد السائلة.
- [الأسود](/product/noir): يخفي العلامات، لكن الغبار الفاتح يظهر عليه. فرشاة سريعة تكفي غالباً.
- [البني](/product/marron): الأسهل في الاستعمال اليومي.

## ماذا تفعل إذا تبلل الدان بالمطر؟

جفّفه بقطعة قماش جافة دون فرك، وضع ورقاً في الداخل، واتركه يجف بعيداً عن الشمس والمدفأة ومجفف الشعر. الحرارة تجعل الدان قاسياً وتضر بالفلين. وعندما يصبح السابو جافاً ونظيفاً، يساعد بخاخ الحماية الخاص بالدان على الحد من البقع.

## أخطاء يجب تجنبها

- آلة الغسيل.
- ماء جافيل وملمّع الأحذية العادي.
- الفرك بقوة على بقعة جديدة.

ما زلت تبحث عن السابو المناسب؟ اقرأ [دليل شراء سابو رجالي في المغرب](/blog/sabot-homme-maroc-prix-guide).`,
      en:`To clean suede clogs, the rule is simple: always start dry. Water and harsh products easily leave marks. Here is the method, then the fix for each type of stain.

## Clean suede in 4 steps

- Let your clogs dry completely in the open air.
- Brush gently in one direction with a suede brush or another soft brush.
- Rub small marks with a suede eraser or a clean white eraser.
- Brush once more to lift the nap.

## How to remove a stain from suede

- Mud: wait until it is dry, then brush. Never rub it wet.
- Grease or oil: cover with talc or cornflour, leave for several hours, then brush.
- Water marks: let the clogs dry, then brush the whole surface to even it out.

## Can you use white vinegar on suede?

Only as a last resort. Put a little diluted white vinegar on an almost dry cloth, dab without rubbing and let it dry. Test a hidden area first: vinegar can leave a mark or change the colour, especially on light suede.

## Beige, black or brown suede

- [Beige](/product/beige): stains show quickly. Brush often and avoid liquid products.
- [Black](/product/noir): hides marks, but light dust shows. A quick brush is often enough.
- [Brown](/product/marron): the easiest for everyday wear.

## What if the suede gets wet in the rain?

Dab with a dry cloth, put paper inside and let the clogs dry away from sun, radiators and hairdryers. Heat stiffens suede and damages cork. Once they are dry and clean, a waterproofing spray for suede helps limit future stains.

## Mistakes to avoid

- The washing machine.
- Bleach and ordinary shoe polish.
- Rubbing hard on a fresh stain.

Still looking for a pair? Read our [guide to buying men’s clogs in Morocco](/blog/sabot-homme-maroc-prix-guide).`,
    },
  },
  {
    slug:'pointure-homme-en-cm',image:'/assets/blog/sabot-homme-daim-noir.webp',active:true,published_on:'2026-12-27',
    image_alt:{fr:'Sabot homme en daim noir vu de côté avec semelle en liège',ar:'سابو رجالي أسود من الدان من الجانب مع نعل من الفلين',en:'Side view of a men’s black suede clog with a cork sole'},
    title:{
      fr:'Pointure homme en cm : 40, 41, 42, 43 et 44 (tableau)',
      ar:'مقاس الحذاء بالسنتيمتر للرجال: 40 و41 و42 و43 و44',
      en:'Men’s shoe size in cm: EU 40, 41, 42, 43 and 44',
    },
    excerpt:{
      fr:'Pointure 42 en cm : 26,8 cm pour nos sabots. Le tableau complet du 40 au 44 et la méthode pour mesurer votre pied à la maison.',
      ar:'مقاس 42 يساوي 26.8 سم في السابو عندنا. الجدول الكامل من 40 إلى 44 وطريقة قياس القدم في البيت.',
      en:'EU size 42 is 26.8 cm for our clogs. The full chart from 40 to 44 and how to measure your foot at home.',
    },
    body:{
      fr:`Vous voulez commander en ligne sans vous tromper ? Le plus sûr est de mesurer votre pied en centimètres. Voici les longueurs qui correspondent à nos sabots pour homme.

## Tableau des pointures homme en cm

- Pointure 40 : pied de 25,5 cm
- Pointure 41 : pied de 26,2 cm
- Pointure 42 : pied de 26,8 cm
- Pointure 43 : pied de 27,5 cm
- Pointure 44 : pied de 28,2 cm

Ces mesures sont celles de nos sabots, comme dans notre [guide des pointures](/size-guide). D’une marque à l’autre, une même pointure peut varier de quelques millimètres.

## Comment mesurer son pied à la maison ?

- Posez une feuille au sol, contre un mur.
- Placez-vous debout, le talon contre le mur.
- Faites une marque devant l’orteil le plus long.
- Mesurez la distance avec une règle, puis faites la même chose avec l’autre pied.

Gardez la plus grande des deux mesures. Mesurez plutôt en fin de journée, quand le pied est légèrement gonflé, et avec des chaussettes si vous comptez en porter.

## Vous êtes entre deux pointures ?

Avec un pied de 26,5 cm, par exemple, vous êtes entre le 41 et le 42 : prenez le 42. Un sabot trop court laisse dépasser le talon, alors qu’un léger espace se règle avec la bride. Si votre pied est large, la pointure du dessus est aussi plus confortable.

## Comment savoir si le sabot est à la bonne taille ?

- Le talon ne dépasse pas à l’arrière.
- Les orteils ne touchent pas l’avant.
- La bride tient le pied sans le serrer.

Il est normal que le talon se soulève un peu quand vous marchez, car un sabot est ouvert à l’arrière.

## Et si la pointure ne va pas ?

Essayez vos sabots à l’intérieur, sur un sol propre. Vous pouvez demander un échange dans les 7 jours si la paire n’a pas été portée : voir [retours et échanges](/pages/returns). Un doute avant de commander ? Envoyez-nous la longueur de votre pied sur WhatsApp.`,
      ar:`تريد أن تطلب عبر الإنترنت دون خطأ؟ الأضمن هو قياس قدمك بالسنتيمتر. إليك الأطوال المناسبة للسابو الرجالي عندنا.

## جدول مقاسات الرجال بالسنتيمتر

- مقاس 40: طول القدم 25.5 سم
- مقاس 41: طول القدم 26.2 سم
- مقاس 42: طول القدم 26.8 سم
- مقاس 43: طول القدم 27.5 سم
- مقاس 44: طول القدم 28.2 سم

هذه قياسات السابو عندنا كما في [دليل المقاسات](/size-guide). وقد يختلف المقاس نفسه ببضعة ميليمترات من ماركة إلى أخرى.

## كيف تعرف مقاس حذائك في البيت؟

- ضع ورقة على الأرض ملاصقة للحائط.
- قف بحيث يلامس كعبك الحائط.
- ضع علامة أمام أطول إصبع.
- قِس المسافة بالمسطرة، ثم أعد القياس مع القدم الأخرى.

احتفظ بالقياس الأكبر. من الأفضل القياس في آخر النهار عندما تكون القدم منتفخة قليلاً، ومع الجوارب إذا كنت ستلبسها.

## أنت بين مقاسين؟

إذا كان طول قدمك مثلاً 26.5 سم، فأنت بين 41 و42: خذ 42. السابو القصير يترك الكعب خارجاً، أما الفراغ الصغير فيمكن ضبطه بالحزام. وإذا كانت قدمك عريضة، فالمقاس الأكبر مريح أكثر.

## كيف تعرف أن المقاس مناسب؟

- الكعب لا يبرز من الخلف.
- الأصابع لا تلمس المقدمة.
- الحزام يثبّت القدم دون ضغط.

من الطبيعي أن يرتفع الكعب قليلاً أثناء المشي، لأن السابو مفتوح من الخلف.

## وإذا لم يناسبك المقاس؟

جرّب السابو داخل البيت على أرضية نظيفة. يمكنك طلب الاستبدال خلال 7 أيام إذا لم يكن ملبوساً: انظر [الإرجاع والاستبدال](/pages/returns). عندك شك قبل الطلب؟ أرسل لنا طول قدمك عبر واتساب.`,
      en:`Want to order online without a mistake? The safest way is to measure your foot in centimetres. Here are the lengths that match our men’s clogs.

## Men’s size chart in cm

- EU 40: 25.5 cm foot
- EU 41: 26.2 cm foot
- EU 42: 26.8 cm foot
- EU 43: 27.5 cm foot
- EU 44: 28.2 cm foot

These are the measurements for our clogs, as in our [size guide](/size-guide). The same size can vary by a few millimetres from one brand to another.

## How to measure your foot at home

- Place a sheet of paper on the floor against a wall.
- Stand with your heel touching the wall.
- Mark the tip of your longest toe.
- Measure the distance with a ruler, then repeat with the other foot.

Keep the larger measurement. Measure at the end of the day, when feet are slightly swollen, and with socks on if you plan to wear them.

## Between two sizes?

With a 26.5 cm foot, for example, you are between 41 and 42: choose 42. A clog that is too short leaves your heel over the edge, while a small gap can be adjusted with the strap. If your foot is wide, the larger size is also more comfortable.

## How to tell if the size is right

- Your heel does not hang over the back.
- Your toes do not touch the front.
- The strap holds your foot without squeezing.

It is normal for your heel to lift a little as you walk, because clogs are open at the back.

## What if the size is wrong?

Try your clogs indoors on a clean floor. You can ask for an exchange within 7 days if the pair is unworn: see [returns and exchanges](/pages/returns). Not sure before ordering? Send us your foot length on WhatsApp.`,
    },
  },
  {
    slug:'comment-porter-sabot-homme',image:'/assets/blog/sabot-homme-daim-beige-tenue.webp',active:true,published_on:'2026-12-27',
    image_alt:{fr:'Tenue homme avec sabot en daim beige et pantalon marron',ar:'لباس رجالي مع سابو بيج من الدان وسروال بني',en:'Men’s outfit with beige suede clogs and brown trousers'},
    title:{
      fr:'Comment porter un sabot homme : jean, short et chaussettes',
      ar:'كيف تلبس السابو الرجالي مع الجينز والشورت والجوارب؟',
      en:'How to wear men’s clogs with jeans, shorts and socks',
    },
    excerpt:{
      fr:'Avec un jean, un short, un pantalon en lin ou des chaussettes : des idées de tenues simples pour porter un sabot homme en été comme en hiver.',
      ar:'مع الجينز أو الشورت أو سروال الكتان أو الجوارب: أفكار بسيطة لتنسيق السابو الرجالي في الصيف والشتاء.',
      en:'With jeans, shorts, linen trousers or socks: simple outfit ideas for wearing men’s clogs in summer and winter.',
    },
    body:{
      fr:`Le sabot homme en daim va avec beaucoup de choses que vous avez déjà dans votre armoire. Voici des tenues faciles, été comme hiver.

## Sabot homme avec un jean

Choisissez un jean droit qui s’arrête à la cheville, ou faites un petit revers. Si le jean est trop long, il tombe sur l’arrière ouvert et traîne au sol. Un t-shirt blanc et un [sabot marron](/product/marron) suffisent pour une tenue simple et propre.

## Sabot homme avec un short

Prenez un short qui s’arrête au-dessus du genou, dans une matière comme le coton ou le lin. Le [sabot beige](/product/beige) et le [sabot kaki](/product/olive) vont bien avec les couleurs claires. Évitez le short de sport, qui contraste trop avec le daim.

## Avec ou sans chaussettes ?

- Sans chaussettes : idéal en été, avec un short ou du lin.
- Avec des chaussettes unies : parfait à la mi-saison. Prenez du blanc cassé, du gris ou la couleur du pantalon.
- Avec de grosses chaussettes : confortable à la maison en hiver. Pensez-y au moment de choisir votre [pointure en cm](/blog/pointure-homme-en-cm).

## Quelle tenue pour chaque moment ?

- Au café ou en ville : chino, chemise ouverte et [sabot noir](/product/noir).
- Le week-end : jean, sweat et sabot marron.
- En été : pantalon en lin, polo et sabot beige.
- À la maison : la tenue que vous voulez, le sabot s’enfile en une seconde.

## Quand éviter le sabot ?

Le sabot est ouvert à l’arrière et le daim craint l’eau. Pour le sport, la conduite, une longue marche ou un jour de forte pluie, prenez des chaussures fermées.

Vous hésitez sur la couleur ? Lisez [sabot noir, marron, beige, gris ou kaki : que choisir](/blog/sabot-daim-homme-couleur).`,
      ar:`السابو الرجالي من الدان يناسب ملابس كثيرة موجودة عندك في الخزانة. إليك أفكاراً سهلة للصيف والشتاء.

## السابو الرجالي مع الجينز

اختر جينزاً مستقيماً ينتهي عند الكاحل، أو اثنِ أسفله قليلاً. إذا كان الجينز طويلاً، ينزل على الجزء الخلفي المفتوح ويلامس الأرض. تيشيرت أبيض و[سابو بني](/product/marron) يكفيان لإطلالة بسيطة ونظيفة.

## السابو الرجالي مع الشورت

خذ شورت ينتهي فوق الركبة من القطن أو الكتان. [السابو البيج](/product/beige) و[السابو الزيتوني](/product/olive) يناسبان الألوان الفاتحة. وتجنب شورت الرياضة لأنه لا يتناسق مع الدان.

## بالجوارب أو بدونها؟

- بدون جوارب: مثالي في الصيف مع الشورت أو الكتان.
- مع جوارب بلون واحد: مناسب للربيع والخريف. اختر الأبيض الطبيعي أو الرمادي أو لون السروال.
- مع جوارب سميكة: مريح في البيت خلال الشتاء. فكر في ذلك عند اختيار [المقاس بالسنتيمتر](/blog/pointure-homme-en-cm).

## أي لباس لكل مناسبة؟

- في المقهى أو المدينة: سروال تشينو وقميص مفتوح و[سابو أسود](/product/noir).
- في نهاية الأسبوع: جينز وسويت وسابو بني.
- في الصيف: سروال كتان وبولو وسابو بيج.
- في البيت: ما تشاء، فالسابو يُلبس في ثانية.

## متى تتجنب السابو؟

السابو مفتوح من الخلف والدان يتأثر بالماء. للرياضة أو السياقة أو المشي الطويل أو يوم مطر قوي، اختر حذاء مغلقاً.

متردد في اللون؟ اقرأ [سابو أسود أو بني أو بيج أو رمادي أو زيتوني](/blog/sabot-daim-homme-couleur).`,
      en:`Men’s suede clogs go with many things you already own. Here are some easy outfits for summer and winter.

## Men’s clogs with jeans

Choose straight jeans that stop at the ankle, or turn them up slightly. If they are too long, they fall over the open back and drag on the floor. A white T-shirt and [brown clogs](/product/marron) make a simple, clean outfit.

## Men’s clogs with shorts

Pick shorts that stop above the knee, in cotton or linen. [Beige clogs](/product/beige) and [khaki clogs](/product/olive) go well with light colours. Avoid sports shorts, which clash with suede.

## With or without socks?

- Without socks: ideal in summer, with shorts or linen.
- With plain socks: perfect for spring and autumn. Try off-white, grey or the colour of your trousers.
- With thick socks: comfortable at home in winter. Keep them in mind when choosing your [size in cm](/blog/pointure-homme-en-cm).

## An outfit for each moment

- At the café or in town: chinos, an open shirt and [black clogs](/product/noir).
- At the weekend: jeans, a sweatshirt and brown clogs.
- In summer: linen trousers, a polo shirt and beige clogs.
- At home: whatever you like, clogs slip on in a second.

## When to avoid clogs

Clogs are open at the back and suede dislikes water. For sport, driving, long walks or heavy rain, wear closed shoes.

Not sure about the colour? Read [black, brown, beige, grey or khaki clogs: which to choose](/blog/sabot-daim-homme-couleur).`,
    },
  },
  {
    slug:'sabot-daim-homme-couleur',image:'/assets/blog/sabot-daim-homme-noir-marron-gris-kaki.webp',active:true,published_on:'2026-12-27',
    image_alt:{fr:'Sabots en daim pour homme : marron, noir, gris et kaki',ar:'سابو رجالي من الدان: بني وأسود ورمادي وزيتوني',en:'Men’s suede clogs in brown, black, grey and khaki'},
    title:{
      fr:'Sabot daim homme : noir, marron, beige, gris ou kaki ?',
      ar:'سابو رجالي أسود أو بني أو بيج: أي لون تختار؟',
      en:'Men’s suede clogs: black, brown, beige, grey or khaki?',
    },
    excerpt:{
      fr:'Quelle couleur de sabot en daim choisir ? Tenues, entretien et saisons : les avantages du noir, du marron, du beige, du gris et du kaki.',
      ar:'أي لون تختار لسابو الدان؟ التنسيق والعناية والفصول: مزايا الأسود والبني والبيج والرمادي والزيتوني.',
      en:'Which colour of suede clog should you choose? Outfits, care and seasons: the strengths of black, brown, beige, grey and khaki.',
    },
    body:{
      fr:`Noir, marron, beige, gris ou kaki : la bonne couleur dépend de vos vêtements et du temps que vous voulez passer à l’entretien. Voici comment décider.

## Sabot noir homme : le plus simple

Le [sabot en daim noir](/product/noir) va avec presque tout : jean, chino, survêtement propre ou pantalon habillé. Il cache bien les petites marques. Pensez seulement à brosser la poussière claire.

## Sabot marron homme : le plus polyvalent

Le [sabot en daim marron](/product/marron) est très beau avec du bleu, du beige, du blanc et du vert. Si vous portez souvent des jeans, c’est un excellent premier choix.

## Sabot beige homme : le plus estival

Le [sabot en daim beige](/product/beige) éclaire une tenue et va parfaitement avec le lin. En échange, il demande plus de soin : lisez [comment nettoyer du daim beige](/blog/nettoyer-sabot-daim).

## Sabot gris homme : le plus discret

Le [sabot en daim gris](/product/gris) se marie avec le noir, le blanc et le bleu marine. Il est plus doux que le noir et moins fragile que le beige.

## Sabot kaki homme : la touche de couleur

Le [sabot en daim kaki](/product/olive), ou vert olive, change des couleurs classiques et reste facile à porter avec un jean, du beige ou du noir.

## Quelle couleur pour une première paire ?

- Vous voulez zéro risque : noir.
- Vous portez surtout des jeans : marron.
- Vous vous habillez en clair l’été : beige.
- Vous aimez les tenues sobres : gris.
- Vous avez déjà une paire classique : kaki.

Besoin d’idées de tenues ? Voyez [comment porter un sabot homme](/blog/comment-porter-sabot-homme).`,
      ar:`أسود أو بني أو بيج أو رمادي أو زيتوني: اللون المناسب يتعلق بملابسك وبالوقت الذي تريد تخصيصه للعناية. إليك كيف تقرر.

## سابو رجالي أسود: الأسهل

[سابو الدان الأسود](/product/noir) يناسب كل شيء تقريباً: الجينز والتشينو والسروال الكلاسيكي. ويخفي العلامات الصغيرة جيداً. فقط أزل الغبار الفاتح بالفرشاة.

## سابو رجالي بني: الأكثر تنوعاً

[سابو الدان البني](/product/marron) جميل جداً مع الأزرق والبيج والأبيض والأخضر. إذا كنت تلبس الجينز كثيراً، فهو أفضل اختيار للبداية.

## سابو رجالي بيج: لون الصيف

[سابو الدان البيج](/product/beige) يضيء الإطلالة ويناسب الكتان تماماً. لكنه يحتاج إلى عناية أكثر: اقرأ [كيفية تنظيف الدان البيج](/blog/nettoyer-sabot-daim).

## سابو رجالي رمادي: الأكثر هدوءاً

[سابو الدان الرمادي](/product/gris) يتناسق مع الأسود والأبيض والأزرق الداكن. أخف من الأسود وتظهر عليه البقع أقل من البيج.

## سابو رجالي زيتوني: لمسة لون

[سابو الدان الزيتوني](/product/olive) أو الكاكي يختلف عن الألوان الكلاسيكية ويبقى سهل التنسيق مع الجينز والبيج والأسود.

## أي لون لأول زوج؟

- تريد اختياراً مضموناً: الأسود.
- تلبس الجينز غالباً: البني.
- تلبس الألوان الفاتحة في الصيف: البيج.
- تحب الملابس الهادئة: الرمادي.
- عندك زوج كلاسيكي من قبل: الزيتوني.

تحتاج إلى أفكار للتنسيق؟ اقرأ [كيف تلبس السابو الرجالي](/blog/comment-porter-sabot-homme).`,
      en:`Black, brown, beige, grey or khaki: the right colour depends on your clothes and how much time you want to spend on care. Here is how to decide.

## Black clogs: the simplest

[Black suede clogs](/product/noir) go with almost everything: jeans, chinos or smart trousers. They hide small marks well. Just brush off light dust.

## Brown clogs: the most versatile

[Brown suede clogs](/product/marron) look great with blue, beige, white and green. If you often wear jeans, they are an excellent first choice.

## Beige clogs: the most summery

[Beige suede clogs](/product/beige) brighten an outfit and are perfect with linen. In return they need more care: read [how to clean beige suede](/blog/nettoyer-sabot-daim).

## Grey clogs: the most understated

[Grey suede clogs](/product/gris) match black, white and navy. They are softer than black and show fewer marks than beige.

## Khaki clogs: a touch of colour

[Khaki suede clogs](/product/olive), or olive green, are a change from classic colours and stay easy to wear with jeans, beige or black.

## Which colour for a first pair?

- You want no risk: black.
- You mostly wear jeans: brown.
- You dress in light colours in summer: beige.
- You like understated outfits: grey.
- You already own a classic pair: khaki.

Need outfit ideas? See [how to wear men’s clogs](/blog/comment-porter-sabot-homme).`,
    },
  },
  {
    slug:'difference-sabot-mule-sandale-homme',image:'/assets/blog/sabot-daim-marron-homme-mips-store.webp',active:true,published_on:'2026-12-27',
    image_alt:{fr:'Sabot homme en daim marron MIPS STORE avec bride réglable',ar:'سابو رجالي بني من الدان MIPS STORE مع حزام قابل للضبط',en:'MIPS STORE men’s brown suede clog with adjustable strap'},
    title:{
      fr:'Sabot, mule, sandale ou sabot médical homme : la différence',
      ar:'الفرق بين السابو والصندل والبلغة والسابو الطبي للرجال',
      en:'Clogs, mules, sandals or medical clogs for men: the difference',
    },
    excerpt:{
      fr:'Sabot, mule, sandale, babouche ou sabot médical pour homme : quelle chaussure choisir au Maroc selon la saison, la tenue et l’usage ?',
      ar:'سابو أو صندل أو بلغة أو سابو طبي للرجال: أي حذاء تختار في المغرب حسب الفصل واللباس والاستعمال؟',
      en:'Clog, mule, sandal, babouche or medical clog for men: which one to choose in Morocco for the season, outfit and use?',
    },
    body:{
      fr:`Au Maroc, on utilise souvent les mots sabot, mule et sandale pour des chaussures assez différentes. Voici comment les reconnaître et laquelle choisir.

## Le sabot

Le sabot couvre l’avant du pied et reste ouvert à l’arrière. Sa semelle est épaisse, souvent en liège ou en bois. Le modèle de ville en daim, avec une bride, se porte avec un jean, un chino ou du lin. Voir par exemple le [sabot marron](/product/marron).

## La mule

La mule est aussi ouverte à l’arrière, mais sa semelle est en général plus fine et plus plate. Elle est plus légère, avec moins de matière sous le pied. En pratique, beaucoup de boutiques appellent mule et sabot le même modèle.

## La sandale et la claquette

La sandale laisse les orteils visibles, avec des lanières. C’est la plus aérée en plein été. La claquette est faite pour la plage, la piscine ou la maison. Le sabot, lui, cache les orteils et fait plus habillé.

## La babouche marocaine

La babouche, ou belgha, est la chaussure traditionnelle en cuir souple, avec une semelle fine. Elle est parfaite avec une djellaba ou un jabador. Le sabot convient mieux à une tenue de ville moderne.

## Le sabot médical

Le sabot médical est une chaussure de travail pour les hôpitaux, les cliniques et les laboratoires. Il doit surtout être facile à laver et antidérapant. Nos sabots en daim sont des chaussures de ville : ils ne sont pas faits pour cet usage. Si vous avez un problème de pied, demandez conseil à un médecin ou à un podologue.

## Laquelle choisir ?

- En ville, une grande partie de l’année : le sabot en daim.
- En plein été, pour marcher les pieds à l’air : la sandale.
- À la plage : la claquette.
- Avec une tenue traditionnelle : la babouche.
- Au travail dans un hôpital : le sabot médical.

Si le sabot est fait pour vous, commencez par notre [guide d’achat et de prix au Maroc](/blog/sabot-homme-maroc-prix-guide), puis vérifiez votre [pointure en cm](/blog/pointure-homme-en-cm).`,
      ar:`في المغرب نستعمل كلمات السابو والصندل والبلغة لأحذية مختلفة. إليك كيف تميّز بينها وأيها تختار.

## السابو

السابو (أو الصابو) يغطي مقدمة القدم ويبقى مفتوحاً من الخلف. نعله سميك، غالباً من الفلين أو الخشب. سابو المدينة من الدان مع حزام يُلبس مع الجينز أو التشينو أو الكتان. انظر مثلاً [السابو البني](/product/marron).

## المول

المول مفتوح أيضاً من الخلف، لكن نعله في الغالب أرق ومسطح أكثر. وهو أخف. وفي الواقع تستعمل متاجر كثيرة الاسمين للموديل نفسه.

## الصندل والكلاكيت

الصندل يترك الأصابع ظاهرة مع أحزمة، وهو الأكثر تهوية في الصيف. الكلاكيت للبحر والمسبح والبيت. أما السابو فيغطي الأصابع ويبدو أكثر أناقة.

## البلغة المغربية

البلغة هي الحذاء التقليدي من الجلد اللين بنعل رقيق. مناسبة جداً مع الجلابة أو الجابادور. والسابو يناسب أكثر اللباس العصري في المدينة.

## السابو الطبي

السابو الطبي حذاء عمل للمستشفيات والعيادات والمختبرات. يجب أن يكون سهل الغسل ومانعاً للانزلاق. السابو من الدان عندنا حذاء للمدينة وليس مخصصاً لهذا الاستعمال. وإذا كانت عندك مشكلة في القدم، فاستشر طبيباً أو مختصاً.

## أيها تختار؟

- في المدينة، جزءاً كبيراً من السنة: سابو الدان.
- في عز الصيف مع تهوية القدم: الصندل.
- في البحر: الكلاكيت.
- مع اللباس التقليدي: البلغة.
- للعمل في المستشفى: السابو الطبي.

إذا كان السابو يناسبك، فابدأ بـ[دليل الشراء والثمن في المغرب](/blog/sabot-homme-maroc-prix-guide)، ثم تأكد من [مقاسك بالسنتيمتر](/blog/pointure-homme-en-cm).`,
      en:`In Morocco, the words clog, mule and sandal are often used for quite different shoes. Here is how to tell them apart and which one to choose.

## Clogs

Clogs cover the front of the foot and are open at the back. The sole is thick, often cork or wood. A city model in suede with a strap goes with jeans, chinos or linen. See the [brown clog](/product/marron), for example.

## Mules

Mules are also open at the back, but the sole is usually thinner and flatter. They are lighter, with less material underfoot. In practice, many shops use both names for the same model.

## Sandals and slides

Sandals show the toes and have straps. They are the airiest in high summer. Slides are made for the beach, the pool or home. Clogs cover the toes and look smarter.

## Moroccan babouches

The babouche, or belgha, is the traditional soft leather shoe with a thin sole. It is perfect with a djellaba or jabador. Clogs suit a modern city outfit better.

## Medical clogs

Medical clogs are work shoes for hospitals, clinics and laboratories. They mainly need to be washable and non-slip. Our suede clogs are city shoes: they are not made for that use. If you have a foot problem, ask a doctor or podiatrist.

## Which one should you choose?

- In town, for much of the year: suede clogs.
- In high summer, to keep your feet cool: sandals.
- At the beach: slides.
- With traditional dress: babouches.
- For work in a hospital: medical clogs.

If clogs are right for you, start with our [guide to buying clogs in Morocco](/blog/sabot-homme-maroc-prix-guide), then check your [size in cm](/blog/pointure-homme-en-cm).`,
    },
  },
]
