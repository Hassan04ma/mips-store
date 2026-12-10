import type { Locale, OrderStatus, PolicySlug, StaffPermission } from './commerce';

export interface Translations {
  dir: 'rtl' | 'ltr';
  brand: string;
  nav: {
    catalog: string;
    collections: string;
    product: string;
    sizeGuide: string;
    policies: string;
    track: string;
    account: string;
    admin: string;
    wishlist: string;
    searchPlaceholder: string;
    cart: string;
    openMenu: string;
    closeMenu: string;
  };
  filters: {
    all: string;
    classic: string;
    earth: string;
    neutral: string;
    newArrivals: string;
    featured: string;
    sortLabel: string;
    sortFeatured: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    sortStock: string;
    noResults: string;
  };
  trust: {
    codTitle: string;
    codDesc: string;
    stitchTitle: string;
    stitchDesc: string;
    exchangeTitle: string;
    exchangeDesc: string;
    deliveryTitle: string;
    deliveryDesc: string;
  };
  catalog: {
    kicker: string;
    heading: string;
    subheading: string;
    inStock: string;
    outOfStock: string;
    lowStock: string;
    selectColorSize: string;
    viewProduct: string;
    mad: string;
    colorsCount: string;
    newArrivalTag: string;
    featuredTag: string;
    signatureTag: string;
    addWishlist: string;
    removeWishlist: string;
  };
  pdp: {
    backToCatalog: string;
    colorLabel: string;
    sizeLabel: string;
    sizeGuide: string;
    openSizeGuide: string;
    sizeGuideEu: string;
    sizeGuideCm: string;
    sizeGuideNote: string;
    quantityLabel: string;
    maxAllowedHint: string;
    stockAvailable: string;
    outOfStockVariant: string;
    addToCart: string;
    orderNow: string;
    addedFeedback: string;
    zoomHint: string;
    closeZoom: string;
    stitchingBadge: string;
    codNote: string;
    freeDeliveryNote: string;
    specsTitle: string;
    specUpper: string;
    specSole: string;
    specStitching: string;
    specBuckle: string;
  };
  reviews: {
    heading: string;
    subheading: string;
    noReviews: string;
    writeReview: string;
    yourName: string;
    rating: string;
    comment: string;
    submit: string;
    submittedNotice: string;
  };
  video: {
    kicker: string;
    play: string;
    pause: string;
    highlight1Title: string;
    highlight1Desc: string;
    highlight2Title: string;
    highlight2Desc: string;
    highlight3Title: string;
    highlight3Desc: string;
  };
  cart: {
    title: string;
    emptyTitle: string;
    emptyDesc: string;
    browseClogs: string;
    color: string;
    size: string;
    subtotal: string;
    shippingNote: string;
    proceedCheckout: string;
    remove: string;
    continueShopping: string;
  };
  checkout: {
    title: string;
    subtitle: string;
    guestBadge: string;
    signedInBadge: string;
    savedAddressesLabel: string;
    couponLabel: string;
    couponPlaceholder: string;
    applyCoupon: string;
    removeCoupon: string;
    discountLabel: string;
    couponInvalid: string;
    couponApplied: string;
    fullName: string;
    fullNamePlaceholder: string;
    phone: string;
    phonePlaceholder: string;
    email: string;
    emailPlaceholder: string;
    city: string;
    selectCity: string;
    address: string;
    addressPlaceholder: string;
    note: string;
    notePlaceholder: string;
    paymentTitle: string;
    paymentCodOnly: string;
    paymentCodDesc: string;
    summaryTitle: string;
    subtotal: string;
    shipping: string;
    free: string;
    total: string;
    confirmOrder: string;
    submitting: string;
    emptyCartError: string;
    errors: {
      name: string;
      phone: string;
      city: string;
      address: string;
      generic: string;
      outOfStock: string;
    };
  };
  thankYou: {
    headline: string;
    subheadline: string;
    orderNumberLabel: string;
    statusLabel: string;
    pendingStatus: string;
    summaryTitle: string;
    customerTitle: string;
    paymentLabel: string;
    codValue: string;
    trackButton: string;
    cancelOrder: string;
    cancelConfirm: string;
    cancelledSuccess: string;
    backToStore: string;
    loading: string;
    notFound: string;
    refreshSafeNote: string;
  };
  track: {
    title: string;
    subtitle: string;
    orderNumberLabel: string;
    tokenLabel: string;
    submit: string;
    notFound: string;
    statusNames: Record<OrderStatus, string>;
    timelineSteps: {
      pending: string;
      confirmed: string;
      shipped: string;
      delivered: string;
    };
  };
  account: {
    title: string;
    subtitle: string;
    loginTab: string;
    registerTab: string;
    recoverTab: string;
    email: string;
    password: string;
    newPassword: string;
    fullName: string;
    phone: string;
    loginButton: string;
    registerButton: string;
    recoverVerifyButton: string;
    recoverResetButton: string;
    recoverHint: string;
    logout: string;
    tabs: {
      profile: string;
      addresses: string;
      orders: string;
      wishlist: string;
    };
    saveProfile: string;
    profileSaved: string;
    addAddress: string;
    addressLabel: string;
    addressStreet: string;
    deleteAddress: string;
    noAddresses: string;
    noOrders: string;
    noWishlist: string;
  };
  policies: {
    title: string;
    draftNotice: string;
    lastUpdated: string;
    slugs: Record<PolicySlug, string>;
    contactPageTitle: string;
    sizeGuidePageTitle: string;
  };
  admin: {
    title: string;
    subtitle: string;
    claimTitle: string;
    claimDesc: string;
    loginTitle: string;
    loginDesc: string;
    ownerMode: string;
    staffMode: string;
    staffEmailLabel: string;
    passcodeLabel: string;
    claimButton: string;
    loginButton: string;
    logout: string;
    tabs: {
      analytics: string;
      design: string;
      inventory: string;
      orders: string;
      shipping: string;
      coupons: string;
      media: string;
      reviews: string;
      policies: string;
      seo: string;
      staff: string;
      settings: string;
      domain: string;
    };
    previewStore: string;
    uploadImage: string;
    uploading: string;
    restoreBackup: string;
    changePasscodeTitle: string;
    newPasscodePlaceholder: string;
    changePasscodeBtn: string;
    revenueMad: string;
    activeOrders: string;
    pendingOrders: string;
    deliveredOrders: string;
    avgOrder: string;
    stockUnits: string;
    salesByColor: string;
    noSalesYet: string;
    categoriesTitle: string;
    addCategory: string;
    productInfoTitle: string;
    productTitleLabel: string;
    productSubtitleLabel: string;
    productDescLabel: string;
    sizeGuideEditorTitle: string;
    colorAnglesTitle: string;
    addAngleBtn: string;
    pickFromLibrary: string;
    ordersTitle: string;
    customersTitle: string;
    noCustomers: string;
    addCity: string;
    addCoupon: string;
    couponCode: string;
    couponMinOrder: string;
    couponActive: string;
    mediaLibraryTitle: string;
    addMediaBtn: string;
    approveBtn: string;
    hideBtn: string;
    legalDraftCheckbox: string;
    seoTitleLabel: string;
    seoDescLabel: string;
    seoKeywordsLabel: string;
    seoOgLabel: string;
    addStaffTitle: string;
    staffListTitle: string;
    generalTitle: string;
    codEnabled: string;
    guestCheckout: string;
    autoApproveReviews: string;
    floatingWhatsapp: string;
    backupsTitle: string;
    noBackups: string;
    activeLabel: string;
    inactiveLabel: string;
    designBuilder: {
      presetsTitle: string;
      logoSectionTitle: string;
      emblemUrlLabel: string;
      fullLightLogoLabel: string;
      fullDarkLogoLabel: string;
      taglineLabel: string;
      logoHeightLabel: string;
      showWordmarkLabel: string;
      themeColorsTitle: string;
      canvasBgLabel: string;
      surfaceBgLabel: string;
      inkColorLabel: string;
      darkBgLabel: string;
      borderColorLabel: string;
      accentColorLabel: string;
      buttonRadiusLabel: string;
      radiusPill: string;
      radiusRounded: string;
      radiusSquare: string;
      sectionsOrderTitle: string;
      sectionsOrderHint: string;
      moveUp: string;
      moveDown: string;
      visible: string;
      copyOverridesTitle: string;
      quickHeadingLabel: string;
      quickDescLabel: string;
      midBannerImgLabel: string;
      midBannerTitleLabel: string;
      detailsTitleLabel: string;
      detailsDescLabel: string;
      faqEditorTitle: string;
      addFaq: string;
      sectionNames: Record<
        | 'hero'
        | 'trustStrip'
        | 'quickConfigure'
        | 'midBanner'
        | 'detailsSplit'
        | 'anglesGallery'
        | 'catalog'
        | 'video'
        | 'stepsGuide'
        | 'faq'
        | 'reviews',
        string
      >;
    };
    saveChanges: string;
    savedSuccess: string;
    createBackup: string;
    backupCreated: string;
    basePrice: string;
    comparePrice: string;
    maxOrderQty: string;
    stockMatrixTitle: string;
    colorEnabled: string;
    imageUrlLabel: string;
    slidesTitle: string;
    addSlide: string;
    removeSlide: string;
    videoTitle: string;
    videoUrlLabel: string;
    defaultFeeLabel: string;
    freeThresholdLabel: string;
    cityFeeLabel: string;
    cityFreeToggle: string;
    ordersEmpty: string;
    orderStatusLabel: string;
    contactTitle: string;
    phoneLabel: string;
    whatsappLabel: string;
    emailLabel: string;
    instagramLabel: string;
    tiktokLabel: string;
    announcementLabel: string;
    permissionLabels: Record<StaffPermission, string>;
  };
  footer: {
    tagline: string;
    shopLinks: string;
    legalLinks: string;
    supportLinks: string;
    contactHeading: string;
    currencyNote: string;
    whatsappCta: string;
    rights: string;
  };
  cloneSections: {
    navDetails: string;
    navAdvice: string;
    heroCta: string;
    quickBadge: string;
    quickCaptionTitle: string;
    quickCaptionSub: string;
    quickCaptionMeta: string;
    quickHeading: string;
    quickDesc: string;
    quickPerPair: string;
    quickShippingNote: string;
    quickChooseColor: string;
    quickChooseSize: string;
    quickHelpLink: string;
    midTitle: string;
    detailsKicker: string;
    detailsTitle: string;
    detailsDesc: string;
    detailsCaption: string;
    detailsBullets: Array<{ title: string; desc: string }>;
    anglesKicker: string;
    anglesHeading: string;
    anglesLabels: string[];
    stepsKicker: string;
    stepsHeading: string;
    stepsSub: string;
    stepsList: Array<{ title: string; desc: string }>;
    faqKicker: string;
    faqHeadingLine1: string;
    faqHeadingLine2: string;
    faqContactLink: string;
    faqItems: Array<{ q: string; a: string }>;
    pdpTotalLabel: string;
    pdpAccordions: Array<{ title: string; body: string }>;
    pdpStickyPairWord: string;
  };
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  ar: {
    dir: 'rtl',
    brand: 'MIPS STORE',
    nav: {
      catalog: 'الكاتالوغ',
      collections: 'التشكيلات',
      product: 'الصابو',
      sizeGuide: 'دليل المقاسات',
      policies: 'السياسات',
      track: 'تتبع طلباتي',
      account: 'حسابي',
      admin: 'الإدارة',
      wishlist: 'المفضلة',
      searchPlaceholder: 'ابحث عن لون أو موديل...',
      cart: 'السلة',
      openMenu: 'فتح القائمة',
      closeMenu: 'إغلاق القائمة',
    },
    filters: {
      all: 'الكل',
      classic: 'كلاسيكي',
      earth: 'ترابي',
      neutral: 'محايد',
      newArrivals: 'وصل حديثاً',
      featured: 'الأكثر طلباً',
      sortLabel: 'الترتيب',
      sortFeatured: 'المميزة',
      sortPriceAsc: 'الثمن: من الأقل للأعلى',
      sortPriceDesc: 'الثمن: من الأعلى للأقل',
      sortStock: 'الأكثر توفراً',
      noResults: 'لا توجد نتائج مطابقة لبحثك.',
    },
    trust: {
      codTitle: 'الدفع عند الاستلام',
      codDesc: 'خلّص نقداً عند استلام طلبك بالدرهم المغربي',
      stitchTitle: 'خياطة متقنة 360°',
      stitchDesc: 'مخيط من الجناب بالكامل لضمان المتانة',
      exchangeTitle: 'تبديل المقاس',
      exchangeDesc: 'مرافقة سريعة لتغيير المقاس وفق سياسة الإرجاع',
      deliveryTitle: 'توصيل لجميع المدن',
      deliveryDesc: 'إرسال منظم عبر مختلف مدن المغرب حسب المدينة',
    },
    catalog: {
      kicker: 'تشكيلة MIPS STORE',
      heading: 'اختر لون الصابو المفضل لديك',
      subheading: 'جلد سويد طبيعي مع نعل فلين مريح وخياطة متينة تدوم طويلاً.',
      inStock: 'متوفر',
      outOfStock: 'غير متوفر حالياً',
      lowStock: 'كمية محدودة',
      selectColorSize: 'اختر اللون والمقاس',
      viewProduct: 'معاينة واختيار المقاس',
      mad: 'درهم',
      colorsCount: '5 ألوان أصلية',
      newArrivalTag: 'جديد',
      featuredTag: 'مميز',
      signatureTag: 'أصلي',
      addWishlist: 'أضف للمفضلة',
      removeWishlist: 'إزالة من المفضلة',
    },
    pdp: {
      backToCatalog: 'الرجوع إلى الكاتالوغ',
      colorLabel: 'اللون المختار',
      sizeLabel: 'اختر المقاس',
      sizeGuide: 'مقاسات مضبوطة (40 إلى 44)',
      openSizeGuide: 'دليل المقاسات',
      sizeGuideEu: 'المقاس (EU)',
      sizeGuideCm: 'طول القدم (سم)',
      sizeGuideNote: 'قِس طول قدمك من الكعب إلى أطول إصبع واختر المقاس الأقرب.',
      quantityLabel: 'الكمية',
      maxAllowedHint: 'الحد الأقصى للطلب:',
      stockAvailable: 'متوفر في المخزون:',
      outOfStockVariant: 'هذا المقاس غير متوفر لهذا اللون حالياً',
      addToCart: 'أضف للسلة',
      orderNow: 'اطلب الآن',
      addedFeedback: 'تمت الإضافة إلى السلة',
      zoomHint: 'مرّر أو انقر للتكبير',
      closeZoom: 'إغلاق التكبير',
      stitchingBadge: 'خياطة يدوية محيطة بالنعل',
      codNote: 'الدفع نقداً عند الاستلام بالدرهم المغربي',
      freeDeliveryNote: 'مصاريف التوصيل تحسب حسب إعدادات المدن في المتجر',
      specsTitle: 'تفاصيل الصناعة والخامة',
      specUpper: 'الجزء العلوي: جلد سويد ناعم ومريح للقدم',
      specSole: 'النعل الداخلي: فلين طبيعي مبطن يمتص الصدمات',
      specStitching: 'الخياطة: خياطة دائرية كاملة تضمن المتانة',
      specBuckle: 'الإبزيم: معدن مصقول قابل للتعديل',
    },
    reviews: {
      heading: 'آراء الزبناء',
      subheading: 'تقييمات حقيقية حول راحة وجودة صابو MIPS STORE.',
      noReviews: 'لا توجد تقييمات معتمدة بعد. كن أول من يشارك رأيه.',
      writeReview: 'أضف تقييمك',
      yourName: 'الاسم',
      rating: 'التقييم',
      comment: 'تعليقك',
      submit: 'إرسال التقييم',
      submittedNotice: 'تم استلام تقييمك بنجاح.',
    },
    video: {
      kicker: 'من ورشة MIPS STORE',
      play: 'تشغيل العرض',
      pause: 'إيقاف مؤقت',
      highlight1Title: 'تشكيل الجلد الطبيعي',
      highlight1Desc: 'جلد سويد مختار بعناية يأخذ شكل القدم بسرعة.',
      highlight2Title: 'خياطة متينة حول النعل',
      highlight2Desc: 'كل زوج مخيط بإتقان لتفادي التمزق مع الاستعمال اليومي.',
      highlight3Title: 'راحة طبية طوال اليوم',
      highlight3Desc: 'نعل فلين مريح مثالي للعمل، المنزل، والتنقل اليومي.',
    },
    cart: {
      title: 'سلة المشتريات',
      emptyTitle: 'سلتك فارغة حالياً',
      emptyDesc: 'اختر اللون والمقاس المناسبين لك لإتمام الطلب.',
      browseClogs: 'تصفح الألوان',
      color: 'اللون',
      size: 'المقاس',
      subtotal: 'المجموع الفرعي',
      shippingNote: 'يتم احتساب مصاريف التوصيل حسب المدينة في صفحة التأكيد.',
      proceedCheckout: 'إتمام الطلب الآن',
      remove: 'حذف',
      continueShopping: 'مواصلة التسوق',
    },
    checkout: {
      title: 'تأكيد الطلب السريع',
      subtitle: 'اطلب كزائر بدون حساب أو بحسابك الشخصي — الدفع عند الاستلام فقط.',
      guestBadge: 'طلب مباشر بدون حساب',
      signedInBadge: 'متصل بحسابك',
      savedAddressesLabel: 'العناوين المحفوظة',
      couponLabel: 'كود الخصم',
      couponPlaceholder: 'أدخل كود التخفيض',
      applyCoupon: 'تطبيق',
      removeCoupon: 'إزالة',
      discountLabel: 'الخصم',
      couponInvalid: 'كود الخصم غير صالح أو لا يستوفي الشروط.',
      couponApplied: 'تم تطبيق كود الخصم بنجاح.',
      fullName: 'الاسم الكامل',
      fullNamePlaceholder: 'مثال: سلمى بناني',
      phone: 'رقم الهاتف',
      phonePlaceholder: '06XXXXXXXX',
      email: 'البريد الإلكتروني (اختياري)',
      emailPlaceholder: 'name@example.com',
      city: 'المدينة',
      selectCity: 'اختر مدينتك',
      address: 'العنوان الكامل للتوصيل',
      addressPlaceholder: 'الحي، الشارع، رقم العمارة أو الدار',
      note: 'ملاحظة إضافية (اختياري)',
      notePlaceholder: 'وقت مناسب للاتصال أو التوصيل...',
      paymentTitle: 'طريقة الدفع',
      paymentCodOnly: 'الدفع عند الاستلام (COD)',
      paymentCodDesc: 'ادفع المبلغ بالدرهم المغربي للموزع عند استلام طلبك وفحصه.',
      summaryTitle: 'ملخص الطلب',
      subtotal: 'ثمن المنتجات',
      shipping: 'مصاريف التوصيل',
      free: 'مجاني',
      total: 'المجموع الواجب دفعه',
      confirmOrder: 'تأكيد الطلب الآن',
      submitting: 'جاري تسجيل الطلب...',
      emptyCartError: 'سلتك فارغة. المرجو اختيار الصابو أولاً.',
      errors: {
        name: 'المرجو إدخال الاسم الكامل (3 أحرف على الأقل).',
        phone: 'المرجو إدخال رقم هاتف مغربي صحيح (مثال: 0663368805).',
        city: 'المرجو اختيار المدينة.',
        address: 'المرجو إدخال عنوان التوصيل.',
        generic: 'تعذر تسجيل الطلب. يرجى التحقق من المعطيات والمحاولة مجدداً.',
        outOfStock: 'الكمية المطلوبة غير متوفرة حالياً في المخزون.',
      },
    },
    thankYou: {
      headline: 'توصلنا بطلبك',
      subheadline: 'شكراً لثقتك في MIPS STORE. سيتصل بك فريقنا قريباً لتأكيد موعد التوصيل.',
      orderNumberLabel: 'رقم الطلب',
      statusLabel: 'حالة الطلب',
      pendingStatus: 'في انتظار التأكيد',
      summaryTitle: 'تفاصيل طلبك المسجل',
      customerTitle: 'معلومات التوصيل',
      paymentLabel: 'طريقة الدفع',
      codValue: 'الدفع عند الاستلام (درهم مغربي)',
      trackButton: 'تتبع طلبك برابط آمن',
      cancelOrder: 'إلغاء الطلب',
      cancelConfirm: 'هل تريد إلغاء هذا الطلب؟',
      cancelledSuccess: 'تم إلغاء الطلب وإرجاع المخزون.',
      backToStore: 'الرجوع للمتجر',
      loading: 'جاري تحميل تفاصيل الطلب...',
      notFound: 'لم يتم العثور على هذا الطلب أو الرابط غير صالح.',
      refreshSafeNote: 'هذا الطلب مسجل بالفعل؛ تحديث الصفحة لا يكرر الطلب.',
    },
    track: {
      title: 'تتبع حالة الطلب',
      subtitle: 'أدخل رقم الطلب ورمز التتبع الآمن لمعرفة آخر تحديث.',
      orderNumberLabel: 'رقم الطلب',
      tokenLabel: 'رمز التتبع الآمن',
      submit: 'تحقق من الحالة',
      notFound: 'تعذر العثور على طلب مطابق لهذه المعطيات.',
      statusNames: {
        pending: 'في انتظار التأكيد',
        confirmed: 'تم تأكيد الطلب',
        shipped: 'في طريق التوصيل',
        delivered: 'تم التسليم بنجاح',
        cancelled: 'ملغى',
      },
      timelineSteps: {
        pending: 'تسجيل الطلب',
        confirmed: 'التأكيد الهاتفي',
        shipped: 'الشحن مع الموزع',
        delivered: 'الاستلام والدفع',
      },
    },
    account: {
      title: 'حساب الزبون',
      subtitle: 'أدِر ملفك الشخصي، عناوين التوصيل المحفوظة، المفضلة، وسجل طلباتك.',
      loginTab: 'تسجيل الدخول',
      registerTab: 'حساب جديد',
      recoverTab: 'استرجاع كلمة المرور',
      email: 'البريد الإلكتروني',
      password: 'كلمة المرور',
      newPassword: 'كلمة المرور الجديدة',
      fullName: 'الاسم الكامل',
      phone: 'رقم الهاتف',
      loginButton: 'دخول',
      registerButton: 'إنشاء الحساب',
      recoverVerifyButton: 'تحقق من الحساب',
      recoverResetButton: 'تحديث كلمة المرور',
      recoverHint: 'للتحقق في المعاينة، أدخل بريدك الإلكتروني ورقم الهاتف المسجل.',
      logout: 'تسجيل الخروج',
      tabs: {
        profile: 'الملف الشخصي',
        addresses: 'العناوين المحفوظة',
        orders: 'طلباتي',
        wishlist: 'المفضلة',
      },
      saveProfile: 'حفظ الملف الشخصي',
      profileSaved: 'تم تحديث بيانات الحساب.',
      addAddress: 'إضافة عنوان جديد',
      addressLabel: 'تسمية العنوان (المنزل / العمل)',
      addressStreet: 'العنوان الكامل',
      deleteAddress: 'حذف',
      noAddresses: 'لا توجد عناوين محفوظة بعد.',
      noOrders: 'لم تقم بأي طلب بعد.',
      noWishlist: 'قائمة المفضلة فارغة.',
    },
    policies: {
      title: 'السياسات والمعلومات القانونية',
      draftNotice: 'مسودة تتطلب مراجعة قانونية قبل النشر التجاري النهائي',
      lastUpdated: 'آخر تحديث:',
      slugs: {
        privacy: 'سياسة الخصوصية',
        terms: 'الشروط والأحكام',
        shipping: 'سياسة الشحن والتوصيل',
        returns: 'سياسة الإرجاع والاستبدال',
        payment: 'سياسة الدفع',
        cookies: 'سياسة ملفات تعريف الارتباط',
        about: 'من نحن',
        faq: 'الأسئلة الشائعة',
      },
      contactPageTitle: 'تواصل معنا',
      sizeGuidePageTitle: 'دليل المقاسات',
    },
    admin: {
      title: 'لوحة إدارة MIPS STORE',
      subtitle: 'إدارة شاملة للمبيعات، المنتجات، المخزون، الطلبات، الزبناء، التوصيل، الكوبونات، والسياسات.',
      claimTitle: 'إعداد رمز المدير لأول مرة',
      claimDesc: 'أنشئ رمز مرور آمن لحماية لوحة تحكم المتجر.',
      loginTitle: 'دخول الإدارة',
      loginDesc: 'سجّل الدخول بصلاحية المدير أو حساب فريق العمل.',
      ownerMode: 'دخول المدير الرئيسي',
      staffMode: 'دخول فريق العمل',
      staffEmailLabel: 'البريد الإلكتروني للموظف',
      passcodeLabel: 'رمز المرور',
      claimButton: 'حفظ رمز الإدارة والدخول',
      loginButton: 'تسجيل الدخول',
      logout: 'تسجيل الخروج',
      tabs: {
        analytics: 'الإحصائيات',
        design: 'تخصيص المتجر واللوجو',
        inventory: 'المنتجات والمخزون',
        orders: 'الطلبات والزبناء',
        shipping: 'الشحن والمدن',
        coupons: 'الكوبونات والعروض',
        media: 'البانرات والميديا',
        reviews: 'التقييمات',
        policies: 'إدارة السياسات',
        seo: 'إعدادات SEO',
        staff: 'فريق العمل والصلاحيات',
        settings: 'الإعدادات والنسخ الاحتياطي',
        domain: 'دومين Cloudflare (مجاني)',
      },
      previewStore: 'معاينة المتجر مباشرة',
      uploadImage: 'رفع صورة من الجهاز',
      uploading: 'جاري الرفع...',
      restoreBackup: 'استرجاع النسخة',
      changePasscodeTitle: 'تغيير رمز دخول المدير',
      newPasscodePlaceholder: 'أدخل الرمز الجديد (4 أحرف على الأقل)',
      changePasscodeBtn: 'تحديث الرمز',
      revenueMad: 'إجمالي المبيعات',
      activeOrders: 'الطلبات النشطة',
      pendingOrders: 'في الانتظار',
      deliveredOrders: 'تم تسليمها',
      avgOrder: 'متوسط الطلب',
      stockUnits: 'المخزون المتاح',
      salesByColor: 'المبيعات حسب اللون',
      noSalesYet: 'لا توجد طلبات مسجلة بعد لعرض الألوان الأكثر طلباً.',
      categoriesTitle: 'التصنيفات',
      addCategory: 'إضافة تصنيف',
      productInfoTitle: 'بيانات الصابو الأساسية (عربي / فرنسي / إنجليزي)',
      productTitleLabel: 'اسم المنتوج',
      productSubtitleLabel: 'العنوان الفرعي',
      productDescLabel: 'الوصف الكامل',
      sizeGuideEditorTitle: 'جدول المقاسات (EU ↔ cm)',
      colorAnglesTitle: 'زوايا الصور لهذا اللون',
      addAngleBtn: 'إضافة صورة',
      pickFromLibrary: 'اختر من المكتبة...',
      ordersTitle: 'الطلبات',
      customersTitle: 'الزبناء المسجلون',
      noCustomers: 'لا يوجد حساب زبون مسجل بعد.',
      addCity: 'إضافة مدينة جديدة',
      addCoupon: 'إضافة كود خصم',
      couponCode: 'الكود',
      couponMinOrder: 'الحد الأدنى (درهم)',
      couponActive: 'نشط',
      mediaLibraryTitle: 'مكتبة الصور واللوغو',
      addMediaBtn: 'إضافة بالرابط',
      approveBtn: 'اعتماد ونشر',
      hideBtn: 'إخفاء',
      legalDraftCheckbox: 'مسودة تتطلب مراجعة قانونية',
      seoTitleLabel: 'عنوان الميتا SEO',
      seoDescLabel: 'وصف الميتا SEO',
      seoKeywordsLabel: 'الكلمات المفتاحية (Keywords)',
      seoOgLabel: 'رابط صورة المشاركة (OG Image)',
      addStaffTitle: 'إضافة موظف أو مشرف جديد',
      staffListTitle: 'قائمة فريق العمل',
      generalTitle: 'الإعدادات العامة للمتجر',
      codEnabled: 'تفعيل الدفع عند الاستلام (COD)',
      guestCheckout: 'السماح بالطلب السريع بدون حساب',
      autoApproveReviews: 'نشر تقييمات الزبناء تلقائياً',
      floatingWhatsapp: 'إظهار زر واتساب العائم',
      backupsTitle: 'النسخ الاحتياطية على السيرفر',
      noBackups: 'لا توجد نسخ احتياطية بعد.',
      activeLabel: 'نشط',
      inactiveLabel: 'معطل',
      designBuilder: {
        presetsTitle: 'قوالب ألوان جاهزة — حوّل شكل المتجر بنقرة واحدة',
        logoSectionTitle: 'هوية المتجر والشعار الشفاف (Logo)',
        emblemUrlLabel: 'رابط أيقونة الشعار (الهيدر)',
        fullLightLogoLabel: 'الشعار الكامل الشفاف للخلفيات الداكنة (الفوتر)',
        fullDarkLogoLabel: 'الشعار الكامل الشفاف للخلفيات الفاتحة',
        taglineLabel: 'العبارة أسفل الشعار',
        logoHeightLabel: 'ارتفاع اللوغو في الهيدر (px)',
        showWordmarkLabel: 'إظهار اسم المتجر بجانب الشعار',
        themeColorsTitle: 'ألوان المتجر وشكل الأزرار',
        canvasBgLabel: 'لون الخلفية الرئيسية',
        surfaceBgLabel: 'لون البطاقات والأقسام الدافئة',
        inkColorLabel: 'لون النص والأزرار الرئيسية',
        darkBgLabel: 'لون الشريط العلوي والفوتر الداكن',
        borderColorLabel: 'لون الحدود والفواصل',
        accentColorLabel: 'لون اللمسة الذهبية',
        buttonRadiusLabel: 'شكل حواف الأزرار',
        radiusPill: 'دائري بالكامل (Pill)',
        radiusRounded: 'ناعم (Rounded)',
        radiusSquare: 'حاد عصري (Minimal)',
        sectionsOrderTitle: 'تنظيم وإخفاء أقسام الصفحة الرئيسية',
        sectionsOrderHint: 'يمكنك تفعيل أو إخفاء أي قسم وتغيير ترتيبه في الواجهة.',
        moveUp: 'لأعلى',
        moveDown: 'لأسفل',
        visible: 'ظاهر',
        copyOverridesTitle: 'تعديل نصوص الصفحة الرئيسية والأسئلة الشائعة',
        quickHeadingLabel: 'عنوان البطاقة التفاعلية السريعة',
        quickDescLabel: 'وصف البطاقة التفاعلية السريعة',
        midBannerImgLabel: 'صورة البانر الأوسط',
        midBannerTitleLabel: 'عنوان البانر الأوسط',
        detailsTitleLabel: 'عنوان قسم الجودة والخياطة',
        detailsDescLabel: 'وصف قسم الجودة والخياطة',
        faqEditorTitle: 'بنود الأسئلة الشائعة (FAQ)',
        addFaq: 'إضافة سؤال جديد',
        sectionNames: {
          hero: 'السلايدر الرئيسي (Hero)',
          trustStrip: 'شريط المميزات الأربعة',
          quickConfigure: 'البطاقة التفاعلية + اختيار اللون',
          midBanner: 'البانر الأوسط الفاصل',
          detailsSplit: 'قسم التفاصيل والخياطة 360°',
          anglesGallery: 'معرض الزوايا الداكن (6 صور)',
          catalog: 'كتالوج الألوان والفلاتر',
          video: 'فيديو العرض والحرفية',
          stepsGuide: 'خطوات الطلب الأربع',
          faq: 'الأسئلة الشائعة (FAQ)',
          reviews: 'تقييمات الزبناء',
        },
      },
      saveChanges: 'حفظ التغييرات',
      savedSuccess: 'تم حفظ التعديلات بنجاح',
      createBackup: 'إنشاء نسخة احتياطية الآن',
      backupCreated: 'تم حفظ نسخة احتياطية آمنة في السيرفر',
      basePrice: 'الثمن الحالي (درهم)',
      comparePrice: 'الثمن قبل التخفيض (درهم)',
      maxOrderQty: 'الحد الأقصى للكمية لكل طلب',
      stockMatrixTitle: 'المخزون حسب اللون والمقاس',
      colorEnabled: 'مفعل في المتجر',
      imageUrlLabel: 'رابط الصورة',
      slidesTitle: 'صور ونصوص السلايدر الرئيسي',
      addSlide: 'إضافة شريحة',
      removeSlide: 'حذف',
      videoTitle: 'إعدادات الفيديو في الصفحة الرئيسية',
      videoUrlLabel: 'رابط الفيديو (MP4 أو WebM)',
      defaultFeeLabel: 'ثمن التوصيل الافتراضي (درهم)',
      freeThresholdLabel: 'توصيل مجاني ابتداءً من (درهم)',
      cityFeeLabel: 'ثمن التوصيل (درهم)',
      cityFreeToggle: 'توصيل مجاني',
      ordersEmpty: 'لا توجد طلبات مسجلة بعد.',
      orderStatusLabel: 'تغيير الحالة',
      contactTitle: 'معلومات التواصل وإعلان المتجر',
      phoneLabel: 'الهاتف',
      whatsappLabel: 'واتساب',
      emailLabel: 'البريد الإلكتروني',
      instagramLabel: 'إنستغرام',
      tiktokLabel: 'تيك توك',
      announcementLabel: 'شريط الإعلان العلوي',
      permissionLabels: {
        analytics: 'الإحصائيات',
        catalog: 'المنتجات والمخزون',
        orders: 'الطلبات والزبناء',
        shipping: 'مناطق الشحن',
        marketing: 'الكوبونات والميديا والتقييمات',
        policies: 'إدارة السياسات',
        seo: 'إعدادات SEO',
        staff: 'إدارة فريق العمل',
        settings: 'الإعدادات العامة والنسخ الاحتياطي',
      },
    },
    footer: {
      tagline: 'صابو مغربي بالجلد الطبيعي والفلين، مصمم للراحة اليومية والخياطة المتقنة.',
      shopLinks: 'التسوق',
      legalLinks: 'السياسات القانونية',
      supportLinks: 'خدمة الزبناء',
      contactHeading: 'تواصل معنا',
      currencyNote: 'المغرب · الدفع عند الاستلام بالدرهم المغربي (MAD)',
      whatsappCta: 'تواصل عبر واتساب',
      rights: '© 2026 MIPS STORE. جميع الحقوق محفوظة.',
    },
    cloneSections: {
      navDetails: 'التفاصيل',
      navAdvice: 'تحتاج مساعدة؟',
      heroCta: 'اختر زوجك الآن',
      quickBadge: 'صابو مريح 360°',
      quickCaptionTitle: 'خياطة متينة على كامل المحيط.',
      quickCaptionSub: 'خياطة حقيقية متقنة، وليس مجرد لصق.',
      quickCaptionMeta: '5 ألوان أصلية  |  مقاسات 40 إلى 44',
      quickHeading: 'الراحة، تحت قدميك.',
      quickDesc: 'صابو بإبزيم عملي وأنيق، مريح للارتداء اليومي.',
      quickPerPair: 'للزوج',
      quickShippingNote: 'التوصيل حسب إعدادات المدينة',
      quickChooseColor: 'لونك المختار',
      quickChooseSize: 'اختيار المقاس والطلب',
      quickHelpLink: 'لديك سؤال؟ تواصل معنا.',
      midTitle: 'راحتك، في كل يوم.',
      detailsKicker: 'الجودة تظهر في التفاصيل',
      detailsTitle: 'مخيط بالكامل. مصنوع ليدوم.',
      detailsDesc: 'خياطة محيطة بالنعل تضمن ثباتاً أكبر ومتانة يومية مع جلد السويد الطبيعي ونعل الفلين.',
      detailsCaption: 'تفاصيل الخياطة المتقنة لصابو MIPS STORE.',
      detailsBullets: [
        { title: 'خياطة على كامل المحيط', desc: 'النعل مخيط من الجوانب كلها لضمان المتانة.' },
        { title: 'راحتك طوال اليوم', desc: 'صابو عملي سهل الارتداء في العمل والمنزل.' },
        { title: 'توصيل لجميع المدن', desc: 'تغطية شاملة لمختلف مدن المغرب حسب التسعيرة المعلنة.' },
      ],
      anglesKicker: 'الموديل من جميع الزوايا',
      anglesHeading: 'اكتشف تفاصيل الصابو عن قرب',
      anglesLabels: ['الصابو البيج (يمين ويسار)', 'الصابو الأسود (يمين ويسار)', 'الصابو الزيتوني (يمين ويسار)', 'الصابو الرمادي (يمين ويسار)', 'الصابو البني (يمين ويسار)', 'تفاصيل الإبزيم والسويد'],
      stepsKicker: 'طلبك في خطوات واضحة',
      stepsHeading: 'كيف تختار الصابو المناسب؟',
      stepsSub: 'لونك المفضل، مقاسك، ومعلومات التوصيل فقط.',
      stepsList: [
        { title: 'اختر اللون المفضل', desc: 'البيج، الأسود، الزيتوني، البني أو الرمادي.' },
        { title: 'حدد مقاسك بدقة', desc: 'من 40 إلى 44 مع دليل المقاسات بالسنتمتر.' },
        { title: 'أدخل بيانات التوصيل', desc: 'الاسم الكامل، رقم الهاتف، المدينة والعنوان.' },
        { title: 'راجع طلبك وأكّده', desc: 'معاينة اللون، الكمية والمبلغ النهائي قبل التأكيد.' },
      ],
      faqKicker: 'قبل الاختيار',
      faqHeadingLine1: 'أسئلتكم.',
      faqHeadingLine2: 'إجاباتنا.',
      faqContactLink: 'تواصل معنا',
      faqItems: [
        { q: 'هل الصابو مخيط أم ملصوق فقط؟', a: 'صابو MIPS STORE مخيط بالكامل حول النعل (خياطة 360°) لمتانة أطول في الاستعمال اليومي.' },
        { q: 'ما هي طريقة الدفع المتاحة؟', a: 'الدفع نقداً عند الاستلام (COD) بالدرهم المغربي مباشرة عند استلام الطلب من الموزع.' },
        { q: 'ما هي المقاسات المتوفرة؟', a: 'نوفر المقاسات من EU 40 إلى EU 44، ويمكنك مراجعة دليل المقاسات بالسنتمتر في صفحة المنتوج.' },
        { q: 'كيف أختار اللون المناسب؟', a: 'يمكنك المعاينة وتبديل الصور من 5 ألوان: البيج، الأسود، الزيتوني، البني والرمادي.' },
        { q: 'كيف أختار المقاس المناسب لي؟', a: 'اعتمد مقاسك المعتاد أو قس طول القدم بالسنتمتر وقارنه بجدول دليل المقاسات.' },
        { q: 'هل الشحن يشمل مدن المغرب؟', a: 'نعم، تتوفر الطلبات لمختلف المدن المغربية وفق إعدادات الشحن والأسعار المحددة في صفحة الطلب.' },
        { q: 'ما هي سياسة تبديل المقاس؟', a: 'يمكن طلب تبديل المقاس أو الإرجاع وفق الشروط الموضحة في صفحة سياسة الإرجاع.' },
        { q: 'كيف أتتبع طلبي بعد التأكيد؟', a: 'ستحصل على رقم طلب ورابط تتبع آمن فور تأكيد الطلب لمراجعة حالة طلبك في أي وقت.' },
      ],
      pdpTotalLabel: 'المجموع',
      pdpAccordions: [
        { title: 'خياطة 360° متينة', body: 'كل زوج من صابو MIPS STORE يجمع بين جلد السويد ونعل الفلين الطبيعي مع خياطة محيطة تزيد من عمر الحذاء.' },
        { title: 'المواصفات والمواد', body: 'جلد سويد ناعم، نعل داخلي مريح من الفلين الطبيعي، إبزيم معدني قابل للتعديل، ونعل خارجي ثابت.' },
        { title: 'الشحن والتوصيل بالمغرب', body: 'تُحتسب مصاريف الشحن وعتبة التوصيل المجاني بدقة في صفحة الدفع حسب المدينة المختارة وإعدادات الإدارة.' },
        { title: 'تبديل المقاس والإرجاع', body: 'مرافقة واضحة لتبديل المقاس وفق الشروط المعلنة في صفحة سياسة الإرجاع والاستبدال.' },
        { title: 'هل تحتاج استشارة؟', body: 'فريق MIPS STORE رهن إشارتك عبر واتساب +212663368805 أو البريد mipsstore.ma@gmail.com.' },
      ],
      pdpStickyPairWord: 'زوج',
    },
  },
  fr: {
    dir: 'ltr',
    brand: 'MIPS STORE',
    nav: {
      catalog: 'Catalogue',
      collections: 'Collections',
      product: 'Le Sabot',
      sizeGuide: 'Pointures',
      policies: 'Politiques',
      track: 'Suivre ma commande',
      account: 'Mon Compte',
      admin: 'Admin',
      wishlist: 'Favoris',
      searchPlaceholder: 'Rechercher une couleur...',
      cart: 'Panier',
      openMenu: 'Ouvrir le menu',
      closeMenu: 'Fermer le menu',
    },
    filters: {
      all: 'Tous',
      classic: 'Classique',
      earth: 'Terre',
      neutral: 'Neutre',
      newArrivals: 'Nouveautés',
      featured: 'Vedettes',
      sortLabel: 'Trier',
      sortFeatured: 'Sélection',
      sortPriceAsc: 'Prix croissant',
      sortPriceDesc: 'Prix décroissant',
      sortStock: 'Disponibilité',
      noResults: 'Aucun modèle ne correspond à votre recherche.',
    },
    trust: {
      codTitle: 'Paiement à la livraison',
      codDesc: 'Réglez en espèces à la réception en MAD',
      stitchTitle: 'Couture 360° renforcée',
      stitchDesc: 'Véritable couture périmétrique durable',
      exchangeTitle: 'Échange de pointure',
      exchangeDesc: 'Assistance rapide selon notre politique de retour',
      deliveryTitle: 'Livraison au Maroc',
      deliveryDesc: 'Tarifs et délais configurables par ville',
    },
    catalog: {
      kicker: 'COLLECTION MIPS STORE',
      heading: 'Choisissez votre couleur',
      subheading: 'Suède véritable, semelle anatomique en liège et couture intégrale.',
      inStock: 'En stock',
      outOfStock: 'Rupture de stock',
      lowStock: 'Stock limité',
      selectColorSize: 'Choisir couleur & pointure',
      viewProduct: 'Voir le sabot',
      mad: 'MAD',
      colorsCount: '5 coloris signature',
      newArrivalTag: 'Nouveau',
      featuredTag: 'Vedette',
      signatureTag: 'Signature',
      addWishlist: 'Ajouter aux favoris',
      removeWishlist: 'Retirer des favoris',
    },
    pdp: {
      backToCatalog: 'Retour au catalogue',
      colorLabel: 'Couleur sélectionnée',
      sizeLabel: 'Votre pointure',
      sizeGuide: 'Pointures EU (40 à 44)',
      openSizeGuide: 'Guide des pointures',
      sizeGuideEu: 'Pointure (EU)',
      sizeGuideCm: 'Longueur du pied (cm)',
      sizeGuideNote: 'Mesurez votre pied du talon à l’orteil le plus long pour choisir la pointure exacte.',
      quantityLabel: 'Quantité',
      maxAllowedHint: 'Maximum par commande :',
      stockAvailable: 'En stock :',
      outOfStockVariant: 'Cette pointure est épuisée pour cette couleur',
      addToCart: 'Ajouter au panier',
      orderNow: 'Commander maintenant',
      addedFeedback: 'Ajouté au panier',
      zoomHint: 'Survolez ou cliquez pour zoomer',
      closeZoom: 'Fermer le zoom',
      stitchingBadge: 'Couture intégrale autour de la semelle',
      codNote: 'Paiement à la livraison uniquement en Dirhams (MAD)',
      freeDeliveryNote: 'Livraison calculée selon la ville et les réglages boutique',
      specsTitle: 'Détails de fabrication',
      specUpper: 'Tige : Cuir suède souple et respirant',
      specSole: 'Semelle : Liège naturel ergonomique',
      specStitching: 'Finition : Couture périmétrique haute résistance',
      specBuckle: 'Boucle : Métal brossé réglable',
    },
    reviews: {
      heading: 'Avis clients',
      subheading: 'Retours vérifiés sur le confort et la finition MIPS STORE.',
      noReviews: 'Aucun avis approuvé pour le moment.',
      writeReview: 'Laisser un avis',
      yourName: 'Votre nom',
      rating: 'Note',
      comment: 'Commentaire',
      submit: 'Publier l’avis',
      submittedNotice: 'Votre avis a bien été enregistré.',
    },
    video: {
      kicker: 'ATELIER MIPS STORE',
      play: 'Lire la vidéo',
      pause: 'Pause',
      highlight1Title: 'Suède sélectionné',
      highlight1Desc: 'Un toucher velouté qui épouse naturellement le pied.',
      highlight2Title: 'Couture tout autour',
      highlight2Desc: 'Solidité durable sur tout le pourtour de la semelle.',
      highlight3Title: 'Confort quotidien',
      highlight3Desc: 'Pensé pour marcher et rester debout sans fatigue.',
    },
    cart: {
      title: 'Votre panier',
      emptyTitle: 'Votre panier est vide',
      emptyDesc: 'Sélectionnez une couleur et une pointure pour commander.',
      browseClogs: 'Découvrir les sabots',
      color: 'Couleur',
      size: 'Pointure',
      subtotal: 'Sous-total',
      shippingNote: 'Les frais de livraison sont calculés selon votre ville au Checkout.',
      proceedCheckout: 'Passer à la commande',
      remove: 'Retirer',
      continueShopping: 'Continuer mes achats',
    },
    checkout: {
      title: 'Finaliser votre commande',
      subtitle: 'Commandez en invité ou avec votre compte — Paiement à la livraison uniquement.',
      guestBadge: 'Commande sans compte',
      signedInBadge: 'Connecté à votre compte',
      savedAddressesLabel: 'Adresses enregistrées',
      couponLabel: 'Code promo',
      couponPlaceholder: 'Ex: MIPS10',
      applyCoupon: 'Appliquer',
      removeCoupon: 'Retirer',
      discountLabel: 'Remise',
      couponInvalid: 'Code promo invalide ou conditions non remplies.',
      couponApplied: 'Code promo appliqué.',
      fullName: 'Nom complet',
      fullNamePlaceholder: 'Ex: Salma Bennani',
      phone: 'Téléphone',
      phonePlaceholder: '06XXXXXXXX',
      email: 'E-mail (optionnel)',
      emailPlaceholder: 'nom@exemple.com',
      city: 'Ville',
      selectCity: 'Choisissez votre ville',
      address: 'Adresse de livraison',
      addressPlaceholder: 'Quartier, rue, numéro d’immeuble',
      note: 'Note de livraison (optionnel)',
      notePlaceholder: 'Disponibilité ou indication pour le livreur...',
      paymentTitle: 'Mode de paiement',
      paymentCodOnly: 'Paiement à la livraison (Espèces)',
      paymentCodDesc: 'Payez en Dirhams marocains directement au livreur à la réception.',
      summaryTitle: 'Résumé de la commande',
      subtotal: 'Sous-total',
      shipping: 'Livraison',
      free: 'Gratuite',
      total: 'Total à payer',
      confirmOrder: 'Confirmer la commande',
      submitting: 'Enregistrement...',
      emptyCartError: 'Votre panier est vide.',
      errors: {
        name: 'Veuillez saisir votre nom complet (min. 3 caractères).',
        phone: 'Veuillez saisir un numéro marocain valide (ex: 0663368805).',
        city: 'Veuillez sélectionner votre ville.',
        address: 'Veuillez indiquer votre adresse complète.',
        generic: 'Impossible d’enregistrer la commande. Vérifiez vos informations.',
        outOfStock: 'La quantité demandée dépasse le stock disponible.',
      },
    },
    thankYou: {
      headline: 'Nous avons bien reçu votre commande',
      subheadline: 'Merci pour votre confiance chez MIPS STORE. Notre équipe vous contactera sous peu pour confirmer la livraison.',
      orderNumberLabel: 'Numéro de commande',
      statusLabel: 'Statut actuel',
      pendingStatus: 'En attente de confirmation',
      summaryTitle: 'Récapitulatif enregistré',
      customerTitle: 'Coordonnées de livraison',
      paymentLabel: 'Paiement',
      codValue: 'À la livraison (MAD)',
      trackButton: 'Suivre ma commande (lien sécurisé)',
      cancelOrder: 'Annuler la commande',
      cancelConfirm: 'Confirmer l’annulation de cette commande ?',
      cancelledSuccess: 'Commande annulée et stock restauré.',
      backToStore: 'Retour à la boutique',
      loading: 'Chargement de votre commande...',
      notFound: 'Commande introuvable ou lien de suivi invalide.',
      refreshSafeNote: 'Commande enregistrée : actualiser cette page ne crée pas de doublon.',
    },
    track: {
      title: 'Suivi de commande',
      subtitle: 'Consultez l’état de votre commande en temps réel.',
      orderNumberLabel: 'Numéro de commande',
      tokenLabel: 'Jeton sécurisé',
      submit: 'Consulter',
      notFound: 'Aucune commande trouvée pour ces identifiants.',
      statusNames: {
        pending: 'En attente de confirmation',
        confirmed: 'Confirmée',
        shipped: 'En cours de livraison',
        delivered: 'Livrée',
        cancelled: 'Annulée',
      },
      timelineSteps: {
        pending: 'Commande reçue',
        confirmed: 'Confirmation',
        shipped: 'Expédition',
        delivered: 'Livraison & Paiement',
      },
    },
    account: {
      title: 'Espace Client',
      subtitle: 'Gérez votre profil, vos adresses, vos favoris et vos commandes.',
      loginTab: 'Connexion',
      registerTab: 'Créer un compte',
      recoverTab: 'Mot de passe oublié',
      email: 'E-mail',
      password: 'Mot de passe',
      newPassword: 'Nouveau mot de passe',
      fullName: 'Nom complet',
      phone: 'Téléphone',
      loginButton: 'Se connecter',
      registerButton: 'Créer mon compte',
      recoverVerifyButton: 'Vérifier le compte',
      recoverResetButton: 'Réinitialiser le mot de passe',
      recoverHint: 'En mode Preview, vérifiez votre e-mail et votre téléphone enregistré.',
      logout: 'Déconnexion',
      tabs: {
        profile: 'Profil',
        addresses: 'Adresses',
        orders: 'Commandes',
        wishlist: 'Favoris',
      },
      saveProfile: 'Enregistrer le profil',
      profileSaved: 'Profil mis à jour.',
      addAddress: 'Ajouter une adresse',
      addressLabel: 'Libellé (Maison / Bureau)',
      addressStreet: 'Adresse complète',
      deleteAddress: 'Supprimer',
      noAddresses: 'Aucune adresse enregistrée.',
      noOrders: 'Aucune commande passée.',
      noWishlist: 'Votre liste de favoris est vide.',
    },
    policies: {
      title: 'Informations & Politiques Légales',
      draftNotice: 'Brouillon nécessitant une validation juridique avant mise en ligne commerciale',
      lastUpdated: 'Dernière mise à jour :',
      slugs: {
        privacy: 'Politique de confidentialité',
        terms: 'Conditions générales',
        shipping: 'Politique de livraison',
        returns: 'Retours et remboursements',
        payment: 'Politique de paiement',
        cookies: 'Politique de cookies',
        about: 'À propos',
        faq: 'Questions fréquentes',
      },
      contactPageTitle: 'Contactez-nous',
      sizeGuidePageTitle: 'Guide des pointures',
    },
    admin: {
      title: 'Administration MIPS STORE',
      subtitle: 'Analytique, catalogue, stock, commandes, clients, livraison, coupons, politiques et SEO.',
      claimTitle: 'Configuration initiale Admin',
      claimDesc: 'Définissez le code d’accès propriétaire pour sécuriser la gestion du magasin.',
      loginTitle: 'Connexion Administration',
      loginDesc: 'Connectez-vous en tant que propriétaire ou membre de l’équipe.',
      ownerMode: 'Propriétaire',
      staffMode: 'Équipe (Staff)',
      staffEmailLabel: 'E-mail du collaborateur',
      passcodeLabel: 'Code d’accès',
      claimButton: 'Enregistrer et accéder',
      loginButton: 'Se connecter',
      logout: 'Déconnexion',
      tabs: {
        analytics: 'Analytique',
        design: 'Apparence & Sections',
        inventory: 'Produits & Stock',
        orders: 'Commandes & Clients',
        shipping: 'Zones de livraison',
        coupons: 'Coupons & Promos',
        media: 'Bannières & Médias',
        reviews: 'Avis clients',
        policies: 'Politiques légales',
        seo: 'Paramètres SEO',
        staff: 'Équipe & Permissions',
        settings: 'Paramètres & Sauvegarde',
        domain: 'Domaine Cloudflare (Gratuit)',
      },
      previewStore: 'Voir la boutique en direct',
      uploadImage: 'Importer une image',
      uploading: 'Envoi...',
      restoreBackup: 'Restaurer',
      changePasscodeTitle: 'Changer le code d’accès propriétaire',
      newPasscodePlaceholder: 'Nouveau code (min. 4 caractères)',
      changePasscodeBtn: 'Mettre à jour le code',
      revenueMad: 'Chiffre d’affaires',
      activeOrders: 'Commandes actives',
      pendingOrders: 'En attente',
      deliveredOrders: 'Livrées',
      avgOrder: 'Panier moyen',
      stockUnits: 'Stock total',
      salesByColor: 'Ventes par coloris',
      noSalesYet: 'Aucune vente enregistrée pour le moment.',
      categoriesTitle: 'Catégories',
      addCategory: 'Ajouter une catégorie',
      productInfoTitle: 'Informations produit (AR / FR / EN)',
      productTitleLabel: 'Nom du produit',
      productSubtitleLabel: 'Sous-titre',
      productDescLabel: 'Description complète',
      sizeGuideEditorTitle: 'Tableau des pointures (EU ↔ cm)',
      colorAnglesTitle: 'Angles photo pour ce coloris',
      addAngleBtn: 'Ajouter une photo',
      pickFromLibrary: 'Choisir dans la médiathèque...',
      ordersTitle: 'Commandes',
      customersTitle: 'Clients inscrits',
      noCustomers: 'Aucun compte client enregistré pour le moment.',
      addCity: 'Ajouter une ville',
      addCoupon: 'Ajouter un coupon',
      couponCode: 'Code promo',
      couponMinOrder: 'Minimum (MAD)',
      couponActive: 'Actif',
      mediaLibraryTitle: 'Médiathèque & Logos',
      addMediaBtn: 'Ajouter par URL',
      approveBtn: 'Approuver',
      hideBtn: 'Masquer',
      legalDraftCheckbox: 'Brouillon à valider juridiquement',
      seoTitleLabel: 'Balise Meta Title',
      seoDescLabel: 'Balise Meta Description',
      seoKeywordsLabel: 'Mots-clés SEO',
      seoOgLabel: 'Image de partage (OG Image)',
      addStaffTitle: 'Ajouter un collaborateur',
      staffListTitle: 'Membres de l’équipe',
      generalTitle: 'Paramètres généraux de la boutique',
      codEnabled: 'Paiement à la livraison (COD) activé',
      guestCheckout: 'Commande invité autorisée',
      autoApproveReviews: 'Validation automatique des avis',
      floatingWhatsapp: 'Bouton WhatsApp flottant actif',
      backupsTitle: 'Sauvegardes serveur',
      noBackups: 'Aucune sauvegarde disponible.',
      activeLabel: 'Actif',
      inactiveLabel: 'Inactif',
      designBuilder: {
        presetsTitle: 'Thèmes prêts à l’emploi — Transformez la boutique en 1 clic',
        logoSectionTitle: 'Identité & Logo transparent',
        emblemUrlLabel: 'Logo icône (En-tête)',
        fullLightLogoLabel: 'Logo complet transparent texte clair (Pied de page)',
        fullDarkLogoLabel: 'Logo complet transparent texte foncé',
        taglineLabel: 'Slogan sous le logo',
        logoHeightLabel: 'Hauteur du logo dans l’en-tête (px)',
        showWordmarkLabel: 'Afficher le nom de marque à côté du logo',
        themeColorsTitle: 'Palette & Style des boutons',
        canvasBgLabel: 'Arrière-plan principal',
        surfaceBgLabel: 'Cartes & sections douces',
        inkColorLabel: 'Texte principal & boutons',
        darkBgLabel: 'Bandeaux & pied de page foncés',
        borderColorLabel: 'Bordures & séparateurs',
        accentColorLabel: 'Accent doré',
        buttonRadiusLabel: 'Forme des boutons',
        radiusPill: 'Pilule arrondie (Pill)',
        radiusRounded: 'Arrondi doux',
        radiusSquare: 'Minimal net',
        sectionsOrderTitle: 'Ordre & visibilité de la page d’accueil',
        sectionsOrderHint: 'Activez/masquez chaque section et ajustez l’ordre d’affichage.',
        moveUp: 'Monter',
        moveDown: 'Descendre',
        visible: 'Visible',
        copyOverridesTitle: 'Textes éditoriaux & FAQ personnalisés',
        quickHeadingLabel: 'Titre carte de configuration rapide',
        quickDescLabel: 'Description carte de configuration rapide',
        midBannerImgLabel: 'Image bannière intermédiaire',
        midBannerTitleLabel: 'Titre bannière intermédiaire',
        detailsTitleLabel: 'Titre section Détails & Couture',
        detailsDescLabel: 'Description section Détails & Couture',
        faqEditorTitle: 'Questions fréquentes (FAQ)',
        addFaq: 'Ajouter une question',
        sectionNames: {
          hero: 'Hero Carrousel principal',
          trustStrip: 'Bandeau des 4 garanties',
          quickConfigure: 'Carte interactive + choix rapide',
          midBanner: 'Bannière intermédiaire',
          detailsSplit: 'Section Détails & Couture 360°',
          anglesGallery: 'Galerie sombre 6 angles',
          catalog: 'Catalogue & Filtres',
          video: 'Vidéo de démonstration',
          stepsGuide: 'Guide en 4 étapes',
          faq: 'Questions fréquentes (FAQ)',
          reviews: 'Avis clients',
        },
      },
      saveChanges: 'Enregistrer',
      savedSuccess: 'Modifications enregistrées',
      createBackup: 'Créer une sauvegarde',
      backupCreated: 'Sauvegarde enregistrée sur le serveur',
      basePrice: 'Prix actuel (MAD)',
      comparePrice: 'Ancien prix (MAD)',
      maxOrderQty: 'Quantité max par commande',
      stockMatrixTitle: 'Stock par couleur et pointure',
      colorEnabled: 'Actif en boutique',
      imageUrlLabel: 'URL de l’image',
      slidesTitle: 'Diapositives du Hero Carousel',
      addSlide: 'Ajouter une diapositive',
      removeSlide: 'Supprimer',
      videoTitle: 'Vidéo sur la page d’accueil',
      videoUrlLabel: 'URL vidéo (MP4 / WebM)',
      defaultFeeLabel: 'Tarif par défaut (MAD)',
      freeThresholdLabel: 'Livraison gratuite dès (MAD)',
      cityFeeLabel: 'Frais (MAD)',
      cityFreeToggle: 'Gratuit',
      ordersEmpty: 'Aucune commande enregistrée pour le moment.',
      orderStatusLabel: 'Statut',
      contactTitle: 'Coordonnées et bandeau d’annonce',
      phoneLabel: 'Téléphone',
      whatsappLabel: 'WhatsApp',
      emailLabel: 'E-mail',
      instagramLabel: 'Instagram',
      tiktokLabel: 'TikTok',
      announcementLabel: 'Bandeau d’annonce',
      permissionLabels: {
        analytics: 'Analytique',
        catalog: 'Catalogue & Stock',
        orders: 'Commandes & Clients',
        shipping: 'Livraison',
        marketing: 'Coupons, Médias & Avis',
        policies: 'Politiques légales',
        seo: 'SEO',
        staff: 'Gestion d’équipe',
        settings: 'Paramètres & Sauvegardes',
      },
    },
    footer: {
      tagline: 'Sabots en suède véritable et liège naturel, cousus pour un confort durable au Maroc.',
      shopLinks: 'Boutique',
      legalLinks: 'Mentions & Politiques',
      supportLinks: 'Assistance',
      contactHeading: 'Contact',
      currencyNote: 'Maroc · Paiement à la livraison en Dirhams (MAD)',
      whatsappCta: 'Contacter sur WhatsApp',
      rights: '© 2026 MIPS STORE. Tous droits réservés.',
    },
    cloneSections: {
      navDetails: 'Les détails',
      navAdvice: 'Besoin d’un conseil ?',
      heroCta: 'Choisir ma paire',
      quickBadge: 'Sabot cousu 360°',
      quickCaptionTitle: 'Cousu tout autour.',
      quickCaptionSub: 'Une vraie couture, pas seulement de la colle.',
      quickCaptionMeta: '5 coloris au choix  |  Du 40 au 44',
      quickHeading: 'Le confort, à vos pieds.',
      quickDesc: 'Un sabot à boucle en suède et liège, pensé pour être porté tous les jours.',
      quickPerPair: 'la paire',
      quickShippingNote: 'Tarifs configurés par ville',
      quickChooseColor: 'Votre couleur',
      quickChooseSize: 'Choisir ma pointure',
      quickHelpLink: 'Une question ? Contactez-nous.',
      midTitle: 'Votre confort, au quotidien.',
      detailsKicker: 'La qualité se voit dans les détails',
      detailsTitle: 'Cousu tout autour. Fait pour durer.',
      detailsDesc: 'Une vraie couture périmétrique 360°, du cuir suède souple et une semelle en liège anatomique pensés pour vous accompagner longtemps.',
      detailsCaption: 'La couture intégrale de votre sabot MIPS STORE, de plus près.',
      detailsBullets: [
        { title: 'Une couture sur tout le tour', desc: 'Le sabot est cousu 360°, pas seulement collé.' },
        { title: 'Votre confort au quotidien', desc: 'Facile à enfiler, maintien ajustable par boucle.' },
        { title: 'Expédition au Maroc', desc: 'Couverture nationale selon le tarif configuré par ville.' },
      ],
      anglesKicker: 'Le modèle sous tous les angles',
      anglesHeading: 'Découvrez votre sabot de plus près',
      anglesLabels: ['Sabot Beige (Gauche & Droite)', 'Sabot Noir (Gauche & Droite)', 'Sabot Olive (Gauche & Droite)', 'Sabot Gris (Gauche & Droite)', 'Sabot Marron (Gauche & Droite)', 'Boucle & Suède'],
      stepsKicker: 'Votre paire en quelques étapes',
      stepsHeading: 'Comment choisir vos sabots ?',
      stepsSub: 'Une couleur, une pointure et vos coordonnées.',
      stepsList: [
        { title: 'Choisissez votre couleur', desc: 'Beige, Noir, Olive, Marron ou Gris.' },
        { title: 'Choisissez votre pointure', desc: 'Du 40 au 44. Un doute ? Consultez le guide en cm.' },
        { title: 'Indiquez vos coordonnées', desc: 'Nom complet, téléphone, ville et adresse de livraison.' },
        { title: 'Vérifiez votre commande', desc: 'Modèle, quantité et montant total en MAD avant validation.' },
      ],
      faqKicker: 'Avant de choisir',
      faqHeadingLine1: 'Vos questions.',
      faqHeadingLine2: 'Nos réponses.',
      faqContactLink: 'Contactez-nous',
      faqItems: [
        { q: 'Le sabot est-il cousu ou seulement collé ?', a: 'Le sabot MIPS STORE bénéficie d’une véritable couture intégrale tout autour de la semelle (360°) pour une tenue durable.' },
        { q: 'Comment payer ma commande ?', a: 'Le paiement s’effectue exclusivement en espèces à la livraison (COD) en Dirhams marocains (MAD).' },
        { q: 'Quelles pointures sont proposées ?', a: 'Les pointures disponibles vont du 40 au 44 EU, avec un guide détaillé en centimètres.' },
        { q: 'Comment choisir ma couleur ?', a: 'Cinq coloris authentiques sont proposés : Beige, Noir, Olive, Marron et Gris, avec galerie dédiée pour chacun.' },
        { q: 'Comment choisir ma pointure ?', a: 'Prenez votre pointure habituelle ou mesurez la longueur de votre pied en cm grâce au guide des pointures.' },
        { q: 'Comment fonctionne la livraison au Maroc ?', a: 'Les frais et conditions d’expédition s’affichent au checkout selon votre ville et les réglages de la boutique.' },
        { q: 'Et si la pointure ne me va pas ?', a: 'Vous pouvez demander un échange ou retour conformément aux conditions de notre politique dédiée.' },
        { q: 'Comment suivre ma commande ?', a: 'Un numéro de commande et un lien de suivi sécurisé vous sont remis dès la confirmation.' },
      ],
      pdpTotalLabel: 'Total',
      pdpAccordions: [
        { title: 'Une couture sur tout le tour (360°)', body: 'Assemblage cousu autour de la semelle en liège naturel pour limiter les décollements et renforcer la longévité.' },
        { title: 'Description & matières', body: 'Dessus en cuir suède souple, semelle anatomique en liège, boucle métallique réglable et semelle extérieure adhérente.' },
        { title: 'Livraison au Maroc', body: 'Les tarifs et seuils éventuels de livraison gratuite sont appliqués automatiquement selon la ville choisie au checkout.' },
        { title: 'Retours et échanges', body: 'Assistance rapide pour les demandes d’échange de pointure selon la politique de retour MIPS STORE.' },
        { title: 'Besoin d’un conseil ?', body: 'Contactez MIPS STORE sur WhatsApp au +212663368805 ou par e-mail à mipsstore.ma@gmail.com.' },
      ],
      pdpStickyPairWord: 'paire',
    },
  },
  en: {
    dir: 'ltr',
    brand: 'MIPS STORE',
    nav: {
      catalog: 'Catalog',
      collections: 'Collections',
      product: 'The Clog',
      sizeGuide: 'Size Guide',
      policies: 'Policies',
      track: 'Track my orders',
      account: 'Account',
      admin: 'Admin',
      wishlist: 'Wishlist',
      searchPlaceholder: 'Search color or style...',
      cart: 'Cart',
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
    },
    filters: {
      all: 'All',
      classic: 'Classic',
      earth: 'Earth',
      neutral: 'Neutral',
      newArrivals: 'New Arrivals',
      featured: 'Featured',
      sortLabel: 'Sort',
      sortFeatured: 'Featured',
      sortPriceAsc: 'Price: Low to High',
      sortPriceDesc: 'Price: High to Low',
      sortStock: 'Highest Stock',
      noResults: 'No items match your search.',
    },
    trust: {
      codTitle: 'Cash on Delivery',
      codDesc: 'Pay in Moroccan Dirhams upon delivery',
      stitchTitle: '360° Perimeter Stitching',
      stitchDesc: 'Genuine stitched sole bond, built to last',
      exchangeTitle: 'Size Exchange',
      exchangeDesc: 'Clear size guidance and easy exchange support',
      deliveryTitle: 'Morocco Delivery',
      deliveryDesc: 'Configurable city rates and delivery windows',
    },
    catalog: {
      kicker: 'MIPS STORE COLLECTION',
      heading: 'Choose your signature clog',
      subheading: 'Genuine suede upper, contoured cork footbed, and full perimeter stitching.',
      inStock: 'In stock',
      outOfStock: 'Out of stock',
      lowStock: 'Low stock',
      selectColorSize: 'Pick color & size',
      viewProduct: 'Inspect & choose size',
      mad: 'MAD',
      colorsCount: '5 original colors',
      newArrivalTag: 'New Arrival',
      featuredTag: 'Featured',
      signatureTag: 'Signature',
      addWishlist: 'Add to wishlist',
      removeWishlist: 'Remove from wishlist',
    },
    pdp: {
      backToCatalog: 'Back to catalog',
      colorLabel: 'Selected color',
      sizeLabel: 'Select size',
      sizeGuide: 'EU Sizing (40 to 44)',
      openSizeGuide: 'Size Guide',
      sizeGuideEu: 'Size (EU)',
      sizeGuideCm: 'Foot Length (cm)',
      sizeGuideNote: 'Measure from heel to longest toe and match your closest EU size.',
      quantityLabel: 'Quantity',
      maxAllowedHint: 'Order limit:',
      stockAvailable: 'In stock:',
      outOfStockVariant: 'This size is currently unavailable for this color',
      addToCart: 'Add to Cart',
      orderNow: 'Order Now',
      addedFeedback: 'Added to cart',
      zoomHint: 'Hover or tap to zoom',
      closeZoom: 'Close zoom',
      stitchingBadge: 'Hand-finished perimeter welt stitching',
      codNote: 'Cash on Delivery only in Moroccan Dirhams (MAD)',
      freeDeliveryNote: 'Shipping calculated by city rules configured by store admin',
      specsTitle: 'Craftsmanship & Materials',
      specUpper: 'Upper: Supple genuine suede leather',
      specSole: 'Footbed: Contoured natural cork arch support',
      specStitching: 'Construction: 360-degree stitched sole bond',
      specBuckle: 'Hardware: Adjustable brushed metal buckle',
    },
    reviews: {
      heading: 'Customer Reviews',
      subheading: 'Verified feedback on comfort, fit, and craftsmanship.',
      noReviews: 'No approved reviews yet. Be the first to review.',
      writeReview: 'Write a review',
      yourName: 'Your Name',
      rating: 'Rating',
      comment: 'Review',
      submit: 'Submit Review',
      submittedNotice: 'Your review has been submitted.',
    },
    video: {
      kicker: 'MIPS STORE WORKSHOP',
      play: 'Play showcase',
      pause: 'Pause',
      highlight1Title: 'Supple Suede Nap',
      highlight1Desc: 'Selected hides that mold comfortably to your stride.',
      highlight2Title: 'Full-Round Stitching',
      highlight2Desc: 'Reinforced seam work built for daily wear.',
      highlight3Title: 'All-Day Cork Support',
      highlight3Desc: 'Balanced ergonomics for work, home, and errands.',
    },
    cart: {
      title: 'Your Cart',
      emptyTitle: 'Your cart is empty',
      emptyDesc: 'Choose a clog color and size to place an order.',
      browseClogs: 'Browse colors',
      color: 'Color',
      size: 'Size',
      subtotal: 'Subtotal',
      shippingNote: 'Delivery fee is calculated by city at Checkout.',
      proceedCheckout: 'Proceed to Checkout',
      remove: 'Remove',
      continueShopping: 'Continue shopping',
    },
    checkout: {
      title: 'Fast Checkout',
      subtitle: 'Order as a guest or with your account — Cash on Delivery only.',
      guestBadge: 'Guest checkout',
      signedInBadge: 'Signed-in account',
      savedAddressesLabel: 'Saved addresses',
      couponLabel: 'Promo Code',
      couponPlaceholder: 'e.g. MIPS10',
      applyCoupon: 'Apply',
      removeCoupon: 'Remove',
      discountLabel: 'Discount',
      couponInvalid: 'Invalid or ineligible promo code.',
      couponApplied: 'Promo code applied.',
      fullName: 'Full Name',
      fullNamePlaceholder: 'e.g. Salma Bennani',
      phone: 'Phone Number',
      phonePlaceholder: '06XXXXXXXX',
      email: 'Email (optional)',
      emailPlaceholder: 'name@example.com',
      city: 'City',
      selectCity: 'Select your city',
      address: 'Delivery Address',
      addressPlaceholder: 'Neighborhood, street, building number',
      note: 'Delivery Note (optional)',
      notePlaceholder: 'Preferred delivery window...',
      paymentTitle: 'Payment Method',
      paymentCodOnly: 'Cash on Delivery (MAD)',
      paymentCodDesc: 'Pay the courier in Moroccan Dirhams when your order arrives.',
      summaryTitle: 'Order Summary',
      subtotal: 'Subtotal',
      shipping: 'Shipping',
      free: 'Free',
      total: 'Total Due',
      confirmOrder: 'Confirm Order',
      submitting: 'Submitting order...',
      emptyCartError: 'Your cart is empty.',
      errors: {
        name: 'Please enter your full name (at least 3 characters).',
        phone: 'Please enter a valid Moroccan phone number (e.g. 0663368805).',
        city: 'Please select your city.',
        address: 'Please enter your delivery address.',
        generic: 'Could not place order. Please review your details.',
        outOfStock: 'Requested quantity exceeds current stock.',
      },
    },
    thankYou: {
      headline: 'We received your order',
      subheadline: 'Thank you for shopping with MIPS STORE. Our team will contact you shortly to confirm delivery.',
      orderNumberLabel: 'Order Number',
      statusLabel: 'Status',
      pendingStatus: 'Pending Confirmation',
      summaryTitle: 'Confirmed Order Summary',
      customerTitle: 'Delivery Details',
      paymentLabel: 'Payment',
      codValue: 'Cash on Delivery (MAD)',
      trackButton: 'Track Order (Secure Link)',
      cancelOrder: 'Cancel Order',
      cancelConfirm: 'Are you sure you want to cancel this order?',
      cancelledSuccess: 'Order cancelled and stock restored.',
      backToStore: 'Back to Store',
      loading: 'Loading order summary...',
      notFound: 'Order not found or tracking link is invalid.',
      refreshSafeNote: 'Your order is safely saved; refreshing will not duplicate it.',
    },
    track: {
      title: 'Track Your Order',
      subtitle: 'Enter your order number and secure tracking token.',
      orderNumberLabel: 'Order Number',
      tokenLabel: 'Secure Token',
      submit: 'Check Status',
      notFound: 'No matching order found.',
      statusNames: {
        pending: 'Pending Confirmation',
        confirmed: 'Confirmed',
        shipped: 'Out for Delivery',
        delivered: 'Delivered',
        cancelled: 'Cancelled',
      },
      timelineSteps: {
        pending: 'Order Placed',
        confirmed: 'Confirmed',
        shipped: 'Dispatched',
        delivered: 'Delivered & Paid',
      },
    },
    account: {
      title: 'Customer Account',
      subtitle: 'Manage your profile, saved addresses, wishlist, and order history.',
      loginTab: 'Sign In',
      registerTab: 'Create Account',
      recoverTab: 'Recover Password',
      email: 'Email',
      password: 'Password',
      newPassword: 'New Password',
      fullName: 'Full Name',
      phone: 'Phone Number',
      loginButton: 'Sign In',
      registerButton: 'Create Account',
      recoverVerifyButton: 'Verify Account',
      recoverResetButton: 'Reset Password',
      recoverHint: 'In preview mode, verify your email and registered phone number to set a new password.',
      logout: 'Sign Out',
      tabs: {
        profile: 'Profile',
        addresses: 'Addresses',
        orders: 'Orders',
        wishlist: 'Wishlist',
      },
      saveProfile: 'Save Profile',
      profileSaved: 'Profile updated.',
      addAddress: 'Add Address',
      addressLabel: 'Address Label (Home / Work)',
      addressStreet: 'Full Street Address',
      deleteAddress: 'Delete',
      noAddresses: 'No saved addresses yet.',
      noOrders: 'You have not placed any orders yet.',
      noWishlist: 'Your wishlist is empty.',
    },
    policies: {
      title: 'Legal & Store Information',
      draftNotice: 'Draft policy requiring legal review prior to commercial publication',
      lastUpdated: 'Last updated:',
      slugs: {
        privacy: 'Privacy Policy',
        terms: 'Terms & Conditions',
        shipping: 'Shipping Policy',
        returns: 'Return & Refund Policy',
        payment: 'Payment Policy',
        cookies: 'Cookie Policy',
        about: 'About Us',
        faq: 'FAQ',
      },
      contactPageTitle: 'Contact Us',
      sizeGuidePageTitle: 'Size Guide',
    },
    admin: {
      title: 'MIPS STORE Administration',
      subtitle: 'Analytics, catalog, inventory, orders, customers, shipping, coupons, policies, SEO & staff.',
      claimTitle: 'First-Time Owner Setup',
      claimDesc: 'Create a secure owner passcode to protect store administration.',
      loginTitle: 'Admin Sign In',
      loginDesc: 'Sign in as Store Owner or Staff Member.',
      ownerMode: 'Owner',
      staffMode: 'Staff Member',
      staffEmailLabel: 'Staff Email',
      passcodeLabel: 'Passcode',
      claimButton: 'Save Passcode & Enter',
      loginButton: 'Sign In',
      logout: 'Sign Out',
      tabs: {
        analytics: 'Analytics',
        design: 'Store Builder & Theme',
        inventory: 'Products & Stock',
        orders: 'Orders & Customers',
        shipping: 'Shipping Zones',
        coupons: 'Coupons & Promos',
        media: 'Banners & Media',
        reviews: 'Reviews',
        policies: 'Policies',
        seo: 'SEO Settings',
        staff: 'Staff & Permissions',
        settings: 'Settings & Backup',
        domain: 'Cloudflare Domain (Free)',
      },
      previewStore: 'Live Storefront Preview',
      uploadImage: 'Upload Image File',
      uploading: 'Uploading...',
      restoreBackup: 'Restore',
      changePasscodeTitle: 'Change Owner Admin Passcode',
      newPasscodePlaceholder: 'New passcode (min 4 chars)',
      changePasscodeBtn: 'Update Passcode',
      revenueMad: 'Revenue (MAD)',
      activeOrders: 'Active Orders',
      pendingOrders: 'Pending',
      deliveredOrders: 'Delivered',
      avgOrder: 'Avg Order',
      stockUnits: 'Stock Units',
      salesByColor: 'Sales by Color',
      noSalesYet: 'No orders recorded yet.',
      categoriesTitle: 'Categories',
      addCategory: 'Add Category',
      productInfoTitle: 'Product Details (AR / FR / EN)',
      productTitleLabel: 'Product Title',
      productSubtitleLabel: 'Subtitle',
      productDescLabel: 'Full Description',
      sizeGuideEditorTitle: 'Size Guide Chart (EU ↔ cm)',
      colorAnglesTitle: 'Angle Photos for This Color',
      addAngleBtn: 'Add Photo',
      pickFromLibrary: 'Pick from Media Library...',
      ordersTitle: 'Orders',
      customersTitle: 'Registered Customers',
      noCustomers: 'No registered customers yet.',
      addCity: 'Add City',
      addCoupon: 'Add Coupon',
      couponCode: 'Code',
      couponMinOrder: 'Min Order (MAD)',
      couponActive: 'Active',
      mediaLibraryTitle: 'Media & Logo Library',
      addMediaBtn: 'Add by URL',
      approveBtn: 'Approve',
      hideBtn: 'Hide',
      legalDraftCheckbox: 'Requires Legal Review Draft Banner',
      seoTitleLabel: 'Meta Title',
      seoDescLabel: 'Meta Description',
      seoKeywordsLabel: 'Keywords',
      seoOgLabel: 'OG Image URL',
      addStaffTitle: 'Add Staff Member',
      staffListTitle: 'Staff Team',
      generalTitle: 'General Store Settings',
      codEnabled: 'Cash on Delivery (COD) Enabled',
      guestCheckout: 'Guest Checkout Enabled',
      autoApproveReviews: 'Auto-approve Customer Reviews',
      floatingWhatsapp: 'Show Floating WhatsApp Button',
      backupsTitle: 'Database Snapshots',
      noBackups: 'No backups recorded yet.',
      activeLabel: 'Active',
      inactiveLabel: 'Inactive',
      designBuilder: {
        presetsTitle: 'One-Click Storefront Theme Presets',
        logoSectionTitle: 'Brand Identity & Transparent Logo',
        emblemUrlLabel: 'Header Emblem Logo URL',
        fullLightLogoLabel: 'Full Transparent Logo — Light Ink (Dark Footer)',
        fullDarkLogoLabel: 'Full Transparent Logo — Dark Ink (Light Surfaces)',
        taglineLabel: 'Tagline Below Logo',
        logoHeightLabel: 'Header Logo Height (px)',
        showWordmarkLabel: 'Show Brand Name Wordmark in Header',
        themeColorsTitle: 'Theme Palette & Button Style',
        canvasBgLabel: 'Page Background',
        surfaceBgLabel: 'Warm Cards & Sections',
        inkColorLabel: 'Primary Ink & CTA Buttons',
        darkBgLabel: 'Announcement Bar & Dark Footer',
        borderColorLabel: 'Borders & Dividers',
        accentColorLabel: 'Gold Accent',
        buttonRadiusLabel: 'CTA Button Shape',
        radiusPill: 'Full Pill',
        radiusRounded: 'Rounded',
        radiusSquare: 'Crisp Minimal',
        sectionsOrderTitle: 'Homepage Sections Order & Visibility',
        sectionsOrderHint: 'Toggle sections on/off or reorder how your storefront flows.',
        moveUp: 'Up',
        moveDown: 'Down',
        visible: 'Visible',
        copyOverridesTitle: 'Custom Homepage Editorial Copy & FAQ',
        quickHeadingLabel: 'Quick-Configure Card Heading',
        quickDescLabel: 'Quick-Configure Card Description',
        midBannerImgLabel: 'Mid-Page Banner Image URL',
        midBannerTitleLabel: 'Mid-Page Banner Title',
        detailsTitleLabel: 'Details & Stitching Section Heading',
        detailsDescLabel: 'Details & Stitching Section Description',
        faqEditorTitle: 'Homepage FAQ Items',
        addFaq: 'Add FAQ Item',
        sectionNames: {
          hero: 'Hero Carousel',
          trustStrip: '4-Column Trust Strip',
          quickConfigure: 'Quick Color & Price Showcase Card',
          midBanner: 'Mid-Page Atmospheric Banner',
          detailsSplit: '360° Stitching & Craft Details',
          anglesGallery: 'Dark 6-Angle Gallery',
          catalog: 'Color Catalog & Filters',
          video: 'Workshop Video Showcase',
          stepsGuide: '4-Step Ordering Guide',
          faq: 'Homepage FAQ Accordion',
          reviews: 'Customer Reviews',
        },
      },
      saveChanges: 'Save Changes',
      savedSuccess: 'Changes saved',
      createBackup: 'Create Backup Snapshot',
      backupCreated: 'Backup snapshot saved on server',
      basePrice: 'Current Price (MAD)',
      comparePrice: 'Compare-at Price (MAD)',
      maxOrderQty: 'Max Quantity Per Order',
      stockMatrixTitle: 'Inventory by Color & Size',
      colorEnabled: 'Enabled in store',
      imageUrlLabel: 'Image URL',
      slidesTitle: 'Hero Carousel Slides',
      addSlide: 'Add Slide',
      removeSlide: 'Remove',
      videoTitle: 'Homepage Video Settings',
      videoUrlLabel: 'Video URL (MP4 / WebM)',
      defaultFeeLabel: 'Default Shipping Fee (MAD)',
      freeThresholdLabel: 'Free Shipping Threshold (MAD)',
      cityFeeLabel: 'Fee (MAD)',
      cityFreeToggle: 'Free shipping',
      ordersEmpty: 'No orders recorded yet.',
      orderStatusLabel: 'Order Status',
      contactTitle: 'Store Contact Info & Announcements',
      phoneLabel: 'Phone',
      whatsappLabel: 'WhatsApp',
      emailLabel: 'Email',
      instagramLabel: 'Instagram',
      tiktokLabel: 'TikTok',
      announcementLabel: 'Announcement Bar',
      permissionLabels: {
        analytics: 'Sales Analytics',
        catalog: 'Catalog & Inventory',
        orders: 'Orders & Customers',
        shipping: 'Shipping Zones',
        marketing: 'Coupons, Media & Reviews',
        policies: 'Legal Policies',
        seo: 'SEO Settings',
        staff: 'Staff & Permissions',
        settings: 'General Settings & Backups',
      },
    },
    footer: {
      tagline: 'Moroccan suede & natural cork clogs, crafted with full perimeter stitching for daily comfort.',
      shopLinks: 'Shop',
      legalLinks: 'Legal & Policies',
      supportLinks: 'Customer Care',
      contactHeading: 'Contact',
      currencyNote: 'Morocco · Cash on Delivery in MAD',
      whatsappCta: 'Chat on WhatsApp',
      rights: '© 2026 MIPS STORE. All rights reserved.',
    },
    cloneSections: {
      navDetails: 'Details',
      navAdvice: 'Need advice?',
      heroCta: 'Choose my pair',
      quickBadge: '360° Stitched Clog',
      quickCaptionTitle: 'Stitched all around.',
      quickCaptionSub: 'True 360° perimeter stitching, never just glue.',
      quickCaptionMeta: '5 signature shades  |  Sizes 40 to 44',
      quickHeading: 'Comfort, at your feet.',
      quickDesc: 'An ergonomic suede & cork buckle clog designed for effortless daily wear.',
      quickPerPair: 'per pair',
      quickShippingNote: 'City-based delivery rates',
      quickChooseColor: 'Your color',
      quickChooseSize: 'Choose my size',
      quickHelpLink: 'Have a question? Contact us.',
      midTitle: 'Your comfort, every day.',
      detailsKicker: 'Quality shows in the details',
      detailsTitle: 'Stitched 360°. Built to last.',
      detailsDesc: 'Full perimeter stitching binds genuine suede and natural cork so every pair stays dependable season after season.',
      detailsCaption: 'Close-up of MIPS STORE 360° perimeter sole stitching.',
      detailsBullets: [
        { title: '360° perimeter stitching', desc: 'Stitched all around the sole, not merely glued.' },
        { title: 'Everyday arch comfort', desc: 'Easy slip-on silhouette with an adjustable metal buckle.' },
        { title: 'Shipping across Morocco', desc: 'Nationwide dispatch with transparent city rates at checkout.' },
      ],
      anglesKicker: 'The model from every angle',
      anglesHeading: 'Inspect every angle up close',
      anglesLabels: ['Beige (Left & Right)', 'Black (Left & Right)', 'Olive (Left & Right)', 'Grey (Left & Right)', 'Brown (Left & Right)', 'Brass Buckle Detail'],
      stepsKicker: 'Your pair in simple steps',
      stepsHeading: 'How to order your clogs',
      stepsSub: 'Pick a color, pick a size, and confirm your delivery details.',
      stepsList: [
        { title: 'Choose your color', desc: 'Beige, Black, Olive, Brown, or Grey suede.' },
        { title: 'Choose your EU size', desc: 'Sizes 40 to 44 with exact cm guidance.' },
        { title: 'Enter delivery details', desc: 'Full name, phone number, city, and address.' },
        { title: 'Review & confirm order', desc: 'Verify items, quantity, and total in MAD with Cash on Delivery.' },
      ],
      faqKicker: 'Before you choose',
      faqHeadingLine1: 'Your questions.',
      faqHeadingLine2: 'Our answers.',
      faqContactLink: 'Contact us',
      faqItems: [
        { q: 'Are the clogs stitched or only glued?', a: 'MIPS STORE clogs feature genuine 360-degree perimeter stitching around the sole for lasting structural durability.' },
        { q: 'How do I pay for my order?', a: 'Payment is Cash on Delivery (COD) in Moroccan Dirhams (MAD) directly upon delivery.' },
        { q: 'Which EU sizes are stocked?', a: 'We stock EU sizes 40 through 44. Check our centimeter conversion table in the Size Guide modal.' },
        { q: 'How do I pick a color?', a: 'Switch freely across Beige, Black, Olive, Brown, and Grey to preview dedicated photos and live stock.' },
        { q: 'How do I pick the right size?', a: 'Select your regular EU size or measure your foot length in cm using our size chart.' },
        { q: 'How are shipping fees calculated?', a: 'City shipping rates and any free-shipping thresholds are configured in Admin and shown clearly at checkout.' },
        { q: 'What if the size does not fit?', a: 'Check our Return & Exchange Policy page or reach out via WhatsApp for size-exchange assistance.' },
        { q: 'Can I track my order?', a: 'Every placed order generates an order number and secure tracking link on the Thank You screen.' },
      ],
      pdpTotalLabel: 'Total',
      pdpAccordions: [
        { title: '360° perimeter stitching', body: 'Full perimeter stitching secures the genuine suede upper directly to the natural cork and outsole.' },
        { title: 'Specifications & materials', body: 'Genuine suede upper, anatomical natural cork footbed, brushed metal buckle, and cushioned outsole.' },
        { title: 'Delivery in Morocco', body: 'City rates and applicable free-delivery thresholds update dynamically at checkout.' },
        { title: 'Returns & size exchanges', body: 'Clear exchange guidance covered in our editable Return & Refund Policy.' },
        { title: 'Need sizing advice?', body: 'Reach MIPS STORE on WhatsApp (+212663368805) or email mipsstore.ma@gmail.com.' },
      ],
      pdpStickyPairWord: 'pair',
    },
  },
};
