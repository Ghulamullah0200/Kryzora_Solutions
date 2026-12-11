import { z } from 'zod';

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
    identifier: z
      .string()
      .trim()
      .min(4, 'Enter a valid email or phone number')
      .max(120),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(100),
    language: z.enum(['EN', 'UR']).default('EN'),
  })
  .refine(
    (data) => {
      const val = data.identifier;
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
      const isPhone = /^\+?[0-9\s-]{8,18}$/.test(val);
      return isEmail || isPhone;
    },
    {
      message: 'Please provide a valid email address or phone number',
      path: ['identifier'],
    },
  );

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Email or phone is required'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  identifier: z.string().trim().min(3, 'Email or phone is required'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Reset token is invalid'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

export const onboardingStep1Schema = z.object({
  businessName: z.string().trim().min(2, 'Business name is required').max(100),
  category: z.enum([
    'FASHION',
    'FOOD',
    'BEAUTY',
    'HANDMADE',
    'ELECTRONICS',
    'SERVICES',
    'OTHER',
  ]),
  city: z.string().trim().min(2, 'City is required').max(60),
  stage: z.enum(['IDEA_ONLY', 'UNDER_6_MONTHS', 'SIX_TO_24_MONTHS', 'OVER_2_YEARS']),
});

export const onboardingStep2Schema = z.object({
  salesChannels: z.array(z.string()).min(1, 'Select at least one place where you sell'),
  instagramHandle: z.string().trim().max(100).optional().or(z.literal('')),
  whatsappInfo: z.string().trim().max(100).optional().or(z.literal('')),
  facebookHandle: z.string().trim().max(100).optional().or(z.literal('')),
  websiteUrl: z.string().trim().max(200).optional().or(z.literal('')),
});

export const onboardingStep3Schema = z.object({
  productsCount: z.coerce.number().int().min(0).max(100000).optional().nullable(),
  monthlyOrders: z.coerce.number().int().min(0).max(1000000).optional().nullable(),
  adBudgetRange: z.string().trim().max(60).optional().or(z.literal('')),
});

export const onboardingStep4Schema = z.object({
  challenges: z.array(z.string()).min(1, 'Select at least one challenge'),
});

export const onboardingStep5Schema = z.object({
  goals: z.array(z.string()).min(1, 'Select at least one goal'),
  interestedServices: z.array(z.string()).default([]),
});

export const onboardingStep6Schema = z.object({
  language: z.enum(['EN', 'UR']),
  preferredContactTime: z.string().trim().min(2, 'Preferred contact time is required').max(60),
  ownerGender: z.string().trim().max(30).optional().or(z.literal('')),
});

export const contactFormSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(80),
  contactInfo: z.string().trim().min(4, 'Email or phone is required').max(120),
  subject: z.enum(['GENERAL', 'BECOME_CLIENT', 'PARTNERSHIP', 'SUPPORT']),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(2000),
  websiteHoneypot: z.string().max(0).optional().default(''),
});

export const serviceRequestSchema = z.object({
  serviceId: z.string().min(1, 'Service is required'),
  goal: z.string().trim().min(5, 'Describe your goal for this service').max(500),
  notes: z.string().trim().max(2000).optional().or(z.literal('')),
  referenceLinks: z.string().trim().max(1000).optional().or(z.literal('')),
  preferredStartDate: z.string().optional().or(z.literal('')),
});

export const quoteCreateSchema = z.object({
  serviceRequestId: z.string().min(1),
  scope: z.string().trim().min(10, 'Scope is required').max(2000),
  priceAmount: z.coerce.number().int().min(0).max(10000000),
  timeline: z.string().trim().min(2, 'Timeline is required').max(100),
});

export const quoteRespondSchema = z.object({
  quoteId: z.string().min(1),
  decision: z.enum(['ACCEPTED', 'DECLINED']),
  comment: z.string().trim().max(1000).optional().or(z.literal('')),
});

export const deliverableCreateSchema = z.object({
  businessId: z.string().min(1),
  serviceRequestId: z.string().optional().or(z.literal('')),
  taskId: z.string().optional().or(z.literal('')),
  title: z.string().trim().min(2, 'Title is required').max(120),
  description: z.string().trim().max(1000).optional().or(z.literal('')),
  type: z.enum(['IMAGE', 'DOCUMENT', 'VIDEO_LINK']),
  url: z.string().trim().url('Provide a valid URL'),
  fileName: z.string().trim().max(200).optional().or(z.literal('')),
  fileSize: z.coerce.number().int().nonnegative().optional().nullable(),
});

export const deliverableDecisionSchema = z.object({
  deliverableId: z.string().min(1),
  decision: z.enum(['APPROVED', 'CHANGES_REQUESTED']),
  comment: z.string().trim().max(1000).optional().or(z.literal('')),
});

export const callbackRequestSchema = z.object({
  preferredDay: z.string().trim().min(2, 'Select a preferred day').max(40),
  preferredTimeSlot: z.string().trim().min(2, 'Select a time slot').max(60),
  topic: z.string().trim().min(4, 'Briefly describe what you want to discuss').max(300),
});

export const messageSendSchema = z.object({
  businessId: z.string().min(1),
  body: z.string().trim().min(1, 'Message cannot be empty').max(2000),
  attachmentUrl: z.string().trim().url().optional().or(z.literal('')),
  attachmentName: z.string().trim().max(200).optional().or(z.literal('')),
});

export const contentPostSchema = z.object({
  businessId: z.string().min(1),
  scheduledDate: z.string().min(1),
  platform: z.string().trim().min(2).max(40).default('Instagram'),
  title: z.string().trim().min(2).max(120),
  caption: z.string().trim().min(2).max(2200),
  mediaUrl: z.string().trim().url().optional().or(z.literal('')),
  status: z.enum(['IDEA', 'DRAFT', 'AWAITING_APPROVAL', 'SCHEDULED', 'PUBLISHED']).default('DRAFT'),
});

export const adCampaignSchema = z.object({
  businessId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  objective: z.string().trim().min(2).max(120),
  budget: z.coerce.number().int().min(100).max(100000000),
  startDate: z.string().min(1),
  endDate: z.string().optional().or(z.literal('')),
  status: z.enum(['PLANNED', 'ACTIVE', 'PAUSED', 'COMPLETED']).default('ACTIVE'),
});

export const adMetricSchema = z.object({
  businessId: z.string().min(1),
  campaignId: z.string().min(1),
  entryDate: z.string().min(1),
  spend: z.coerce.number().int().min(0),
  reach: z.coerce.number().int().min(0),
  clicks: z.coerce.number().int().min(0),
  messages: z.coerce.number().int().min(0),
  orders: z.coerce.number().int().min(0),
  notes: z.string().trim().max(500).optional().or(z.literal('')),
});

export const productSchema = z.object({
  businessId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  sku: z.string().trim().max(60).optional().or(z.literal('')),
  price: z.coerce.number().int().min(0),
  cost: z.coerce.number().int().min(0),
  photoStatus: z.string().trim().max(40).default('NEEDS_PHOTO'),
  photoUrl: z.string().trim().url().optional().or(z.literal('')),
  evaluationNotes: z.string().trim().max(2000).optional().or(z.literal('')),
});

export const supplierSchema = z.object({
  businessId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  item: z.string().trim().min(2).max(120),
  price: z.coerce.number().int().min(0),
  unit: z.string().trim().min(1).max(30).default('unit'),
  leadTime: z.string().trim().min(1).max(60),
  reliabilityScore: z.coerce.number().int().min(1).max(5),
  status: z.enum(['ACTIVE', 'BACKUP', 'DROPPED', 'UNDER_NEGOTIATION']).default('ACTIVE'),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
});

export const orderRecordSchema = z.object({
  businessId: z.string().min(1),
  orderRef: z.string().trim().min(2).max(60),
  customerFirstName: z.string().trim().min(1).max(60),
  city: z.string().trim().min(2).max(60),
  itemsSummary: z.string().trim().min(2).max(300),
  amount: z.coerce.number().int().min(0),
  isCod: z.boolean().default(true),
  courier: z.string().trim().max(60).optional().or(z.literal('')),
  trackingNumber: z.string().trim().max(80).optional().or(z.literal('')),
  status: z.enum(['PLACED', 'PACKED', 'DISPATCHED', 'DELIVERED', 'RETURNED']).default('PLACED'),
  orderDate: z.string().optional().or(z.literal('')),
});

export const invoiceCreateSchema = z.object({
  businessId: z.string().min(1),
  title: z.string().trim().min(3).max(160),
  amount: z.coerce.number().int().min(1),
  dueDate: z.string().min(1),
  status: z.enum(['DRAFT', 'ISSUED']).default('ISSUED'),
});

export const paymentClaimSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.coerce.number().int().min(1),
  referenceNote: z.string().trim().min(2, 'Enter transfer or transaction reference').max(300),
  proofUrl: z.string().trim().url().optional().or(z.literal('')),
});

export const feedbackSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  category: z.string().trim().min(2).max(60),
  message: z.string().trim().min(5, 'Feedback must be at least 5 characters').max(1500),
});
