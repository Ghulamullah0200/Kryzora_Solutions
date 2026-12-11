import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { addDays, subDays } from 'date-fns';
import { generateGrowthRoadmap } from '../src/lib/roadmap';

const prisma = new PrismaClient();

async function main() {
  if (process.env.SEED_DEMO !== 'true') {
    console.log('Skipping seed: set SEED_DEMO=true to run demo data seeding.');
    return;
  }

  console.log('Seeding Kryzora Solutions Business Hub demo data...');

  const passwordHash = await bcrypt.hash('Demo@12345', 12);

  // 1. Site Settings (no hardcoded personal contact details shown by default)
  await prisma.siteSetting.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      publicWhatsapp: '',
      publicEmail: '',
      showPublicContact: false,
      paymentInstructions:
        'Bank Transfer (Meezan / HBL) or Raast / Easypaisa — account details are shared in your official invoice notice. After sending payment, click "I have paid" and enter your transfer reference.',
      defaultRevisionRounds: 3,
    },
  });

  // 2. Packages (3 tiers)
  const starterPkg = await prisma.package.upsert({
    where: { slug: 'starter' },
    update: {},
    create: {
      slug: 'starter',
      nameEn: 'Starter',
      nameUr: 'اسٹارٹر',
      descriptionEn: 'For home-based founders building their digital foundation and visual identity.',
      descriptionUr: 'گھریلو کاروباروں کے لیے مضبوط ڈیجیٹل بنیاد اور برانڈ شناخت۔',
      priceMonthly: 18000,
      currency: 'PKR',
      featuresEn: [
        'Dedicated Focal Person & weekly check-in',
        '8 product posts + captions per month',
        'Product pricing & packaging evaluation',
        'Delivery & courier SOP setup',
      ],
      featuresUr: [
        'وقف شدہ فوکل پرسن اور ہفتہ وار جائزہ',
        'ماہانہ ۸ پروڈکٹ پوسٹس اور کیپشنز',
        'قیمت اور پیکجنگ کا جائزہ',
        'ڈیلیوری اور کوریئر رہنمائی',
      ],
      highlighted: false,
      sortOrder: 1,
      active: true,
    },
  });

  const growthPkg = await prisma.package.upsert({
    where: { slug: 'growth' },
    update: {},
    create: {
      slug: 'growth',
      nameEn: 'Growth',
      nameUr: 'گروتھ',
      descriptionEn: 'Full Instagram management, Meta ad campaigns, and supplier support for steady orders.',
      descriptionUr: 'مسلسل آرڈرز کے لیے مکمل انسٹاگرام مینجمنٹ، میٹا ایڈز اور سپلائر سپورٹ۔',
      priceMonthly: 38000,
      currency: 'PKR',
      featuresEn: [
        'Everything in Starter',
        '16 Instagram posts & short reels per month',
        'Meta ad campaign setup & weekly reporting',
        'Supplier sourcing & backup list',
        'Priority callback requests',
      ],
      featuresUr: [
        'اسٹارٹر پیکج کی تمام سہولیات',
        'ماہانہ ۱۶ انسٹاگرام پوسٹس اور ریلز',
        'میٹا ایڈز مہم اور ہفتہ وار رپورٹنگ',
        'سپلائر تلاش اور بیک اپ فہرست',
        'ترجیحی کال بیک سہولت',
      ],
      highlighted: true,
      sortOrder: 2,
      active: true,
    },
  });

  const scalePkg = await prisma.package.upsert({
    where: { slug: 'scale' },
    update: {},
    create: {
      slug: 'scale',
      nameEn: 'Scale',
      nameUr: 'اسکیل',
      descriptionEn: 'Complete storefront, regular brand shoots, multi-campaign ads, and logistics tracking.',
      descriptionUr: 'مکمل ویب سائٹ، برانڈ شوٹس، ملٹی کمپین اشتہارات اور لاجسٹکس ٹریکنگ۔',
      priceMonthly: 68000,
      currency: 'PKR',
      featuresEn: [
        'Everything in Growth',
        'Custom mobile-first startup website',
        'Monthly brand shoot coordination',
        'Full Meta ad funnel & conversion tracking',
        'End-to-end supplier & COD order oversight',
      ],
      featuresUr: [
        'گروتھ پیکج کی تمام سہولیات',
        'مکمل موبائل فرسٹ بزنس ویب سائٹ',
        'ماہانہ برانڈ شوٹ کی ہم آہنگی',
        'مکمل میٹا ایڈ فنل اور کنورژن ٹریکنگ',
        'سپلائر اور سی او ڈی آرڈرز کی مکمل نگرانی',
      ],
      highlighted: false,
      sortOrder: 3,
      active: true,
    },
  });

  // 3. Services Catalog (8 services)
  const servicesSeed = [
    {
      slug: 'startup-website',
      nameEn: 'Startup Website',
      nameUr: 'اسٹارٹ اپ ویب سائٹ',
      descriptionEn: 'A clean, fast mobile-first storefront connected to WhatsApp orders and COD checkout.',
      descriptionUr: 'تیز رفتار موبائل فرسٹ ویب سائٹ جو واٹس ایپ آرڈرز اور سی او ڈی سے منسلک ہو۔',
      inclusionsEn: ['Mobile-first catalog layout', 'WhatsApp & COD order form', 'Domain & SSL setup'],
      inclusionsUr: ['موبائل فرسٹ کیٹلاگ', 'واٹس ایپ اور سی او ڈی فارم', 'ڈومین اور ایس ایس ایل سیٹ اپ'],
      typicalTimeline: '10–14 days',
      defaultPriceNote: 'From PKR 35,000 one-time',
      sortOrder: 1,
    },
    {
      slug: 'brand-shoots',
      nameEn: 'Brand Shoots',
      nameUr: 'برانڈ شوٹس',
      descriptionEn: 'Coordinated studio or home-ready product photography and styling without leaving your home.',
      descriptionUr: 'گھر سے باہر نکلے بغیر پروفیشنل پروڈکٹ فوٹوگرافی اور اسٹائلنگ۔',
      inclusionsEn: ['Shot list & moodboard', '15–25 edited product photos', '3 short lifestyle clips'],
      inclusionsUr: ['شاٹ لسٹ اور موڈ بورڈ', '۱۵ تا ۲۵ ایڈٹ شدہ تصاویر', '۳ مختصر ویڈیو کلپس'],
      typicalTimeline: '7–10 days',
      defaultPriceNote: 'From PKR 22,000 per shoot',
      sortOrder: 2,
    },
    {
      slug: 'product-posts-and-videos',
      nameEn: 'Product Posts & Videos',
      nameUr: 'پروڈکٹ پوسٹس اور ویڈیوز',
      descriptionEn: 'Scroll-stopping carousels, reels, and WhatsApp status creatives tailored to your brand tone.',
      descriptionUr: 'آپ کے برانڈ کے مطابق انسٹاگرام ریلز، کیراؤزل پوسٹس اور واٹس ایپ اسٹیٹس ڈیزائن۔',
      inclusionsEn: ['Branded templates', 'Short product reels', 'English & Urdu copywriting'],
      inclusionsUr: ['برانڈڈ ٹیمپلیٹس', 'مختصر پروڈکٹ ریلز', 'انگریزی اور اردو کیپشنز'],
      typicalTimeline: '5–7 days',
      defaultPriceNote: 'From PKR 15,000 / pack',
      sortOrder: 3,
    },
    {
      slug: 'meta-ad-campaigns',
      nameEn: 'Meta Ad Campaigns',
      nameUr: 'میٹا ایڈز مہمات',
      descriptionEn: 'Targeted Instagram & Facebook ads focused on WhatsApp messages and real COD orders.',
      descriptionUr: 'واٹس ایپ پیغامات اور حقیقی آرڈرز لانے کے لیے ہدف شدہ انسٹاگرام اور فیس بک اشتہارات۔',
      inclusionsEn: ['Audience & creative testing', 'Click-to-WhatsApp setup', 'Weekly cost-per-order report'],
      inclusionsUr: ['آڈینس اور کری ایٹو ٹیسٹنگ', 'کلک ٹو واٹس ایپ سیٹ اپ', 'ہفتہ وار فی آرڈر لاگت رپورٹ'],
      typicalTimeline: '3–5 days setup + monthly',
      defaultPriceNote: 'From PKR 18,000 / month management',
      sortOrder: 4,
    },
    {
      slug: 'instagram-management',
      nameEn: 'Instagram Management',
      nameUr: 'انسٹاگرام مینجمنٹ',
      descriptionEn: 'Consistent posting, bio cleanup, highlight covers, and content calendar approvals.',
      descriptionUr: 'باقاعدہ پوسٹنگ، بائیو بہتری، ہائی لائٹ کورز اور مواد کیلنڈر کی منظوری۔',
      inclusionsEn: ['Monthly content calendar', 'Bio & highlights refresh', 'Scheduled publishing'],
      inclusionsUr: ['ماہانہ مواد کیلنڈر', 'بائیو اور ہائی لائٹس اپڈیٹ', 'شیڈول پبلشنگ'],
      typicalTimeline: 'Ongoing monthly',
      defaultPriceNote: 'From PKR 20,000 / month',
      sortOrder: 5,
    },
    {
      slug: 'supplier-management',
      nameEn: 'Supplier Management',
      nameUr: 'سپلائر مینجمنٹ',
      descriptionEn: 'Vetted fabric, packaging, or raw material vendors with backup suppliers and rate tracking.',
      descriptionUr: 'کپڑے، پیکجنگ یا خام مال کے قابلِ اعتماد سپلائرز کی تلاش اور ریٹ ٹریکنگ۔',
      inclusionsEn: ['Vendor rate comparison', 'Backup supplier sourcing', 'Lead-time tracking'],
      inclusionsUr: ['ریٹس کا موازنہ', 'بیک اپ سپلائر لسٹ', 'لیڈ ٹائم ٹریکنگ'],
      typicalTimeline: '7–14 days',
      defaultPriceNote: 'From PKR 12,000',
      sortOrder: 6,
    },
    {
      slug: 'delivery-and-logistics',
      nameEn: 'Delivery & Logistics',
      nameUr: 'ڈیلیوری اور لاجسٹکس',
      descriptionEn: 'Courier account setup, COD reconciliation workflow, and return-rate reduction SOPs.',
      descriptionUr: 'کوریئر اکاؤنٹ سیٹ اپ، سی او ڈی حساب کتاب اور واپسی کم کرنے کے طریقہ کار۔',
      inclusionsEn: ['Courier rate comparison', 'Dispatch checklist', 'Tracking & return workflow'],
      inclusionsUr: ['کوریئر ریٹس موازنہ', 'ڈسپیچ چیک لسٹ', 'ٹریکنگ اور ریٹرن ورک فلو'],
      typicalTimeline: '5–7 days',
      defaultPriceNote: 'From PKR 10,000',
      sortOrder: 7,
    },
    {
      slug: 'product-evaluation',
      nameEn: 'Product Evaluation',
      nameUr: 'مصنوعات کا جائزہ',
      descriptionEn: 'Practical feedback on pricing margins, packaging safety, and photo readiness before launch.',
      descriptionUr: 'لانچ سے پہلے قیمت، منافع، پیکجنگ اور فوٹو معیار پر عملی مشورہ۔',
      inclusionsEn: ['Unit margin breakdown', 'Packaging durability check', 'Photo readiness score'],
      inclusionsUr: ['فی یونٹ منافع تجزیہ', 'پیکجنگ معیار کی جانچ', 'فوٹو تیاری اسکور'],
      typicalTimeline: '3–5 days',
      defaultPriceNote: 'From PKR 8,000',
      sortOrder: 8,
    },
  ];

  const servicesMap: Record<string, { id: string; slug: string }> = {};
  for (const svc of servicesSeed) {
    const created = await prisma.service.upsert({
      where: { slug: svc.slug },
      update: svc,
      create: { ...svc, active: true },
    });
    servicesMap[svc.slug] = { id: created.id, slug: created.slug };
  }

  // 4. Demo Users
  const admin = await prisma.user.upsert({
    where: { email: 'admin@kryzora.test' },
    update: {},
    create: {
      name: 'Ayesha Siddiqui',
      email: 'admin@kryzora.test',
      passwordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
      language: 'EN',
    },
  });

  const focal1 = await prisma.user.upsert({
    where: { email: 'focal1@kryzora.test' },
    update: {},
    create: {
      name: 'Hira Mansoor',
      email: 'focal1@kryzora.test',
      passwordHash,
      role: 'FOCAL_PERSON',
      status: 'ACTIVE',
      language: 'EN',
    },
  });

  const team1 = await prisma.user.upsert({
    where: { email: 'team1@kryzora.test' },
    update: {},
    create: {
      name: 'Bilal Qureshi',
      email: 'team1@kryzora.test',
      passwordHash,
      role: 'TEAM_MEMBER',
      specialty: 'DESIGNER',
      status: 'ACTIVE',
      language: 'EN',
    },
  });

  const owner1 = await prisma.user.upsert({
    where: { email: 'owner1@kryzora.test' },
    update: {},
    create: {
      name: 'Sana Tariq',
      email: 'owner1@kryzora.test',
      passwordHash,
      role: 'BUSINESS_OWNER',
      status: 'ACTIVE',
      language: 'EN',
    },
  });

  const owner2 = await prisma.user.upsert({
    where: { email: 'owner2@kryzora.test' },
    update: {},
    create: {
      name: 'Nadia Farooq',
      email: 'owner2@kryzora.test',
      passwordHash,
      role: 'BUSINESS_OWNER',
      status: 'ACTIVE',
      language: 'EN',
    },
  });

  // 5. Businesses
  const existingBiz1 = await prisma.businessProfile.findUnique({ where: { ownerId: owner1.id } });
  const biz1 =
    existingBiz1 ??
    (await prisma.businessProfile.create({
      data: {
        ownerId: owner1.id,
        businessName: 'Zariya Pret & Apparel',
        category: 'FASHION',
        city: 'Lahore',
        stage: 'SIX_TO_24_MONTHS',
        salesChannels: ['instagram', 'whatsapp'],
        instagramHandle: '@zariyapret',
        whatsappInfo: '2 neighborhood broadcast lists',
        productsCount: 38,
        monthlyOrders: 65,
        adBudgetRange: 'PKR 15,000 - 30,000',
        challenges: ['poor_product_content', 'ads', 'delivery_problems', 'no_time_or_organization'],
        goals: ['increase_monthly_orders', 'build_website', 'automate_content'],
        interestedServices: ['brand-shoots', 'meta-ad-campaigns', 'instagram-management', 'startup-website'],
        preferredContactTime: '2:00 PM - 5:00 PM',
        ownerGender: 'Female',
        onboardingStep: 6,
        onboardingCompleted: true,
        packageId: growthPkg.id,
      },
    }));

  const existingBiz2 = await prisma.businessProfile.findUnique({ where: { ownerId: owner2.id } });
  const biz2 =
    existingBiz2 ??
    (await prisma.businessProfile.create({
      data: {
        ownerId: owner2.id,
        businessName: 'Mithaas Home Oven',
        category: 'FOOD',
        city: 'Karachi',
        stage: 'UNDER_6_MONTHS',
        salesChannels: ['whatsapp', 'instagram'],
        instagramHandle: '@mithaashomeoven',
        whatsappInfo: '4 local society WhatsApp groups',
        productsCount: 14,
        monthlyOrders: 42,
        adBudgetRange: 'none',
        challenges: ['not_enough_customers', 'suppliers', 'pricing_and_profit'],
        goals: ['consistent_weekly_orders', 'better_packaging'],
        interestedServices: ['product-posts-and-videos', 'product-evaluation', 'supplier-management'],
        preferredContactTime: '11:00 AM - 1:00 PM',
        ownerGender: 'Female',
        onboardingStep: 6,
        onboardingCompleted: true,
        packageId: starterPkg.id,
      },
    }));

  // 6. Focal Assignments
  await prisma.focalAssignment.upsert({
    where: { businessId: biz1.id },
    update: { focalPersonId: focal1.id },
    create: {
      businessId: biz1.id,
      focalPersonId: focal1.id,
      assignedById: admin.id,
    },
  });

  await prisma.focalAssignment.upsert({
    where: { businessId: biz2.id },
    update: { focalPersonId: focal1.id },
    create: {
      businessId: biz2.id,
      focalPersonId: focal1.id,
      assignedById: admin.id,
    },
  });

  // 7. Roadmaps
  const biz1MilestonesCount = await prisma.roadmapMilestone.count({ where: { businessId: biz1.id } });
  if (biz1MilestonesCount === 0) {
    const generated1 = generateGrowthRoadmap({
      stage: biz1.stage,
      salesChannels: biz1.salesChannels,
      websiteUrl: biz1.websiteUrl,
      adBudgetRange: biz1.adBudgetRange,
      challenges: biz1.challenges,
      goals: biz1.goals,
      interestedServices: biz1.interestedServices,
    });
    for (const [idx, m] of generated1.entries()) {
      await prisma.roadmapMilestone.create({
        data: {
          businessId: biz1.id,
          title: m.title,
          description: m.description,
          phase: m.phase,
          targetDate: m.targetDate,
          status: idx === 0 ? 'DONE' : idx === 1 ? 'IN_PROGRESS' : 'NOT_STARTED',
          sortOrder: m.sortOrder,
          recommendedServiceSlug: m.recommendedServiceSlug,
          serviceId: m.recommendedServiceSlug ? servicesMap[m.recommendedServiceSlug]?.id ?? null : null,
        },
      });
    }
  }

  const biz2MilestonesCount = await prisma.roadmapMilestone.count({ where: { businessId: biz2.id } });
  if (biz2MilestonesCount === 0) {
    const generated2 = generateGrowthRoadmap({
      stage: biz2.stage,
      salesChannels: biz2.salesChannels,
      websiteUrl: biz2.websiteUrl,
      adBudgetRange: biz2.adBudgetRange,
      challenges: biz2.challenges,
      goals: biz2.goals,
      interestedServices: biz2.interestedServices,
    });
    for (const [idx, m] of generated2.entries()) {
      await prisma.roadmapMilestone.create({
        data: {
          businessId: biz2.id,
          title: m.title,
          description: m.description,
          phase: m.phase,
          targetDate: m.targetDate,
          status: idx === 0 ? 'IN_PROGRESS' : 'NOT_STARTED',
          sortOrder: m.sortOrder,
          recommendedServiceSlug: m.recommendedServiceSlug,
          serviceId: m.recommendedServiceSlug ? servicesMap[m.recommendedServiceSlug]?.id ?? null : null,
        },
      });
    }
  }

  // 8. Service Requests, Quotes, Tasks, Deliverables (only seed if empty for biz1)
  const reqCount = await prisma.serviceRequest.count({ where: { businessId: biz1.id } });
  if (reqCount === 0) {
    const now = new Date();

    // Request 1: IN_REVIEW with Deliverable pending approval
    const req1 = await prisma.serviceRequest.create({
      data: {
        businessId: biz1.id,
        serviceId: servicesMap['brand-shoots']!.id,
        requestedById: owner1.id,
        goal: 'Clean flat-lay & studio photos for our 12 summer lawn kurtis.',
        notes: 'Prefer neutral daylight look so fabric colors stay accurate on phone screens.',
        referenceLinks: ['https://instagram.com/zariyapret'],
        preferredStartDate: addDays(now, 3),
        stage: 'IN_REVIEW',
      },
    });

    await prisma.quote.create({
      data: {
        businessId: biz1.id,
        serviceRequestId: req1.id,
        createdById: focal1.id,
        scope: '12 outfits flat-lay + model shoot, 24 retouched photos, 3 short transition reels.',
        priceAmount: 24000,
        currency: 'PKR',
        timeline: '8 business days',
        status: 'ACCEPTED',
        ownerComment: 'Looks great, please prioritize the pastel green set first.',
        respondedAt: subDays(now, 6),
      },
    });

    await prisma.requestStageHistory.createMany({
      data: [
        { businessId: biz1.id, serviceRequestId: req1.id, fromStage: null, toStage: 'REQUESTED', changedById: owner1.id },
        { businessId: biz1.id, serviceRequestId: req1.id, fromStage: 'REQUESTED', toStage: 'QUOTED', changedById: focal1.id },
        { businessId: biz1.id, serviceRequestId: req1.id, fromStage: 'QUOTED', toStage: 'APPROVED', changedById: owner1.id },
        { businessId: biz1.id, serviceRequestId: req1.id, fromStage: 'APPROVED', toStage: 'IN_PROGRESS', changedById: focal1.id },
        { businessId: biz1.id, serviceRequestId: req1.id, fromStage: 'IN_PROGRESS', toStage: 'IN_REVIEW', changedById: team1.id },
      ],
    });

    const task1 = await prisma.task.create({
      data: {
        businessId: biz1.id,
        serviceRequestId: req1.id,
        assignedToId: team1.id,
        createdById: focal1.id,
        title: 'Retouch summer lawn lookbook banners (Batch 1)',
        description: 'Deliver 4:5 Instagram grid crops and WhatsApp catalog square exports.',
        specialty: 'DESIGNER',
        status: 'REVIEW',
        dueDate: addDays(now, 2),
      },
    });

    await prisma.taskComment.create({
      data: {
        businessId: biz1.id,
        taskId: task1.id,
        authorId: team1.id,
        body: 'Uploaded color-calibrated batch 1 preview for owner review.',
      },
    });

    await prisma.deliverable.create({
      data: {
        businessId: biz1.id,
        serviceRequestId: req1.id,
        taskId: task1.id,
        uploadedById: team1.id,
        title: 'Summer Lawn Carousel Preview (Set A)',
        description: '4 slides sized for Instagram 4:5 feed and WhatsApp broadcast.',
        type: 'IMAGE',
        url: 'https://placehold.co/900x1125/E1E8F0/0A1330?text=Zariya+Summer+Lawn+Preview',
        fileName: 'zariya-summer-set-a.png',
        fileSize: 420000,
        maxRevisionRounds: 3,
        currentRound: 1,
        approvalStatus: 'PENDING',
      },
    });

    await prisma.deliverable.create({
      data: {
        businessId: biz1.id,
        serviceRequestId: req1.id,
        uploadedById: focal1.id,
        title: 'Unedited Shoot Reel Raw Footage Link',
        description: 'Google Drive folder link for short kurti motion clips.',
        type: 'VIDEO_LINK',
        url: 'https://drive.google.com/drive/folders/demo-zariya-shoot',
        maxRevisionRounds: 3,
        currentRound: 1,
        approvalStatus: 'APPROVED',
      },
    });

    // Request 2: QUOTED waiting on owner acceptance
    const req2 = await prisma.serviceRequest.create({
      data: {
        businessId: biz1.id,
        serviceId: servicesMap['startup-website']!.id,
        requestedById: owner1.id,
        goal: 'Launch a simple storefront where customers can browse sizes and submit COD orders.',
        notes: 'Must load fast on 3G/4G mobile data.',
        referenceLinks: [],
        preferredStartDate: addDays(now, 7),
        stage: 'QUOTED',
      },
    });

    await prisma.quote.create({
      data: {
        businessId: biz1.id,
        serviceRequestId: req2.id,
        createdById: focal1.id,
        scope: 'Mobile-first storefront with 40 products, size guide, WhatsApp checkout button, and COD order confirmation.',
        priceAmount: 38000,
        currency: 'PKR',
        timeline: '12 business days',
        status: 'PENDING',
      },
    });

    // Request 3: DELIVERED
    await prisma.serviceRequest.create({
      data: {
        businessId: biz1.id,
        serviceId: servicesMap['product-evaluation']!.id,
        requestedById: owner1.id,
        goal: 'Audit courier box durability and pricing margins across 10 best-selling kurtis.',
        stage: 'DELIVERED',
      },
    });

    // Request 4 for biz2: REQUESTED
    await prisma.serviceRequest.create({
      data: {
        businessId: biz2.id,
        serviceId: servicesMap['product-posts-and-videos']!.id,
        requestedById: owner2.id,
        goal: 'Need appetizing brownie box and Eid gift hamper posts for WhatsApp groups.',
        notes: 'Include clear price tags in PKR.',
        stage: 'REQUESTED',
      },
    });

    // Task for team1 (TODO & DOING)
    await prisma.task.create({
      data: {
        businessId: biz2.id,
        assignedToId: team1.id,
        createdById: focal1.id,
        title: 'Design Eid Gift Hamper WhatsApp Flyer',
        description: 'Vertical 9:16 flyer optimized for WhatsApp Status and group sharing.',
        specialty: 'DESIGNER',
        status: 'DOING',
        dueDate: addDays(now, 3),
      },
    });

    await prisma.task.create({
      data: {
        businessId: biz1.id,
        assignedToId: team1.id,
        createdById: focal1.id,
        title: 'Prepare Instagram Highlight Icons (Navy & Gold)',
        description: '5 clean minimal icons: New Arrivals, Sizes, Reviews, COD Info, Contact.',
        specialty: 'DESIGNER',
        status: 'TODO',
        dueDate: addDays(now, 5),
      },
    });

    // Content Calendar
    await prisma.contentPost.createMany({
      data: [
        {
          businessId: biz1.id,
          scheduledDate: addDays(now, 1),
          platform: 'Instagram',
          title: 'Sage Green 2-Piece Lawn Launch',
          caption: 'Breathable cotton lawn stitched for everyday comfort. Sizes S-XL available with nationwide COD. DM or tap WhatsApp to order.',
          status: 'AWAITING_APPROVAL',
          ownerApproved: false,
          createdById: focal1.id,
        },
        {
          businessId: biz1.id,
          scheduledDate: addDays(now, 3),
          platform: 'Instagram',
          title: 'Behind the Stitching Details',
          caption: 'Close-up of hand-finished neckline embroidery from our Lahore workshop.',
          status: 'SCHEDULED',
          ownerApproved: true,
          createdById: focal1.id,
        },
        {
          businessId: biz2.id,
          scheduledDate: addDays(now, 2),
          platform: 'WhatsApp & Instagram',
          title: 'Weekend Fudge Brownie Box Offer',
          caption: 'Freshly baked Belgian dark chocolate brownie box of 6 — pre-order before Friday 4 PM.',
          status: 'AWAITING_APPROVAL',
          ownerApproved: false,
          createdById: focal1.id,
        },
      ],
    });

    // Ad Campaigns & Metrics
    const camp1 = await prisma.adCampaign.create({
      data: {
        businessId: biz1.id,
        name: 'Summer Lawn Click-to-WhatsApp',
        objective: 'WhatsApp Messages & COD Orders',
        budget: 25000,
        currency: 'PKR',
        startDate: subDays(now, 14),
        status: 'ACTIVE',
        createdById: focal1.id,
      },
    });

    await prisma.adMetricEntry.createMany({
      data: [
        { businessId: biz1.id, campaignId: camp1.id, entryDate: subDays(now, 10), spend: 3200, reach: 11400, clicks: 310, messages: 42, orders: 9, recordedById: focal1.id },
        { businessId: biz1.id, campaignId: camp1.id, entryDate: subDays(now, 7), spend: 3600, reach: 13200, clicks: 355, messages: 51, orders: 12, recordedById: focal1.id },
        { businessId: biz1.id, campaignId: camp1.id, entryDate: subDays(now, 4), spend: 3900, reach: 14800, clicks: 402, messages: 59, orders: 15, recordedById: focal1.id },
        { businessId: biz1.id, campaignId: camp1.id, entryDate: subDays(now, 1), spend: 4100, reach: 15900, clicks: 430, messages: 64, orders: 17, recordedById: focal1.id },
      ],
    });

    // Products
    await prisma.product.createMany({
      data: [
        {
          businessId: biz1.id,
          name: 'Sage Cotton 2-Piece Kurti Set',
          sku: 'ZRY-104',
          price: 4200,
          cost: 2150,
          photoStatus: 'READY',
          evaluationNotes: 'Strong margin (48.8%). Use waterproof poly-mailer inside branded Kraft sleeve to reduce transit creases.',
          evaluatedById: focal1.id,
          evaluatedAt: subDays(now, 5),
        },
        {
          businessId: biz1.id,
          name: 'Ivory Embroidered Tunic',
          sku: 'ZRY-109',
          price: 3600,
          cost: 2100,
          photoStatus: 'SHOOT_SCHEDULED',
          evaluationNotes: 'Consider bundling with matching trouser at PKR 4,950 to lift average order value.',
          evaluatedById: focal1.id,
          evaluatedAt: subDays(now, 3),
        },
        {
          businessId: biz2.id,
          name: 'Box of 6 Belgian Fudge Brownies',
          sku: 'MTH-001',
          price: 1850,
          cost: 880,
          photoStatus: 'NEEDS_PHOTO',
          evaluationNotes: 'Healthy margin. Add parchment divider and tamper seal sticker for local rider deliveries.',
          evaluatedById: focal1.id,
          evaluatedAt: subDays(now, 2),
        },
      ],
    });

    // Suppliers
    await prisma.supplier.createMany({
      data: [
        {
          businessId: biz1.id,
          name: 'Al-Karam Wholesale Cotton Mills',
          item: '60/60 Swiss Lawn Fabric',
          price: 680,
          unit: 'meter',
          leadTime: '4 days',
          reliabilityScore: 5,
          status: 'ACTIVE',
          notes: 'Consistent dye lots; minimum 40m per shade.',
          lastUpdatedById: focal1.id,
          lastUpdatedName: focal1.name,
        },
        {
          businessId: biz1.id,
          name: 'PakPack Custom Mailers',
          item: 'Printed Kraft Courier Boxes',
          price: 48,
          unit: 'box',
          leadTime: '7 days',
          reliabilityScore: 4,
          status: 'BACKUP',
          notes: 'Backup packaging supplier negotiated at 12% lower unit rate.',
          lastUpdatedById: focal1.id,
          lastUpdatedName: focal1.name,
        },
        {
          businessId: biz2.id,
          name: 'Karachi Cocoa & Dairy Supply',
          item: 'Belgian 54% Couverture Chocolate',
          price: 3400,
          unit: 'kg',
          leadTime: '2 days',
          reliabilityScore: 5,
          status: 'ACTIVE',
          notes: 'Cold-chain morning delivery confirmed.',
          lastUpdatedById: focal1.id,
          lastUpdatedName: focal1.name,
        },
      ],
    });

    // Orders
    await prisma.orderRecord.createMany({
      data: [
        {
          businessId: biz1.id,
          orderRef: 'ORD-2401',
          customerFirstName: 'Amna',
          city: 'Islamabad',
          itemsSummary: '1x Sage Cotton 2-Piece (M)',
          amount: 4450,
          isCod: true,
          courier: 'TCS',
          trackingNumber: 'TCS-8834102',
          status: 'DISPATCHED',
          orderDate: subDays(now, 1),
          createdById: owner1.id,
        },
        {
          businessId: biz1.id,
          orderRef: 'ORD-2402',
          customerFirstName: 'Zainab',
          city: 'Lahore',
          itemsSummary: '2x Ivory Embroidered Tunic (S, L)',
          amount: 7200,
          isCod: true,
          courier: 'PostEx',
          trackingNumber: 'PX-449120',
          status: 'DELIVERED',
          orderDate: subDays(now, 3),
          createdById: focal1.id,
        },
        {
          businessId: biz1.id,
          orderRef: 'ORD-2403',
          customerFirstName: 'Mehwish',
          city: 'Karachi',
          itemsSummary: '1x Sage Cotton 2-Piece (L)',
          amount: 4450,
          isCod: true,
          courier: 'Leopards',
          status: 'PACKED',
          orderDate: now,
          createdById: owner1.id,
        },
        {
          businessId: biz2.id,
          orderRef: 'MTH-108',
          customerFirstName: 'Huma',
          city: 'Karachi',
          itemsSummary: '2x Belgian Fudge Brownie Box',
          amount: 3700,
          isCod: true,
          courier: 'Bykea Rider',
          status: 'PLACED',
          orderDate: now,
          createdById: owner2.id,
        },
      ],
    });

    // Invoices
    await prisma.invoice.createMany({
      data: [
        {
          businessId: biz1.id,
          invoiceNumber: 'INV-2026-001',
          title: 'Growth Package — Monthly Retainer',
          amount: 38000,
          currency: 'PKR',
          dueDate: subDays(now, 5),
          status: 'PAID',
          issuedAt: subDays(now, 15),
          paidAt: subDays(now, 6),
          createdById: focal1.id,
        },
        {
          businessId: biz1.id,
          invoiceNumber: 'INV-2026-002',
          title: 'Brand Shoot Deposit (Summer Lawn)',
          amount: 24000,
          currency: 'PKR',
          dueDate: addDays(now, 4),
          status: 'ISSUED',
          issuedAt: subDays(now, 2),
          createdById: focal1.id,
        },
        {
          businessId: biz2.id,
          invoiceNumber: 'INV-2026-003',
          title: 'Starter Package — First Month',
          amount: 18000,
          currency: 'PKR',
          dueDate: addDays(now, 5),
          status: 'ISSUED',
          issuedAt: subDays(now, 1),
          createdById: focal1.id,
        },
      ],
    });

    // Messages & Callbacks
    const thread1 = await prisma.messageThread.create({
      data: { businessId: biz1.id, lastMessageAt: subDays(now, 0) },
    });
    await prisma.message.createMany({
      data: [
        {
          businessId: biz1.id,
          threadId: thread1.id,
          senderId: focal1.id,
          body: 'Assalam-o-Alaikum Sana! Batch 1 of your Summer Lawn carousel designs is uploaded under Deliverables. Let me know if the shade of green matches your fabric.',
          readByOwner: false,
          readByStaff: true,
          createdAt: subDays(now, 1),
        },
        {
          businessId: biz1.id,
          threadId: thread1.id,
          senderId: owner1.id,
          body: 'Walaikum Assalam Hira, thank you! Checking them right now from my phone.',
          readByOwner: true,
          readByStaff: true,
          createdAt: subDays(now, 0),
        },
      ],
    });

    const thread2 = await prisma.messageThread.create({
      data: { businessId: biz2.id, lastMessageAt: subDays(now, 1) },
    });
    await prisma.message.create({
      data: {
        businessId: biz2.id,
        threadId: thread2.id,
        senderId: focal1.id,
        body: 'Hi Nadia! We received your request for the Eid gift hamper flyers and our designer has started drafting.',
        readByOwner: false,
        readByStaff: true,
      },
    });

    await prisma.callbackRequest.create({
      data: {
        businessId: biz1.id,
        requestedById: owner1.id,
        preferredDay: 'Tomorrow',
        preferredTimeSlot: '2:00 PM - 3:00 PM',
        topic: 'Review startup website quote & summer shoot timeline',
        status: 'PENDING',
      },
    });

    // Weekly Update
    await prisma.weeklyUpdate.create({
      data: {
        businessId: biz1.id,
        authorId: focal1.id,
        summary: 'Meta ad cost per order improved by 18% this week while Batch 1 shoot creatives entered client review.',
        highlights: [
          '53 total ad orders recorded over the last 2 weeks',
          'Backup packaging supplier negotiated at 12% savings',
          'Startup website quote prepared for review',
        ],
        nextWeekFocus: 'Finalize carousel approvals and kick off website catalog structure.',
        weekOf: subDays(now, 2),
      },
    });

    // Notifications
    await prisma.notification.createMany({
      data: [
        {
          businessId: biz1.id,
          userId: owner1.id,
          title: 'Deliverable ready for your approval',
          body: 'Summer Lawn Carousel Preview (Set A) has been uploaded. Please approve or request changes.',
          link: '/dashboard/deliverables',
          read: false,
        },
        {
          businessId: biz1.id,
          userId: owner1.id,
          title: 'New quote ready: Startup Website',
          body: 'Hira Mansoor sent a quote of PKR 38,000 (12 business days).',
          link: '/dashboard/services',
          read: false,
        },
      ],
    });

    // Feedback & Contact Message
    await prisma.feedback.create({
      data: {
        businessId: biz1.id,
        userId: owner1.id,
        rating: 5,
        category: 'Focal Person Support',
        message: 'Having one person coordinate couriers and shoots saved me hours every week.',
        status: 'OPEN',
      },
    });

    await prisma.contactMessage.create({
      data: {
        name: 'Mariam Khan',
        contactInfo: 'mariam.crafts@example.com',
        subject: 'BECOME_CLIENT',
        message: 'I make handmade soy candles from home in Islamabad and need help setting up Instagram ads and safe delivery.',
        status: 'OPEN',
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: focal1.id,
        actorName: focal1.name,
        actorRole: focal1.role,
        businessId: biz1.id,
        action: 'CREATED_QUOTE',
        entityType: 'Quote',
        metadata: { amount: 38000, service: 'startup-website' },
      },
    });
  }

  // Ensure scalePkg is referenced to avoid unused warnings
  void scalePkg;

  console.log('Seed complete! Demo accounts password: Demo@12345');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
