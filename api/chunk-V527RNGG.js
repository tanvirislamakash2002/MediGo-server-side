var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/lib/auth.ts
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";

// src/lib/prisma.ts
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";

// src/generated/prisma/client.ts
import * as path from "path";
import { fileURLToPath } from "url";

// src/generated/prisma/internal/class.ts
import * as runtime from "@prisma/client/runtime/client";
var config = {
  "previewFeatures": [],
  "clientVersion": "7.5.0",
  "engineVersion": "280c870be64f457428992c43c1f6d557fab6e29e",
  "activeProvider": "postgresql",
  "inlineSchema": 'enum Role {\n  CUSTOMER\n  SELLER\n  ADMIN\n}\n\nmodel User {\n  id                      String   @id\n  name                    String\n  email                   String   @unique\n  emailVerified           Boolean  @default(false)\n  image                   String?\n  createdAt               DateTime @default(now())\n  updatedAt               DateTime @updatedAt\n  role                    String?  @default("CUSTOMER")\n  phone                   String?\n  address                 String?\n  isActive                Boolean? @default(true)\n  notificationPreferences Json?\n\n  customerAddresses CustomerAddress[]\n  wishlists         Wishlist[]\n  seller            Seller?\n  sessions          Session[]\n  accounts          Account[]\n  medicines         Medicine[]        @relation("SellerMedicines")\n  orders            Order[]           @relation("CustomerOrders")\n  orderItems        OrderItem[]       @relation("SellerOrderItems")\n  reviews           Review[]\n\n  cart Cart?\n\n  @@map("user")\n}\n\nmodel Session {\n  id        String   @id\n  expiresAt DateTime\n  token     String\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n  ipAddress String?\n  userAgent String?\n  userId    String\n  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)\n\n  @@unique([token])\n  @@index([userId])\n  @@map("session")\n}\n\nmodel Account {\n  id                    String    @id\n  accountId             String\n  providerId            String\n  userId                String\n  user                  User      @relation(fields: [userId], references: [id], onDelete: Cascade)\n  accessToken           String?\n  refreshToken          String?\n  idToken               String?\n  accessTokenExpiresAt  DateTime?\n  refreshTokenExpiresAt DateTime?\n  scope                 String?\n  password              String?\n  createdAt             DateTime  @default(now())\n  updatedAt             DateTime  @updatedAt\n\n  @@index([userId])\n  @@map("account")\n}\n\nmodel Verification {\n  id         String   @id\n  identifier String\n  value      String\n  expiresAt  DateTime\n  createdAt  DateTime @default(now())\n  updatedAt  DateTime @updatedAt\n\n  @@index([identifier])\n  @@map("verification")\n}\n\n// Cart model - one cart per user\nmodel Cart {\n  id        String     @id @default(uuid())\n  userId    String     @unique // One-to-one relation with User\n  user      User       @relation(fields: [userId], references: [id], onDelete: Cascade)\n  items     CartItem[]\n  createdAt DateTime   @default(now())\n  updatedAt DateTime   @updatedAt\n\n  @@map("carts")\n}\n\n// CartItem model - items in cart\nmodel CartItem {\n  id         String   @id @default(uuid())\n  cartId     String\n  cart       Cart     @relation(fields: [cartId], references: [id], onDelete: Cascade)\n  medicineId String\n  medicine   Medicine @relation(fields: [medicineId], references: [id], onDelete: Restrict)\n  quantity   Int      @default(1)\n  createdAt  DateTime @default(now())\n  updatedAt  DateTime @updatedAt\n\n  @@unique([cartId, medicineId]) // Prevent duplicate items in same cart\n  @@map("cart_items")\n}\n\nmodel CustomerAddress {\n  id            String   @id @default(uuid())\n  userId        String\n  user          User     @relation(fields: [userId], references: [id], onDelete: Cascade)\n  recipientName String\n  street        String\n  city          String\n  state         String?\n  postalCode    String\n  country       String\n  phone         String?\n  isDefault     Boolean  @default(false)\n  createdAt     DateTime @default(now())\n  updatedAt     DateTime @updatedAt\n\n  @@map("customer_addresses")\n}\n\nmodel Wishlist {\n  id         String   @id @default(uuid())\n  userId     String\n  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)\n  medicineId String\n  medicine   Medicine @relation(fields: [medicineId], references: [id], onDelete: Cascade)\n  createdAt  DateTime @default(now())\n\n  @@unique([userId, medicineId])\n  @@map("wishlists")\n}\n\nmodel Category {\n  id          String   @id @default(uuid())\n  name        String   @unique\n  description String?\n  createdAt   DateTime @default(now())\n  updatedAt   DateTime @updatedAt\n\n  medicines Medicine[]\n}\n\nmodel Medicine {\n  id                   String   @id @default(uuid())\n  name                 String\n  description          String   @db.Text\n  price                Float\n  stock                Int\n  manufacturer         String\n  imageUrl             String?\n  requiresPrescription Boolean  @default(false)\n  createdAt            DateTime @default(now())\n  updatedAt            DateTime @updatedAt\n\n  categoryId String\n  sellerId   String\n\n  category   Category    @relation(fields: [categoryId], references: [id], onDelete: Restrict)\n  seller     User        @relation("SellerMedicines", fields: [sellerId], references: [id], onDelete: Cascade)\n  orderItems OrderItem[]\n  reviews    Review[]\n\n  cartItems CartItem[]\n\n  wishlists Wishlist[]\n\n  @@map("medicines")\n}\n\nenum OrderStatus {\n  PLACED\n  PROCESSING\n  SHIPPED\n  DELIVERED\n  CANCELLED\n}\n\nmodel Order {\n  id              String      @id @default(uuid())\n  totalAmount     Float\n  status          OrderStatus @default(PLACED)\n  shippingAddress String\n  phone           String\n  createdAt       DateTime    @default(now())\n  updatedAt       DateTime    @updatedAt\n\n  customerId String\n\n  customer   User        @relation("CustomerOrders", fields: [customerId], references: [id], onDelete: Restrict)\n  orderItems OrderItem[]\n}\n\nmodel OrderItem {\n  id        String   @id @default(uuid())\n  quantity  Int\n  price     Float\n  createdAt DateTime @default(now())\n\n  orderId    String\n  medicineId String\n  sellerId   String\n\n  order    Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)\n  medicine Medicine @relation(fields: [medicineId], references: [id], onDelete: Cascade) // Changed to Cascade\n  seller   User     @relation("SellerOrderItems", fields: [sellerId], references: [id], onDelete: Restrict)\n\n  @@unique([orderId, medicineId])\n}\n\nmodel Review {\n  id        String   @id @default(uuid())\n  rating    Int\n  comment   String?  @db.Text\n  createdAt DateTime @default(now())\n  updatedAt DateTime @updatedAt\n\n  customerId String\n  medicineId String\n\n  customer User     @relation(fields: [customerId], references: [id], onDelete: Cascade)\n  medicine Medicine @relation(fields: [medicineId], references: [id], onDelete: Cascade)\n\n  @@unique([customerId, medicineId])\n}\n\ngenerator client {\n  provider = "prisma-client"\n  output   = "../../src/generated/prisma"\n}\n\ndatasource db {\n  provider = "postgresql"\n}\n\nmodel Seller {\n  id                      String   @id @default(uuid())\n  userId                  String   @unique\n  user                    User     @relation(fields: [userId], references: [id], onDelete: Cascade)\n  storeName               String?\n  storeDescription        String?\n  storeLogo               String?\n  businessHours           Json?\n  shippingSettings        Json?\n  returnPolicy            Json?\n  payoutInfo              Json?\n  notificationPreferences Json?\n  isActive                Boolean  @default(true)\n  isPaused                Boolean  @default(false)\n  pausedReason            String?\n  createdAt               DateTime @default(now())\n  updatedAt               DateTime @updatedAt\n\n  documents SellerDocument[]\n\n  @@map("sellers")\n}\n\nmodel SellerDocument {\n  id           String   @id @default(uuid())\n  sellerId     String\n  seller       Seller   @relation(fields: [sellerId], references: [id], onDelete: Cascade)\n  documentType String\n  documentUrl  String\n  status       String   @default("PENDING")\n  uploadedAt   DateTime @default(now())\n\n  @@map("seller_documents")\n}\n',
  "runtimeDataModel": {
    "models": {},
    "enums": {},
    "types": {}
  },
  "parameterizationSchema": {
    "strings": [],
    "graph": ""
  }
};
config.runtimeDataModel = JSON.parse('{"models":{"User":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"name","kind":"scalar","type":"String"},{"name":"email","kind":"scalar","type":"String"},{"name":"emailVerified","kind":"scalar","type":"Boolean"},{"name":"image","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"role","kind":"scalar","type":"String"},{"name":"phone","kind":"scalar","type":"String"},{"name":"address","kind":"scalar","type":"String"},{"name":"isActive","kind":"scalar","type":"Boolean"},{"name":"notificationPreferences","kind":"scalar","type":"Json"},{"name":"customerAddresses","kind":"object","type":"CustomerAddress","relationName":"CustomerAddressToUser"},{"name":"wishlists","kind":"object","type":"Wishlist","relationName":"UserToWishlist"},{"name":"seller","kind":"object","type":"Seller","relationName":"SellerToUser"},{"name":"sessions","kind":"object","type":"Session","relationName":"SessionToUser"},{"name":"accounts","kind":"object","type":"Account","relationName":"AccountToUser"},{"name":"medicines","kind":"object","type":"Medicine","relationName":"SellerMedicines"},{"name":"orders","kind":"object","type":"Order","relationName":"CustomerOrders"},{"name":"orderItems","kind":"object","type":"OrderItem","relationName":"SellerOrderItems"},{"name":"reviews","kind":"object","type":"Review","relationName":"ReviewToUser"},{"name":"cart","kind":"object","type":"Cart","relationName":"CartToUser"}],"dbName":"user"},"Session":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"expiresAt","kind":"scalar","type":"DateTime"},{"name":"token","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"ipAddress","kind":"scalar","type":"String"},{"name":"userAgent","kind":"scalar","type":"String"},{"name":"userId","kind":"scalar","type":"String"},{"name":"user","kind":"object","type":"User","relationName":"SessionToUser"}],"dbName":"session"},"Account":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"accountId","kind":"scalar","type":"String"},{"name":"providerId","kind":"scalar","type":"String"},{"name":"userId","kind":"scalar","type":"String"},{"name":"user","kind":"object","type":"User","relationName":"AccountToUser"},{"name":"accessToken","kind":"scalar","type":"String"},{"name":"refreshToken","kind":"scalar","type":"String"},{"name":"idToken","kind":"scalar","type":"String"},{"name":"accessTokenExpiresAt","kind":"scalar","type":"DateTime"},{"name":"refreshTokenExpiresAt","kind":"scalar","type":"DateTime"},{"name":"scope","kind":"scalar","type":"String"},{"name":"password","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":"account"},"Verification":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"identifier","kind":"scalar","type":"String"},{"name":"value","kind":"scalar","type":"String"},{"name":"expiresAt","kind":"scalar","type":"DateTime"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":"verification"},"Cart":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"userId","kind":"scalar","type":"String"},{"name":"user","kind":"object","type":"User","relationName":"CartToUser"},{"name":"items","kind":"object","type":"CartItem","relationName":"CartToCartItem"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":"carts"},"CartItem":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"cartId","kind":"scalar","type":"String"},{"name":"cart","kind":"object","type":"Cart","relationName":"CartToCartItem"},{"name":"medicineId","kind":"scalar","type":"String"},{"name":"medicine","kind":"object","type":"Medicine","relationName":"CartItemToMedicine"},{"name":"quantity","kind":"scalar","type":"Int"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":"cart_items"},"CustomerAddress":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"userId","kind":"scalar","type":"String"},{"name":"user","kind":"object","type":"User","relationName":"CustomerAddressToUser"},{"name":"recipientName","kind":"scalar","type":"String"},{"name":"street","kind":"scalar","type":"String"},{"name":"city","kind":"scalar","type":"String"},{"name":"state","kind":"scalar","type":"String"},{"name":"postalCode","kind":"scalar","type":"String"},{"name":"country","kind":"scalar","type":"String"},{"name":"phone","kind":"scalar","type":"String"},{"name":"isDefault","kind":"scalar","type":"Boolean"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"}],"dbName":"customer_addresses"},"Wishlist":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"userId","kind":"scalar","type":"String"},{"name":"user","kind":"object","type":"User","relationName":"UserToWishlist"},{"name":"medicineId","kind":"scalar","type":"String"},{"name":"medicine","kind":"object","type":"Medicine","relationName":"MedicineToWishlist"},{"name":"createdAt","kind":"scalar","type":"DateTime"}],"dbName":"wishlists"},"Category":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"name","kind":"scalar","type":"String"},{"name":"description","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"medicines","kind":"object","type":"Medicine","relationName":"CategoryToMedicine"}],"dbName":null},"Medicine":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"name","kind":"scalar","type":"String"},{"name":"description","kind":"scalar","type":"String"},{"name":"price","kind":"scalar","type":"Float"},{"name":"stock","kind":"scalar","type":"Int"},{"name":"manufacturer","kind":"scalar","type":"String"},{"name":"imageUrl","kind":"scalar","type":"String"},{"name":"requiresPrescription","kind":"scalar","type":"Boolean"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"categoryId","kind":"scalar","type":"String"},{"name":"sellerId","kind":"scalar","type":"String"},{"name":"category","kind":"object","type":"Category","relationName":"CategoryToMedicine"},{"name":"seller","kind":"object","type":"User","relationName":"SellerMedicines"},{"name":"orderItems","kind":"object","type":"OrderItem","relationName":"MedicineToOrderItem"},{"name":"reviews","kind":"object","type":"Review","relationName":"MedicineToReview"},{"name":"cartItems","kind":"object","type":"CartItem","relationName":"CartItemToMedicine"},{"name":"wishlists","kind":"object","type":"Wishlist","relationName":"MedicineToWishlist"}],"dbName":"medicines"},"Order":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"totalAmount","kind":"scalar","type":"Float"},{"name":"status","kind":"enum","type":"OrderStatus"},{"name":"shippingAddress","kind":"scalar","type":"String"},{"name":"phone","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"customerId","kind":"scalar","type":"String"},{"name":"customer","kind":"object","type":"User","relationName":"CustomerOrders"},{"name":"orderItems","kind":"object","type":"OrderItem","relationName":"OrderToOrderItem"}],"dbName":null},"OrderItem":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"quantity","kind":"scalar","type":"Int"},{"name":"price","kind":"scalar","type":"Float"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"orderId","kind":"scalar","type":"String"},{"name":"medicineId","kind":"scalar","type":"String"},{"name":"sellerId","kind":"scalar","type":"String"},{"name":"order","kind":"object","type":"Order","relationName":"OrderToOrderItem"},{"name":"medicine","kind":"object","type":"Medicine","relationName":"MedicineToOrderItem"},{"name":"seller","kind":"object","type":"User","relationName":"SellerOrderItems"}],"dbName":null},"Review":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"rating","kind":"scalar","type":"Int"},{"name":"comment","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"customerId","kind":"scalar","type":"String"},{"name":"medicineId","kind":"scalar","type":"String"},{"name":"customer","kind":"object","type":"User","relationName":"ReviewToUser"},{"name":"medicine","kind":"object","type":"Medicine","relationName":"MedicineToReview"}],"dbName":null},"Seller":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"userId","kind":"scalar","type":"String"},{"name":"user","kind":"object","type":"User","relationName":"SellerToUser"},{"name":"storeName","kind":"scalar","type":"String"},{"name":"storeDescription","kind":"scalar","type":"String"},{"name":"storeLogo","kind":"scalar","type":"String"},{"name":"businessHours","kind":"scalar","type":"Json"},{"name":"shippingSettings","kind":"scalar","type":"Json"},{"name":"returnPolicy","kind":"scalar","type":"Json"},{"name":"payoutInfo","kind":"scalar","type":"Json"},{"name":"notificationPreferences","kind":"scalar","type":"Json"},{"name":"isActive","kind":"scalar","type":"Boolean"},{"name":"isPaused","kind":"scalar","type":"Boolean"},{"name":"pausedReason","kind":"scalar","type":"String"},{"name":"createdAt","kind":"scalar","type":"DateTime"},{"name":"updatedAt","kind":"scalar","type":"DateTime"},{"name":"documents","kind":"object","type":"SellerDocument","relationName":"SellerToSellerDocument"}],"dbName":"sellers"},"SellerDocument":{"fields":[{"name":"id","kind":"scalar","type":"String"},{"name":"sellerId","kind":"scalar","type":"String"},{"name":"seller","kind":"object","type":"Seller","relationName":"SellerToSellerDocument"},{"name":"documentType","kind":"scalar","type":"String"},{"name":"documentUrl","kind":"scalar","type":"String"},{"name":"status","kind":"scalar","type":"String"},{"name":"uploadedAt","kind":"scalar","type":"DateTime"}],"dbName":"seller_documents"}},"enums":{},"types":{}}');
config.parameterizationSchema = {
  strings: JSON.parse('["where","orderBy","cursor","user","customerAddresses","medicines","_count","category","seller","customer","orderItems","order","medicine","reviews","items","cart","cartItems","wishlists","documents","sessions","accounts","orders","User.findUnique","User.findUniqueOrThrow","User.findFirst","User.findFirstOrThrow","User.findMany","data","User.createOne","User.createMany","User.createManyAndReturn","User.updateOne","User.updateMany","User.updateManyAndReturn","create","update","User.upsertOne","User.deleteOne","User.deleteMany","having","_min","_max","User.groupBy","User.aggregate","Session.findUnique","Session.findUniqueOrThrow","Session.findFirst","Session.findFirstOrThrow","Session.findMany","Session.createOne","Session.createMany","Session.createManyAndReturn","Session.updateOne","Session.updateMany","Session.updateManyAndReturn","Session.upsertOne","Session.deleteOne","Session.deleteMany","Session.groupBy","Session.aggregate","Account.findUnique","Account.findUniqueOrThrow","Account.findFirst","Account.findFirstOrThrow","Account.findMany","Account.createOne","Account.createMany","Account.createManyAndReturn","Account.updateOne","Account.updateMany","Account.updateManyAndReturn","Account.upsertOne","Account.deleteOne","Account.deleteMany","Account.groupBy","Account.aggregate","Verification.findUnique","Verification.findUniqueOrThrow","Verification.findFirst","Verification.findFirstOrThrow","Verification.findMany","Verification.createOne","Verification.createMany","Verification.createManyAndReturn","Verification.updateOne","Verification.updateMany","Verification.updateManyAndReturn","Verification.upsertOne","Verification.deleteOne","Verification.deleteMany","Verification.groupBy","Verification.aggregate","Cart.findUnique","Cart.findUniqueOrThrow","Cart.findFirst","Cart.findFirstOrThrow","Cart.findMany","Cart.createOne","Cart.createMany","Cart.createManyAndReturn","Cart.updateOne","Cart.updateMany","Cart.updateManyAndReturn","Cart.upsertOne","Cart.deleteOne","Cart.deleteMany","Cart.groupBy","Cart.aggregate","CartItem.findUnique","CartItem.findUniqueOrThrow","CartItem.findFirst","CartItem.findFirstOrThrow","CartItem.findMany","CartItem.createOne","CartItem.createMany","CartItem.createManyAndReturn","CartItem.updateOne","CartItem.updateMany","CartItem.updateManyAndReturn","CartItem.upsertOne","CartItem.deleteOne","CartItem.deleteMany","_avg","_sum","CartItem.groupBy","CartItem.aggregate","CustomerAddress.findUnique","CustomerAddress.findUniqueOrThrow","CustomerAddress.findFirst","CustomerAddress.findFirstOrThrow","CustomerAddress.findMany","CustomerAddress.createOne","CustomerAddress.createMany","CustomerAddress.createManyAndReturn","CustomerAddress.updateOne","CustomerAddress.updateMany","CustomerAddress.updateManyAndReturn","CustomerAddress.upsertOne","CustomerAddress.deleteOne","CustomerAddress.deleteMany","CustomerAddress.groupBy","CustomerAddress.aggregate","Wishlist.findUnique","Wishlist.findUniqueOrThrow","Wishlist.findFirst","Wishlist.findFirstOrThrow","Wishlist.findMany","Wishlist.createOne","Wishlist.createMany","Wishlist.createManyAndReturn","Wishlist.updateOne","Wishlist.updateMany","Wishlist.updateManyAndReturn","Wishlist.upsertOne","Wishlist.deleteOne","Wishlist.deleteMany","Wishlist.groupBy","Wishlist.aggregate","Category.findUnique","Category.findUniqueOrThrow","Category.findFirst","Category.findFirstOrThrow","Category.findMany","Category.createOne","Category.createMany","Category.createManyAndReturn","Category.updateOne","Category.updateMany","Category.updateManyAndReturn","Category.upsertOne","Category.deleteOne","Category.deleteMany","Category.groupBy","Category.aggregate","Medicine.findUnique","Medicine.findUniqueOrThrow","Medicine.findFirst","Medicine.findFirstOrThrow","Medicine.findMany","Medicine.createOne","Medicine.createMany","Medicine.createManyAndReturn","Medicine.updateOne","Medicine.updateMany","Medicine.updateManyAndReturn","Medicine.upsertOne","Medicine.deleteOne","Medicine.deleteMany","Medicine.groupBy","Medicine.aggregate","Order.findUnique","Order.findUniqueOrThrow","Order.findFirst","Order.findFirstOrThrow","Order.findMany","Order.createOne","Order.createMany","Order.createManyAndReturn","Order.updateOne","Order.updateMany","Order.updateManyAndReturn","Order.upsertOne","Order.deleteOne","Order.deleteMany","Order.groupBy","Order.aggregate","OrderItem.findUnique","OrderItem.findUniqueOrThrow","OrderItem.findFirst","OrderItem.findFirstOrThrow","OrderItem.findMany","OrderItem.createOne","OrderItem.createMany","OrderItem.createManyAndReturn","OrderItem.updateOne","OrderItem.updateMany","OrderItem.updateManyAndReturn","OrderItem.upsertOne","OrderItem.deleteOne","OrderItem.deleteMany","OrderItem.groupBy","OrderItem.aggregate","Review.findUnique","Review.findUniqueOrThrow","Review.findFirst","Review.findFirstOrThrow","Review.findMany","Review.createOne","Review.createMany","Review.createManyAndReturn","Review.updateOne","Review.updateMany","Review.updateManyAndReturn","Review.upsertOne","Review.deleteOne","Review.deleteMany","Review.groupBy","Review.aggregate","Seller.findUnique","Seller.findUniqueOrThrow","Seller.findFirst","Seller.findFirstOrThrow","Seller.findMany","Seller.createOne","Seller.createMany","Seller.createManyAndReturn","Seller.updateOne","Seller.updateMany","Seller.updateManyAndReturn","Seller.upsertOne","Seller.deleteOne","Seller.deleteMany","Seller.groupBy","Seller.aggregate","SellerDocument.findUnique","SellerDocument.findUniqueOrThrow","SellerDocument.findFirst","SellerDocument.findFirstOrThrow","SellerDocument.findMany","SellerDocument.createOne","SellerDocument.createMany","SellerDocument.createManyAndReturn","SellerDocument.updateOne","SellerDocument.updateMany","SellerDocument.updateManyAndReturn","SellerDocument.upsertOne","SellerDocument.deleteOne","SellerDocument.deleteMany","SellerDocument.groupBy","SellerDocument.aggregate","AND","OR","NOT","id","sellerId","documentType","documentUrl","status","uploadedAt","equals","in","notIn","lt","lte","gt","gte","not","contains","startsWith","endsWith","userId","storeName","storeDescription","storeLogo","businessHours","shippingSettings","returnPolicy","payoutInfo","notificationPreferences","isActive","isPaused","pausedReason","createdAt","updatedAt","string_contains","string_starts_with","string_ends_with","array_starts_with","array_ends_with","array_contains","every","some","none","rating","comment","customerId","medicineId","quantity","price","orderId","totalAmount","OrderStatus","shippingAddress","phone","name","description","stock","manufacturer","imageUrl","requiresPrescription","categoryId","recipientName","street","city","state","postalCode","country","isDefault","cartId","identifier","value","expiresAt","accountId","providerId","accessToken","refreshToken","idToken","accessTokenExpiresAt","refreshTokenExpiresAt","scope","password","token","ipAddress","userAgent","email","emailVerified","image","role","address","cartId_medicineId","customerId_medicineId","orderId_medicineId","userId_medicineId","is","isNot","connectOrCreate","upsert","createMany","set","disconnect","delete","connect","updateMany","deleteMany","increment","decrement","multiply","divide"]'),
  graph: "sAeJAfABGQQAANYDACAFAADCAwAgCAAA2AMAIAoAANwDACANAADdAwAgDwAA3gMAIBEAANcDACATAADZAwAgFAAA2gMAIBUAANsDACCOAgAA1AMAMI8CAABGABCQAgAA1AMAMJECAQAAAAGqAgAArgMAIKsCIADVAwAhrgJAALADACGvAkAAsAMAIcMCAQCtAwAhxAIBAMEDACHiAgEAAAAB4wIgAK8DACHkAgEArQMAIeUCAQCtAwAh5gIBAK0DACEBAAAAAQAgEAMAALEDACCOAgAA9QMAMI8CAAADABCQAgAA9QMAMJECAQDBAwAhogIBAMEDACGuAkAAsAMAIa8CQACwAwAhwwIBAK0DACHLAgEAwQMAIcwCAQDBAwAhzQIBAMEDACHOAgEArQMAIc8CAQDBAwAh0AIBAMEDACHRAiAArwMAIQMDAACTBAAgwwIAAP0DACDOAgAA_QMAIBADAACxAwAgjgIAAPUDADCPAgAAAwAQkAIAAPUDADCRAgEAAAABogIBAMEDACGuAkAAsAMAIa8CQACwAwAhwwIBAK0DACHLAgEAwQMAIcwCAQDBAwAhzQIBAMEDACHOAgEArQMAIc8CAQDBAwAh0AIBAMEDACHRAiAArwMAIQMAAAADACABAAAEADACAAAFACAJAwAAsQMAIAwAAOsDACCOAgAA9AMAMI8CAAAHABCQAgAA9AMAMJECAQDBAwAhogIBAMEDACGuAkAAsAMAIbwCAQDBAwAhAgMAAJMEACAMAADEBgAgCgMAALEDACAMAADrAwAgjgIAAPQDADCPAgAABwAQkAIAAPQDADCRAgEAAAABogIBAMEDACGuAkAAsAMAIbwCAQDBAwAh6gIAAPMDACADAAAABwAgAQAACAAwAgAACQAgFQcAAPIDACAIAACxAwAgCgAA3AMAIA0AAN0DACAQAADIAwAgEQAA1wMAII4CAADxAwAwjwIAAAsAEJACAADxAwAwkQIBAMEDACGSAgEAwQMAIa4CQACwAwAhrwJAALADACG-AggA4AMAIcQCAQDBAwAhxQIBAMEDACHGAgIA6QMAIccCAQDBAwAhyAIBAK0DACHJAiAArwMAIcoCAQDBAwAhBwcAAMYGACAIAACTBAAgCgAAwQYAIA0AAMIGACAQAAC2BQAgEQAAvAYAIMgCAAD9AwAgFQcAAPIDACAIAACxAwAgCgAA3AMAIA0AAN0DACAQAADIAwAgEQAA1wMAII4CAADxAwAwjwIAAAsAEJACAADxAwAwkQIBAAAAAZICAQDBAwAhrgJAALADACGvAkAAsAMAIb4CCADgAwAhxAIBAMEDACHFAgEAwQMAIcYCAgDpAwAhxwIBAMEDACHIAgEArQMAIckCIACvAwAhygIBAMEDACEDAAAACwAgAQAADAAwAgAADQAgAQAAAAsAIA0IAACxAwAgCwAA8AMAIAwAAOsDACCOAgAA7wMAMI8CAAAQABCQAgAA7wMAMJECAQDBAwAhkgIBAMEDACGuAkAAsAMAIbwCAQDBAwAhvQICAOkDACG-AggA4AMAIb8CAQDBAwAhAwgAAJMEACALAADFBgAgDAAAxAYAIA4IAACxAwAgCwAA8AMAIAwAAOsDACCOAgAA7wMAMI8CAAAQABCQAgAA7wMAMJECAQAAAAGSAgEAwQMAIa4CQACwAwAhvAIBAMEDACG9AgIA6QMAIb4CCADgAwAhvwIBAMEDACHpAgAA7gMAIAMAAAAQACABAAARADACAAASACADAAAAEAAgAQAAEQAwAgAAEgAgAQAAABAAIAwJAACxAwAgDAAA6wMAII4CAADtAwAwjwIAABYAEJACAADtAwAwkQIBAMEDACGuAkAAsAMAIa8CQACwAwAhuQICAOkDACG6AgEArQMAIbsCAQDBAwAhvAIBAMEDACEDCQAAkwQAIAwAAMQGACC6AgAA_QMAIA0JAACxAwAgDAAA6wMAII4CAADtAwAwjwIAABYAEJACAADtAwAwkQIBAAAAAa4CQACwAwAhrwJAALADACG5AgIA6QMAIboCAQCtAwAhuwIBAMEDACG8AgEAwQMAIegCAADsAwAgAwAAABYAIAEAABcAMAIAABgAIAsMAADrAwAgDwAA6gMAII4CAADoAwAwjwIAABoAEJACAADoAwAwkQIBAMEDACGuAkAAsAMAIa8CQACwAwAhvAIBAMEDACG9AgIA6QMAIdICAQDBAwAhAgwAAMQGACAPAADDBgAgDAwAAOsDACAPAADqAwAgjgIAAOgDADCPAgAAGgAQkAIAAOgDADCRAgEAAAABrgJAALADACGvAkAAsAMAIbwCAQDBAwAhvQICAOkDACHSAgEAwQMAIecCAADnAwAgAwAAABoAIAEAABsAMAIAABwAIAMAAAAaACABAAAbADACAAAcACABAAAAGgAgAwAAAAcAIAEAAAgAMAIAAAkAIAEAAAAQACABAAAAFgAgAQAAABoAIAEAAAAHACAUAwAAsQMAIBIAALIDACCOAgAArAMAMI8CAAAlABCQAgAArAMAMJECAQDBAwAhogIBAMEDACGjAgEArQMAIaQCAQCtAwAhpQIBAK0DACGmAgAArgMAIKcCAACuAwAgqAIAAK4DACCpAgAArgMAIKoCAACuAwAgqwIgAK8DACGsAiAArwMAIa0CAQCtAwAhrgJAALADACGvAkAAsAMAIQEAAAAlACAKCAAA5gMAII4CAADlAwAwjwIAACcAEJACAADlAwAwkQIBAMEDACGSAgEAwQMAIZMCAQDBAwAhlAIBAMEDACGVAgEAwQMAIZYCQACwAwAhAQgAAL0GACAKCAAA5gMAII4CAADlAwAwjwIAACcAEJACAADlAwAwkQIBAAAAAZICAQDBAwAhkwIBAMEDACGUAgEAwQMAIZUCAQDBAwAhlgJAALADACEDAAAAJwAgAQAAKAAwAgAAKQAgAQAAACcAIAwDAACxAwAgjgIAAOQDADCPAgAALAAQkAIAAOQDADCRAgEAwQMAIaICAQDBAwAhrgJAALADACGvAkAAsAMAIdUCQACwAwAh3wIBAMEDACHgAgEArQMAIeECAQCtAwAhAwMAAJMEACDgAgAA_QMAIOECAAD9AwAgDAMAALEDACCOAgAA5AMAMI8CAAAsABCQAgAA5AMAMJECAQAAAAGiAgEAwQMAIa4CQACwAwAhrwJAALADACHVAkAAsAMAId8CAQAAAAHgAgEArQMAIeECAQCtAwAhAwAAACwAIAEAAC0AMAIAAC4AIBEDAACxAwAgjgIAAOIDADCPAgAAMAAQkAIAAOIDADCRAgEAwQMAIaICAQDBAwAhrgJAALADACGvAkAAsAMAIdYCAQDBAwAh1wIBAMEDACHYAgEArQMAIdkCAQCtAwAh2gIBAK0DACHbAkAA4wMAIdwCQADjAwAh3QIBAK0DACHeAgEArQMAIQgDAACTBAAg2AIAAP0DACDZAgAA_QMAINoCAAD9AwAg2wIAAP0DACDcAgAA_QMAIN0CAAD9AwAg3gIAAP0DACARAwAAsQMAII4CAADiAwAwjwIAADAAEJACAADiAwAwkQIBAAAAAaICAQDBAwAhrgJAALADACGvAkAAsAMAIdYCAQDBAwAh1wIBAMEDACHYAgEArQMAIdkCAQCtAwAh2gIBAK0DACHbAkAA4wMAIdwCQADjAwAh3QIBAK0DACHeAgEArQMAIQMAAAAwACABAAAxADACAAAyACADAAAACwAgAQAADAAwAgAADQAgDQkAALEDACAKAADcAwAgjgIAAN8DADCPAgAANQAQkAIAAN8DADCRAgEAwQMAIZUCAADhA8ICIq4CQACwAwAhrwJAALADACG7AgEAwQMAIcACCADgAwAhwgIBAMEDACHDAgEAwQMAIQIJAACTBAAgCgAAwQYAIA0JAACxAwAgCgAA3AMAII4CAADfAwAwjwIAADUAEJACAADfAwAwkQIBAAAAAZUCAADhA8ICIq4CQACwAwAhrwJAALADACG7AgEAwQMAIcACCADgAwAhwgIBAMEDACHDAgEAwQMAIQMAAAA1ACABAAA2ADACAAA3ACADAAAAEAAgAQAAEQAwAgAAEgAgAwAAABYAIAEAABcAMAIAABgAIAkDAACxAwAgDgAAyAMAII4CAADHAwAwjwIAADsAEJACAADHAwAwkQIBAMEDACGiAgEAwQMAIa4CQACwAwAhrwJAALADACEBAAAAOwAgAQAAAAMAIAEAAAAHACABAAAALAAgAQAAADAAIAEAAAALACABAAAANQAgAQAAABAAIAEAAAAWACABAAAAAQAgGQQAANYDACAFAADCAwAgCAAA2AMAIAoAANwDACANAADdAwAgDwAA3gMAIBEAANcDACATAADZAwAgFAAA2gMAIBUAANsDACCOAgAA1AMAMI8CAABGABCQAgAA1AMAMJECAQDBAwAhqgIAAK4DACCrAiAA1QMAIa4CQACwAwAhrwJAALADACHDAgEArQMAIcQCAQDBAwAh4gIBAMEDACHjAiAArwMAIeQCAQCtAwAh5QIBAK0DACHmAgEArQMAIRAEAAC7BgAgBQAAlAUAIAgAAL0GACAKAADBBgAgDQAAwgYAIA8AAMMGACARAAC8BgAgEwAAvgYAIBQAAL8GACAVAADABgAgqgIAAP0DACCrAgAA_QMAIMMCAAD9AwAg5AIAAP0DACDlAgAA_QMAIOYCAAD9AwAgAwAAAEYAIAEAAEcAMAIAAAEAIAMAAABGACABAABHADACAAABACADAAAARgAgAQAARwAwAgAAAQAgFgQAALEGACAFAAC2BgAgCAAAswYAIAoAALgGACANAAC5BgAgDwAAugYAIBEAALIGACATAAC0BgAgFAAAtQYAIBUAALcGACCRAgEAAAABqgKAAAAAAasCIAAAAAGuAkAAAAABrwJAAAAAAcMCAQAAAAHEAgEAAAAB4gIBAAAAAeMCIAAAAAHkAgEAAAAB5QIBAAAAAeYCAQAAAAEBGwAASwAgDJECAQAAAAGqAoAAAAABqwIgAAAAAa4CQAAAAAGvAkAAAAABwwIBAAAAAcQCAQAAAAHiAgEAAAAB4wIgAAAAAeQCAQAAAAHlAgEAAAAB5gIBAAAAAQEbAABNADABGwAATQAwFgQAAMkFACAFAADOBQAgCAAAywUAIAoAANAFACANAADRBQAgDwAA0gUAIBEAAMoFACATAADMBQAgFAAAzQUAIBUAAM8FACCRAgEA-QMAIaoCgAAAAAGrAiAAyAUAIa4CQAD6AwAhrwJAAPoDACHDAgEAgQQAIcQCAQD5AwAh4gIBAPkDACHjAiAAggQAIeQCAQCBBAAh5QIBAIEEACHmAgEAgQQAIQIAAAABACAbAABQACAMkQIBAPkDACGqAoAAAAABqwIgAMgFACGuAkAA-gMAIa8CQAD6AwAhwwIBAIEEACHEAgEA-QMAIeICAQD5AwAh4wIgAIIEACHkAgEAgQQAIeUCAQCBBAAh5gIBAIEEACECAAAARgAgGwAAUgAgAgAAAEYAIBsAAFIAIAMAAAABACAiAABLACAjAABQACABAAAAAQAgAQAAAEYAIAkGAADFBQAgKAAAxwUAICkAAMYFACCqAgAA_QMAIKsCAAD9AwAgwwIAAP0DACDkAgAA_QMAIOUCAAD9AwAg5gIAAP0DACAPjgIAANADADCPAgAAWQAQkAIAANADADCRAgEAmwMAIaoCAACkAwAgqwIgANEDACGuAkAAnAMAIa8CQACcAwAhwwIBAKMDACHEAgEAmwMAIeICAQCbAwAh4wIgAKUDACHkAgEAowMAIeUCAQCjAwAh5gIBAKMDACEDAAAARgAgAQAAWAAwJwAAWQAgAwAAAEYAIAEAAEcAMAIAAAEAIAEAAAAuACABAAAALgAgAwAAACwAIAEAAC0AMAIAAC4AIAMAAAAsACABAAAtADACAAAuACADAAAALAAgAQAALQAwAgAALgAgCQMAAMQFACCRAgEAAAABogIBAAAAAa4CQAAAAAGvAkAAAAAB1QJAAAAAAd8CAQAAAAHgAgEAAAAB4QIBAAAAAQEbAABhACAIkQIBAAAAAaICAQAAAAGuAkAAAAABrwJAAAAAAdUCQAAAAAHfAgEAAAAB4AIBAAAAAeECAQAAAAEBGwAAYwAwARsAAGMAMAkDAADDBQAgkQIBAPkDACGiAgEA-QMAIa4CQAD6AwAhrwJAAPoDACHVAkAA-gMAId8CAQD5AwAh4AIBAIEEACHhAgEAgQQAIQIAAAAuACAbAABmACAIkQIBAPkDACGiAgEA-QMAIa4CQAD6AwAhrwJAAPoDACHVAkAA-gMAId8CAQD5AwAh4AIBAIEEACHhAgEAgQQAIQIAAAAsACAbAABoACACAAAALAAgGwAAaAAgAwAAAC4AICIAAGEAICMAAGYAIAEAAAAuACABAAAALAAgBQYAAMAFACAoAADCBQAgKQAAwQUAIOACAAD9AwAg4QIAAP0DACALjgIAAM8DADCPAgAAbwAQkAIAAM8DADCRAgEAmwMAIaICAQCbAwAhrgJAAJwDACGvAkAAnAMAIdUCQACcAwAh3wIBAJsDACHgAgEAowMAIeECAQCjAwAhAwAAACwAIAEAAG4AMCcAAG8AIAMAAAAsACABAAAtADACAAAuACABAAAAMgAgAQAAADIAIAMAAAAwACABAAAxADACAAAyACADAAAAMAAgAQAAMQAwAgAAMgAgAwAAADAAIAEAADEAMAIAADIAIA4DAAC_BQAgkQIBAAAAAaICAQAAAAGuAkAAAAABrwJAAAAAAdYCAQAAAAHXAgEAAAAB2AIBAAAAAdkCAQAAAAHaAgEAAAAB2wJAAAAAAdwCQAAAAAHdAgEAAAAB3gIBAAAAAQEbAAB3ACANkQIBAAAAAaICAQAAAAGuAkAAAAABrwJAAAAAAdYCAQAAAAHXAgEAAAAB2AIBAAAAAdkCAQAAAAHaAgEAAAAB2wJAAAAAAdwCQAAAAAHdAgEAAAAB3gIBAAAAAQEbAAB5ADABGwAAeQAwDgMAAL4FACCRAgEA-QMAIaICAQD5AwAhrgJAAPoDACGvAkAA-gMAIdYCAQD5AwAh1wIBAPkDACHYAgEAgQQAIdkCAQCBBAAh2gIBAIEEACHbAkAAvQUAIdwCQAC9BQAh3QIBAIEEACHeAgEAgQQAIQIAAAAyACAbAAB8ACANkQIBAPkDACGiAgEA-QMAIa4CQAD6AwAhrwJAAPoDACHWAgEA-QMAIdcCAQD5AwAh2AIBAIEEACHZAgEAgQQAIdoCAQCBBAAh2wJAAL0FACHcAkAAvQUAId0CAQCBBAAh3gIBAIEEACECAAAAMAAgGwAAfgAgAgAAADAAIBsAAH4AIAMAAAAyACAiAAB3ACAjAAB8ACABAAAAMgAgAQAAADAAIAoGAAC6BQAgKAAAvAUAICkAALsFACDYAgAA_QMAINkCAAD9AwAg2gIAAP0DACDbAgAA_QMAINwCAAD9AwAg3QIAAP0DACDeAgAA_QMAIBCOAgAAywMAMI8CAACFAQAQkAIAAMsDADCRAgEAmwMAIaICAQCbAwAhrgJAAJwDACGvAkAAnAMAIdYCAQCbAwAh1wIBAJsDACHYAgEAowMAIdkCAQCjAwAh2gIBAKMDACHbAkAAzAMAIdwCQADMAwAh3QIBAKMDACHeAgEAowMAIQMAAAAwACABAACEAQAwJwAAhQEAIAMAAAAwACABAAAxADACAAAyACAJjgIAAMoDADCPAgAAiwEAEJACAADKAwAwkQIBAAAAAa4CQACwAwAhrwJAALADACHTAgEAwQMAIdQCAQDBAwAh1QJAALADACEBAAAAiAEAIAEAAACIAQAgCY4CAADKAwAwjwIAAIsBABCQAgAAygMAMJECAQDBAwAhrgJAALADACGvAkAAsAMAIdMCAQDBAwAh1AIBAMEDACHVAkAAsAMAIQADAAAAiwEAIAEAAIwBADACAACIAQAgAwAAAIsBACABAACMAQAwAgAAiAEAIAMAAACLAQAgAQAAjAEAMAIAAIgBACAGkQIBAAAAAa4CQAAAAAGvAkAAAAAB0wIBAAAAAdQCAQAAAAHVAkAAAAABARsAAJABACAGkQIBAAAAAa4CQAAAAAGvAkAAAAAB0wIBAAAAAdQCAQAAAAHVAkAAAAABARsAAJIBADABGwAAkgEAMAaRAgEA-QMAIa4CQAD6AwAhrwJAAPoDACHTAgEA-QMAIdQCAQD5AwAh1QJAAPoDACECAAAAiAEAIBsAAJUBACAGkQIBAPkDACGuAkAA-gMAIa8CQAD6AwAh0wIBAPkDACHUAgEA-QMAIdUCQAD6AwAhAgAAAIsBACAbAACXAQAgAgAAAIsBACAbAACXAQAgAwAAAIgBACAiAACQAQAgIwAAlQEAIAEAAACIAQAgAQAAAIsBACADBgAAtwUAICgAALkFACApAAC4BQAgCY4CAADJAwAwjwIAAJ4BABCQAgAAyQMAMJECAQCbAwAhrgJAAJwDACGvAkAAnAMAIdMCAQCbAwAh1AIBAJsDACHVAkAAnAMAIQMAAACLAQAgAQAAnQEAMCcAAJ4BACADAAAAiwEAIAEAAIwBADACAACIAQAgCQMAALEDACAOAADIAwAgjgIAAMcDADCPAgAAOwAQkAIAAMcDADCRAgEAAAABogIBAAAAAa4CQACwAwAhrwJAALADACEBAAAAoQEAIAEAAAChAQAgAgMAAJMEACAOAAC2BQAgAwAAADsAIAEAAKQBADACAAChAQAgAwAAADsAIAEAAKQBADACAAChAQAgAwAAADsAIAEAAKQBADACAAChAQAgBgMAALQFACAOAAC1BQAgkQIBAAAAAaICAQAAAAGuAkAAAAABrwJAAAAAAQEbAACoAQAgBJECAQAAAAGiAgEAAAABrgJAAAAAAa8CQAAAAAEBGwAAqgEAMAEbAACqAQAwBgMAAKkFACAOAACqBQAgkQIBAPkDACGiAgEA-QMAIa4CQAD6AwAhrwJAAPoDACECAAAAoQEAIBsAAK0BACAEkQIBAPkDACGiAgEA-QMAIa4CQAD6AwAhrwJAAPoDACECAAAAOwAgGwAArwEAIAIAAAA7ACAbAACvAQAgAwAAAKEBACAiAACoAQAgIwAArQEAIAEAAAChAQAgAQAAADsAIAMGAACmBQAgKAAAqAUAICkAAKcFACAHjgIAAMYDADCPAgAAtgEAEJACAADGAwAwkQIBAJsDACGiAgEAmwMAIa4CQACcAwAhrwJAAJwDACEDAAAAOwAgAQAAtQEAMCcAALYBACADAAAAOwAgAQAApAEAMAIAAKEBACABAAAAHAAgAQAAABwAIAMAAAAaACABAAAbADACAAAcACADAAAAGgAgAQAAGwAwAgAAHAAgAwAAABoAIAEAABsAMAIAABwAIAgMAAClBQAgDwAA5wQAIJECAQAAAAGuAkAAAAABrwJAAAAAAbwCAQAAAAG9AgIAAAAB0gIBAAAAAQEbAAC-AQAgBpECAQAAAAGuAkAAAAABrwJAAAAAAbwCAQAAAAG9AgIAAAAB0gIBAAAAAQEbAADAAQAwARsAAMABADAIDAAApAUAIA8AAOUEACCRAgEA-QMAIa4CQAD6AwAhrwJAAPoDACG8AgEA-QMAIb0CAgCaBAAh0gIBAPkDACECAAAAHAAgGwAAwwEAIAaRAgEA-QMAIa4CQAD6AwAhrwJAAPoDACG8AgEA-QMAIb0CAgCaBAAh0gIBAPkDACECAAAAGgAgGwAAxQEAIAIAAAAaACAbAADFAQAgAwAAABwAICIAAL4BACAjAADDAQAgAQAAABwAIAEAAAAaACAFBgAAnwUAICgAAKIFACApAAChBQAgegAAoAUAIHsAAKMFACAJjgIAAMUDADCPAgAAzAEAEJACAADFAwAwkQIBAJsDACGuAkAAnAMAIa8CQACcAwAhvAIBAJsDACG9AgIAtAMAIdICAQCbAwAhAwAAABoAIAEAAMsBADAnAADMAQAgAwAAABoAIAEAABsAMAIAABwAIAEAAAAFACABAAAABQAgAwAAAAMAIAEAAAQAMAIAAAUAIAMAAAADACABAAAEADACAAAFACADAAAAAwAgAQAABAAwAgAABQAgDQMAAJ4FACCRAgEAAAABogIBAAAAAa4CQAAAAAGvAkAAAAABwwIBAAAAAcsCAQAAAAHMAgEAAAABzQIBAAAAAc4CAQAAAAHPAgEAAAAB0AIBAAAAAdECIAAAAAEBGwAA1AEAIAyRAgEAAAABogIBAAAAAa4CQAAAAAGvAkAAAAABwwIBAAAAAcsCAQAAAAHMAgEAAAABzQIBAAAAAc4CAQAAAAHPAgEAAAAB0AIBAAAAAdECIAAAAAEBGwAA1gEAMAEbAADWAQAwDQMAAJ0FACCRAgEA-QMAIaICAQD5AwAhrgJAAPoDACGvAkAA-gMAIcMCAQCBBAAhywIBAPkDACHMAgEA-QMAIc0CAQD5AwAhzgIBAIEEACHPAgEA-QMAIdACAQD5AwAh0QIgAIIEACECAAAABQAgGwAA2QEAIAyRAgEA-QMAIaICAQD5AwAhrgJAAPoDACGvAkAA-gMAIcMCAQCBBAAhywIBAPkDACHMAgEA-QMAIc0CAQD5AwAhzgIBAIEEACHPAgEA-QMAIdACAQD5AwAh0QIgAIIEACECAAAAAwAgGwAA2wEAIAIAAAADACAbAADbAQAgAwAAAAUAICIAANQBACAjAADZAQAgAQAAAAUAIAEAAAADACAFBgAAmgUAICgAAJwFACApAACbBQAgwwIAAP0DACDOAgAA_QMAIA-OAgAAxAMAMI8CAADiAQAQkAIAAMQDADCRAgEAmwMAIaICAQCbAwAhrgJAAJwDACGvAkAAnAMAIcMCAQCjAwAhywIBAJsDACHMAgEAmwMAIc0CAQCbAwAhzgIBAKMDACHPAgEAmwMAIdACAQCbAwAh0QIgAKUDACEDAAAAAwAgAQAA4QEAMCcAAOIBACADAAAAAwAgAQAABAAwAgAABQAgAQAAAAkAIAEAAAAJACADAAAABwAgAQAACAAwAgAACQAgAwAAAAcAIAEAAAgAMAIAAAkAIAMAAAAHACABAAAIADACAAAJACAGAwAA2QQAIAwAAJkFACCRAgEAAAABogIBAAAAAa4CQAAAAAG8AgEAAAABARsAAOoBACAEkQIBAAAAAaICAQAAAAGuAkAAAAABvAIBAAAAAQEbAADsAQAwARsAAOwBADAGAwAA1wQAIAwAAJgFACCRAgEA-QMAIaICAQD5AwAhrgJAAPoDACG8AgEA-QMAIQIAAAAJACAbAADvAQAgBJECAQD5AwAhogIBAPkDACGuAkAA-gMAIbwCAQD5AwAhAgAAAAcAIBsAAPEBACACAAAABwAgGwAA8QEAIAMAAAAJACAiAADqAQAgIwAA7wEAIAEAAAAJACABAAAABwAgAwYAAJUFACAoAACXBQAgKQAAlgUAIAeOAgAAwwMAMI8CAAD4AQAQkAIAAMMDADCRAgEAmwMAIaICAQCbAwAhrgJAAJwDACG8AgEAmwMAIQMAAAAHACABAAD3AQAwJwAA-AEAIAMAAAAHACABAAAIADACAAAJACAJBQAAwgMAII4CAADAAwAwjwIAAP4BABCQAgAAwAMAMJECAQAAAAGuAkAAsAMAIa8CQACwAwAhxAIBAAAAAcUCAQCtAwAhAQAAAPsBACABAAAA-wEAIAkFAADCAwAgjgIAAMADADCPAgAA_gEAEJACAADAAwAwkQIBAMEDACGuAkAAsAMAIa8CQACwAwAhxAIBAMEDACHFAgEArQMAIQIFAACUBQAgxQIAAP0DACADAAAA_gEAIAEAAP8BADACAAD7AQAgAwAAAP4BACABAAD_AQAwAgAA-wEAIAMAAAD-AQAgAQAA_wEAMAIAAPsBACAGBQAAkwUAIJECAQAAAAGuAkAAAAABrwJAAAAAAcQCAQAAAAHFAgEAAAABARsAAIMCACAFkQIBAAAAAa4CQAAAAAGvAkAAAAABxAIBAAAAAcUCAQAAAAEBGwAAhQIAMAEbAACFAgAwBgUAAIYFACCRAgEA-QMAIa4CQAD6AwAhrwJAAPoDACHEAgEA-QMAIcUCAQCBBAAhAgAAAPsBACAbAACIAgAgBZECAQD5AwAhrgJAAPoDACGvAkAA-gMAIcQCAQD5AwAhxQIBAIEEACECAAAA_gEAIBsAAIoCACACAAAA_gEAIBsAAIoCACADAAAA-wEAICIAAIMCACAjAACIAgAgAQAAAPsBACABAAAA_gEAIAQGAACDBQAgKAAAhQUAICkAAIQFACDFAgAA_QMAIAiOAgAAvwMAMI8CAACRAgAQkAIAAL8DADCRAgEAmwMAIa4CQACcAwAhrwJAAJwDACHEAgEAmwMAIcUCAQCjAwAhAwAAAP4BACABAACQAgAwJwAAkQIAIAMAAAD-AQAgAQAA_wEAMAIAAPsBACABAAAADQAgAQAAAA0AIAMAAAALACABAAAMADACAAANACADAAAACwAgAQAADAAwAgAADQAgAwAAAAsAIAEAAAwAMAIAAA0AIBIHAAD9BAAgCAAA_gQAIAoAAP8EACANAACABQAgEAAAgQUAIBEAAIIFACCRAgEAAAABkgIBAAAAAa4CQAAAAAGvAkAAAAABvgIIAAAAAcQCAQAAAAHFAgEAAAABxgICAAAAAccCAQAAAAHIAgEAAAAByQIgAAAAAcoCAQAAAAEBGwAAmQIAIAyRAgEAAAABkgIBAAAAAa4CQAAAAAGvAkAAAAABvgIIAAAAAcQCAQAAAAHFAgEAAAABxgICAAAAAccCAQAAAAHIAgEAAAAByQIgAAAAAcoCAQAAAAEBGwAAmwIAMAEbAACbAgAwEgcAAMYEACAIAADHBAAgCgAAyAQAIA0AAMkEACAQAADKBAAgEQAAywQAIJECAQD5AwAhkgIBAPkDACGuAkAA-gMAIa8CQAD6AwAhvgIIAKQEACHEAgEA-QMAIcUCAQD5AwAhxgICAJoEACHHAgEA-QMAIcgCAQCBBAAhyQIgAIIEACHKAgEA-QMAIQIAAAANACAbAACeAgAgDJECAQD5AwAhkgIBAPkDACGuAkAA-gMAIa8CQAD6AwAhvgIIAKQEACHEAgEA-QMAIcUCAQD5AwAhxgICAJoEACHHAgEA-QMAIcgCAQCBBAAhyQIgAIIEACHKAgEA-QMAIQIAAAALACAbAACgAgAgAgAAAAsAIBsAAKACACADAAAADQAgIgAAmQIAICMAAJ4CACABAAAADQAgAQAAAAsAIAYGAADBBAAgKAAAxAQAICkAAMMEACB6AADCBAAgewAAxQQAIMgCAAD9AwAgD44CAAC-AwAwjwIAAKcCABCQAgAAvgMAMJECAQCbAwAhkgIBAJsDACGuAkAAnAMAIa8CQACcAwAhvgIIALgDACHEAgEAmwMAIcUCAQCbAwAhxgICALQDACHHAgEAmwMAIcgCAQCjAwAhyQIgAKUDACHKAgEAmwMAIQMAAAALACABAACmAgAwJwAApwIAIAMAAAALACABAAAMADACAAANACABAAAANwAgAQAAADcAIAMAAAA1ACABAAA2ADACAAA3ACADAAAANQAgAQAANgAwAgAANwAgAwAAADUAIAEAADYAMAIAADcAIAoJAAC_BAAgCgAAwAQAIJECAQAAAAGVAgAAAMICAq4CQAAAAAGvAkAAAAABuwIBAAAAAcACCAAAAAHCAgEAAAABwwIBAAAAAQEbAACvAgAgCJECAQAAAAGVAgAAAMICAq4CQAAAAAGvAkAAAAABuwIBAAAAAcACCAAAAAHCAgEAAAABwwIBAAAAAQEbAACxAgAwARsAALECADAKCQAAsQQAIAoAALIEACCRAgEA-QMAIZUCAACwBMICIq4CQAD6AwAhrwJAAPoDACG7AgEA-QMAIcACCACkBAAhwgIBAPkDACHDAgEA-QMAIQIAAAA3ACAbAAC0AgAgCJECAQD5AwAhlQIAALAEwgIirgJAAPoDACGvAkAA-gMAIbsCAQD5AwAhwAIIAKQEACHCAgEA-QMAIcMCAQD5AwAhAgAAADUAIBsAALYCACACAAAANQAgGwAAtgIAIAMAAAA3ACAiAACvAgAgIwAAtAIAIAEAAAA3ACABAAAANQAgBQYAAKsEACAoAACuBAAgKQAArQQAIHoAAKwEACB7AACvBAAgC44CAAC6AwAwjwIAAL0CABCQAgAAugMAMJECAQCbAwAhlQIAALsDwgIirgJAAJwDACGvAkAAnAMAIbsCAQCbAwAhwAIIALgDACHCAgEAmwMAIcMCAQCbAwAhAwAAADUAIAEAALwCADAnAAC9AgAgAwAAADUAIAEAADYAMAIAADcAIAEAAAASACABAAAAEgAgAwAAABAAIAEAABEAMAIAABIAIAMAAAAQACABAAARADACAAASACADAAAAEAAgAQAAEQAwAgAAEgAgCggAAKoEACALAACoBAAgDAAAqQQAIJECAQAAAAGSAgEAAAABrgJAAAAAAbwCAQAAAAG9AgIAAAABvgIIAAAAAb8CAQAAAAEBGwAAxQIAIAeRAgEAAAABkgIBAAAAAa4CQAAAAAG8AgEAAAABvQICAAAAAb4CCAAAAAG_AgEAAAABARsAAMcCADABGwAAxwIAMAoIAACnBAAgCwAApQQAIAwAAKYEACCRAgEA-QMAIZICAQD5AwAhrgJAAPoDACG8AgEA-QMAIb0CAgCaBAAhvgIIAKQEACG_AgEA-QMAIQIAAAASACAbAADKAgAgB5ECAQD5AwAhkgIBAPkDACGuAkAA-gMAIbwCAQD5AwAhvQICAJoEACG-AggApAQAIb8CAQD5AwAhAgAAABAAIBsAAMwCACACAAAAEAAgGwAAzAIAIAMAAAASACAiAADFAgAgIwAAygIAIAEAAAASACABAAAAEAAgBQYAAJ8EACAoAACiBAAgKQAAoQQAIHoAAKAEACB7AACjBAAgCo4CAAC3AwAwjwIAANMCABCQAgAAtwMAMJECAQCbAwAhkgIBAJsDACGuAkAAnAMAIbwCAQCbAwAhvQICALQDACG-AggAuAMAIb8CAQCbAwAhAwAAABAAIAEAANICADAnAADTAgAgAwAAABAAIAEAABEAMAIAABIAIAEAAAAYACABAAAAGAAgAwAAABYAIAEAABcAMAIAABgAIAMAAAAWACABAAAXADACAAAYACADAAAAFgAgAQAAFwAwAgAAGAAgCQkAAJ0EACAMAACeBAAgkQIBAAAAAa4CQAAAAAGvAkAAAAABuQICAAAAAboCAQAAAAG7AgEAAAABvAIBAAAAAQEbAADbAgAgB5ECAQAAAAGuAkAAAAABrwJAAAAAAbkCAgAAAAG6AgEAAAABuwIBAAAAAbwCAQAAAAEBGwAA3QIAMAEbAADdAgAwCQkAAJsEACAMAACcBAAgkQIBAPkDACGuAkAA-gMAIa8CQAD6AwAhuQICAJoEACG6AgEAgQQAIbsCAQD5AwAhvAIBAPkDACECAAAAGAAgGwAA4AIAIAeRAgEA-QMAIa4CQAD6AwAhrwJAAPoDACG5AgIAmgQAIboCAQCBBAAhuwIBAPkDACG8AgEA-QMAIQIAAAAWACAbAADiAgAgAgAAABYAIBsAAOICACADAAAAGAAgIgAA2wIAICMAAOACACABAAAAGAAgAQAAABYAIAYGAACVBAAgKAAAmAQAICkAAJcEACB6AACWBAAgewAAmQQAILoCAAD9AwAgCo4CAACzAwAwjwIAAOkCABCQAgAAswMAMJECAQCbAwAhrgJAAJwDACGvAkAAnAMAIbkCAgC0AwAhugIBAKMDACG7AgEAmwMAIbwCAQCbAwAhAwAAABYAIAEAAOgCADAnAADpAgAgAwAAABYAIAEAABcAMAIAABgAIBQDAACxAwAgEgAAsgMAII4CAACsAwAwjwIAACUAEJACAACsAwAwkQIBAAAAAaICAQAAAAGjAgEArQMAIaQCAQCtAwAhpQIBAK0DACGmAgAArgMAIKcCAACuAwAgqAIAAK4DACCpAgAArgMAIKoCAACuAwAgqwIgAK8DACGsAiAArwMAIa0CAQCtAwAhrgJAALADACGvAkAAsAMAIQEAAADsAgAgAQAAAOwCACALAwAAkwQAIBIAAJQEACCjAgAA_QMAIKQCAAD9AwAgpQIAAP0DACCmAgAA_QMAIKcCAAD9AwAgqAIAAP0DACCpAgAA_QMAIKoCAAD9AwAgrQIAAP0DACADAAAAJQAgAQAA7wIAMAIAAOwCACADAAAAJQAgAQAA7wIAMAIAAOwCACADAAAAJQAgAQAA7wIAMAIAAOwCACARAwAAkQQAIBIAAJIEACCRAgEAAAABogIBAAAAAaMCAQAAAAGkAgEAAAABpQIBAAAAAaYCgAAAAAGnAoAAAAABqAKAAAAAAakCgAAAAAGqAoAAAAABqwIgAAAAAawCIAAAAAGtAgEAAAABrgJAAAAAAa8CQAAAAAEBGwAA8wIAIA-RAgEAAAABogIBAAAAAaMCAQAAAAGkAgEAAAABpQIBAAAAAaYCgAAAAAGnAoAAAAABqAKAAAAAAakCgAAAAAGqAoAAAAABqwIgAAAAAawCIAAAAAGtAgEAAAABrgJAAAAAAa8CQAAAAAEBGwAA9QIAMAEbAAD1AgAwEQMAAIMEACASAACEBAAgkQIBAPkDACGiAgEA-QMAIaMCAQCBBAAhpAIBAIEEACGlAgEAgQQAIaYCgAAAAAGnAoAAAAABqAKAAAAAAakCgAAAAAGqAoAAAAABqwIgAIIEACGsAiAAggQAIa0CAQCBBAAhrgJAAPoDACGvAkAA-gMAIQIAAADsAgAgGwAA-AIAIA-RAgEA-QMAIaICAQD5AwAhowIBAIEEACGkAgEAgQQAIaUCAQCBBAAhpgKAAAAAAacCgAAAAAGoAoAAAAABqQKAAAAAAaoCgAAAAAGrAiAAggQAIawCIACCBAAhrQIBAIEEACGuAkAA-gMAIa8CQAD6AwAhAgAAACUAIBsAAPoCACACAAAAJQAgGwAA-gIAIAMAAADsAgAgIgAA8wIAICMAAPgCACABAAAA7AIAIAEAAAAlACAMBgAA_gMAICgAAIAEACApAAD_AwAgowIAAP0DACCkAgAA_QMAIKUCAAD9AwAgpgIAAP0DACCnAgAA_QMAIKgCAAD9AwAgqQIAAP0DACCqAgAA_QMAIK0CAAD9AwAgEo4CAACiAwAwjwIAAIEDABCQAgAAogMAMJECAQCbAwAhogIBAJsDACGjAgEAowMAIaQCAQCjAwAhpQIBAKMDACGmAgAApAMAIKcCAACkAwAgqAIAAKQDACCpAgAApAMAIKoCAACkAwAgqwIgAKUDACGsAiAApQMAIa0CAQCjAwAhrgJAAJwDACGvAkAAnAMAIQMAAAAlACABAACAAwAwJwAAgQMAIAMAAAAlACABAADvAgAwAgAA7AIAIAEAAAApACABAAAAKQAgAwAAACcAIAEAACgAMAIAACkAIAMAAAAnACABAAAoADACAAApACADAAAAJwAgAQAAKAAwAgAAKQAgBwgAAPwDACCRAgEAAAABkgIBAAAAAZMCAQAAAAGUAgEAAAABlQIBAAAAAZYCQAAAAAEBGwAAiQMAIAaRAgEAAAABkgIBAAAAAZMCAQAAAAGUAgEAAAABlQIBAAAAAZYCQAAAAAEBGwAAiwMAMAEbAACLAwAwBwgAAPsDACCRAgEA-QMAIZICAQD5AwAhkwIBAPkDACGUAgEA-QMAIZUCAQD5AwAhlgJAAPoDACECAAAAKQAgGwAAjgMAIAaRAgEA-QMAIZICAQD5AwAhkwIBAPkDACGUAgEA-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_AgEAmwMAIQ0GAACeAwAgKAAAtgMAICkAALYDACB6AAC2AwAgewAAtgMAIJcCCAAAAAGYAggAAAAEmQIIAAAABJoCCAAAAAGbAggAAAABnAIIAAAAAZ0CCAAAAAGeAggAuQMAIQ0GAACeAwAgKAAAtgMAICkAALYDACB6AAC2AwAgewAAtgMAIJcCCAAAAAGYAggAAAAEmQIIAAAABJoCCAAAAAGbAggAAAABnAIIAAAAAZ0CCAAAAAGeAggAuQMAIQuOAgAAugMAMI8CAAC9AgAQkAIAALoDADCRAgEAmwMAIZUCAAC7A8ICIq4CQACcAwAhrwJAAJwDACG7AgEAmwMAIcACCAC4AwAhwgIBAJsDACHDAgEAmwMAIQcGAACeAwAgKAAAvQMAICkAAL0DACCXAgAAAMICApgCAAAAwgIImQIAAADCAgieAgAAvAPCAiIHBgAAngMAICgAAL0DACApAAC9AwAglwIAAADCAgKYAgAAAMICCJkCAAAAwgIIngIAALwDwgIiBJcCAAAAwgICmAIAAADCAgiZAgAAAMICCJ4CAAC9A8ICIg-OAgAAvgMAMI8CAACnAgAQkAIAAL4DADCRAgEAmwMAIZICAQCbAwAhrgJAAJwDACGvAkAAnAMAIb4CCAC4AwAhxAIBAJsDACHFAgEAmwMAIcYCAgC0AwAhxwIBAJsDACHIAgEAowMAIckCIAClAwAhygIBAJsDACEIjgIAAL8DADCPAgAAkQIAEJACAAC_AwAwkQIBAJsDACGuAkAAnAMAIa8CQACcAwAhxAIBAJsDACHFAgEAowMAIQkFAADCAwAgjgIAAMADADCPAgAA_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AIBcHAADyAwAgCAAAsQMAIAoAANwDACANAADdAwAgEAAAyAMAIBEAANcDACCOAgAA8QMAMI8CAAALABCQAgAA8QMAMJECAQDBAwAhkgIBAMEDACGuAkAAsAMAIa8CQACwAwAhvgIIAOADACHEAgEAwQMAIcUCAQDBAwAhxgICAOkDACHHAgEAwQMAIcgCAQCtAwAhyQIgAK8DACHKAgEAwQMAIesCAAALACDsAgAACwAgArsCAQAAAAG8AgEAAAABDAkAALEDACAMAADrAwAgjgIAAO0DADCPAgAAFgAQkAIAAO0DADCRAgEAwQMAIa4CQACwAwAhrwJAALADACG5AgIA6QMAIboCAQCtAwAhuwIBAMEDACG8AgEAwQMAIQK8AgEAAAABvwIBAAAAAQ0IAACxAwAgCwAA8AMAIAwAAOsDACCOAgAA7wMAMI8CAAAQABCQAgAA7wMAMJECAQDBAwAhkgIBAMEDACGuAkAAsAMAIbwCAQDBAwAhvQICAOkDACG-AggA4AMAIb8CAQDBAwAhDwkAALEDACAKAADcAwAgjgIAAN8DADCPAgAANQAQkAIAAN8DADCRAgEAwQMAIZUCAADhA8ICIq4CQACwAwAhrwJAALADACG7AgEAwQMAIcACCADgAwAhwgIBAMEDACHDAgEAwQMAIesCAAA1ACDsAgAANQAgFQcAAPIDACAIAACxAwAgCgAA3AMAIA0AAN0DACAQAADIAwAgEQAA1wMAII4CAADxAwAwjwIAAAsAEJACAADxAwAwkQIBAMEDACGSAgEAwQMAIa4CQACwAwAhrwJAALADACG-AggA4AMAIcQCAQDBAwAhxQIBAMEDACHGAgIA6QMAIccCAQDBAwAhyAIBAK0DACHJAiAArwMAIcoCAQDBAwAhCwUAAMIDACCOAgAAwAMAMI8CAAD-AQAQkAIAAMADADCRAgEAwQMAIa4CQACwAwAhrwJAALADACHEAgEAwQMAIcUCAQCtAwAh6wIAAP4BACDsAgAA_gEAIAKiAgEAAAABvAIBAAAAAQkDAACxAwAgDAAA6wMAII4CAAD0AwAwjwIAAAcAEJACAAD0AwAwkQIBAMEDACGiAgEAwQMAIa4CQACwAwAhvAIBAMEDACEQAwAAsQMAII4CAAD1AwAwjwIAAAMAEJACAAD1AwAwkQIBAMEDACGiAgEAwQMAIa4CQACwAwAhrwJAALADACHDAgEArQMAIcsCAQDBAwAhzAIBAMEDACHNAgEAwQMAIc4CAQCtAwAhzwIBAMEDACHQAgEAwQMAIdECIACvAwAhAAAAAfACAQAAAAEB8AJAAAAAAQUiAACsBwAgIwAArwcAIO0CAACtBwAg7gIAAK4HACDzAgAA7AIAIAMiAACsBwAg7QIAAK0HACDzAgAA7AIAIAAAAAAB8AIBAAAAAQHwAiAAAAABBSIAAKYHACAjAACqBwAg7QIAAKcHACDuAgAAqQcAIPMCAAABACALIgAAhQQAMCMAAIoEADDtAgAAhgQAMO4CAACHBAAw7wIAAIgEACDwAgAAiQQAMPECAACJBAAw8gIAAIkEADDzAgAAiQQAMPQCAACLBAAw9QIAAIwEADAFkQIBAAAAAZMCAQAAAAGUAgEAAAABlQIBAAAAAZYCQAAAAAECAAAAKQAgIgAAkAQAIAMAAAApACAiAACQBAAgIwAAjwQAIAEbAACoBwAwCggAAOYDACCOAgAA5QMAMI8CAAAnABCQAgAA5QMAMJECAQAAAAGSAgEAwQMAIZMCAQDBAwAhlAIBAMEDACGVAgEAwQMAIZYCQACwAwAhAgAAACkAIBsAAI8EACACAAAAjQQAIBsAAI4EACAJjgIAAIwEADCPAgAAjQQAEJACAACMBAAwkQIBAMEDACGSAgEAwQMAIZMCAQDBAwAhlAIBAMEDACGVAgEAwQMAIZYCQACwAwAhCY4CAACMBAAwjwIAAI0EABCQAgAAjAQAMJECAQDBAwAhkgIBAMEDACGTAgEAwQMAIZQCAQDBAwAhlQIBAMEDACGWAkAAsAMAIQWRAgEA-QMAIZMCAQD5AwAhlAIBAPkDACGVAgEA-QMAIZYCQAD6AwAhBZECAQD5AwAhkwIBAPkDACGUAgEA-QMAIZUCAQD5AwAhlgJAAPoDACEFkQIBAAAAAZMCAQAAAAGUAgEAAAABlQIBAAAAAZYCQAAAAAEDIgAApgcAIO0CAACnBwAg8wIAAAEAIAQiAACFBAAw7QIAAIYEADDvAgAAiAQAIPMCAACJBAAwEAQAALsGACAFAACUBQAgCAAAvQYAIAoAAMEGACANAADCBgAgDwAAwwYAIBEAALwGACATAAC-BgAgFAAAvwYAIBUAAMAGACCqAgAA_QMAIKsCAAD9AwAgwwIAAP0DACDkAgAA_QMAIOUCAAD9AwAg5gIAAP0DACAAAAAAAAAF8AICAAAAAfYCAgAAAAH3AgIAAAAB-AICAAAAAfkCAgAAAAEFIgAAngcAICMAAKQHACDtAgAAnwcAIO4CAACjBwAg8wIAAAEAIAUiAACcBwAgIwAAoQcAIO0CAACdBwAg7gIAAKAHACDzAgAADQAgAyIAAJ4HACDtAgAAnwcAIPMCAAABACADIgAAnAcAIO0CAACdBwAg8wIAAA0AIAAAAAAABfACCAAAAAH2AggAAAAB9wIIAAAAAfgCCAAAAAH5AggAAAABBSIAAJEHACAjAACaBwAg7QIAAJIHACDuAgAAmQcAIPMCAAA3ACAFIgAAjwcAICMAAJcHACDtAgAAkAcAIO4CAACWBwAg8wIAAA0AIAUiAACNBwAgIwAAlAcAIO0CAACOBwAg7gIAAJMHACDzAgAAAQAgAyIAAJEHACDtAgAAkgcAIPMCAAA3ACADIgAAjwcAIO0CAACQBwAg8wIAAA0AIAMiAACNBwAg7QIAAI4HACDzAgAAAQAgAAAAAAAB8AIAAADCAgIFIgAAhwcAICMAAIsHACDtAgAAiAcAIO4CAACKBwAg8wIAAAEAIAsiAACzBAAwIwAAuAQAMO0CAAC0BAAw7gIAALUEADDvAgAAtgQAIPACAAC3BAAw8QIAALcEADDyAgAAtwQAMPMCAAC3BAAw9AIAALkEADD1AgAAugQAMAgIAACqBAAgDAAAqQQAIJECAQAAAAGSAgEAAAABrgJAAAAAAbwCAQAAAAG9AgIAAAABvgIIAAAAAQIAAAASACAiAAC-BAAgAwAAABIAICIAAL4EACAjAAC9BAAgARsAAIkHADAOCAAAsQMAIAsAAPADACAMAADrAwAgjgIAAO8DADCPAgAAEAAQkAIAAO8DADCRAgEAAAABkgIBAMEDACGuAkAAsAMAIbwCAQDBAwAhvQICAOkDACG-AggA4AMAIb8CAQDBAwAh6QIAAO4DACACAAAAEgAgGwAAvQQAIAIAAAC7BAAgGwAAvAQAIAqOAgAAugQAMI8CAAC7BAAQkAIAALoEADCRAgEAwQMAIZICAQDBAwAhrgJAALADACG8AgEAwQMAIb0CAgDpAwAhvgIIAOADACG_AgEAwQMAIQqOAgAAugQAMI8CAAC7BAAQkAIAALoEADCRAgEAwQMAIZICAQDBAwAhrgJAALADACG8AgEAwQMAIb0CAgDpAwAhvgIIAOADACG_AgEAwQMAIQaRAgEA-QMAIZICAQD5AwAhrgJAAPoDACG8AgEA-QMAIb0CAgCaBAAhvgIIAKQEACEICAAApwQAIAwAAKYEACCRAgEA-QMAIZICAQD5AwAhrgJAAPoDACG8AgEA-QMAIb0CAgCaBAAhvgIIAKQEACEICAAAqgQAIAwAAKkEACCRAgEAAAABkgIBAAAAAa4CQAAAAAG8AgEAAAABvQICAAAAAb4CCAAAAAEDIgAAhwcAIO0CAACIBwAg8wIAAAEAIAQiAACzBAAw7QIAALQEADDvAgAAtgQAIPMCAAC3BAAwAAAAAAAFIgAA8QYAICMAAIUHACDtAgAA8gYAIO4CAACEBwAg8wIAAPsBACAFIgAA7wYAICMAAIIHACDtAgAA8AYAIO4CAACBBwAg8wIAAAEAIAsiAAD0BAAwIwAA-AQAMO0CAAD1BAAw7gIAAPYEADDvAgAA9wQAIPACAAC3BAAw8QIAALcEADDyAgAAtwQAMPMCAAC3BAAw9AIAAPkEADD1AgAAugQAMAsiAADoBAAwIwAA7QQAMO0CAADpBAAw7gIAAOoEADDvAgAA6wQAIPACAADsBAAw8QIAAOwEADDyAgAA7AQAMPMCAADsBAAw9AIAAO4EADD1AgAA7wQAMAsiAADaBAAwIwAA3wQAMO0CAADbBAAw7gIAANwEADDvAgAA3QQAIPACAADeBAAw8QIAAN4EADDyAgAA3gQAMPMCAADeBAAw9AIAAOAEADD1AgAA4QQAMAsiAADMBAAwIwAA0QQAMO0CAADNBAAw7gIAAM4EADDvAgAAzwQAIPACAADQBAAw8QIAANAEADDyAgAA0AQAMPMCAADQBAAw9AIAANIEADD1AgAA0wQAMAQDAADZBAAgkQIBAAAAAaICAQAAAAGuAkAAAAABAgAAAAkAICIAANgEACADAAAACQAgIgAA2AQAICMAANYEACABGwAAgAcAMAoDAACxAwAgDAAA6wMAII4CAAD0AwAwjwIAAAcAEJACAAD0AwAwkQIBAAAAAaICAQDBAwAhrgJAALADACG8AgEAwQMAIeoCAADzAwAgAgAAAAkAIBsAANYEACACAAAA1AQAIBsAANUEACAHjgIAANMEADCPAgAA1AQAEJACAADTBAAwkQIBAMEDACGiAgEAwQMAIa4CQACwAwAhvAIBAMEDACEHjgIAANMEADCPAgAA1AQAEJACAADTBAAwkQIBAMEDACGiAgEAwQMAIa4CQACwAwAhvAIBAMEDACEDkQIBAPkDACGiAgEA-QMAIa4CQAD6AwAhBAMAANcEACCRAgEA-QMAIaICAQD5AwAhrgJAAPoDACEFIgAA-wYAICMAAP4GACDtAgAA_AYAIO4CAAD9BgAg8wIAAAEAIAQDAADZBAAgkQIBAAAAAaICAQAAAAGuAkAAAAABAyIAAPsGACDtAgAA_AYAIPMCAAABACAGDwAA5wQAIJECAQAAAAGuAkAAAAABrwJAAAAAAb0CAgAAAAHSAgEAAAABAgAAABwAICIAAOYEACADAAAAHAAgIgAA5gQAICMAAOQEACABGwAA-gYAMAwMAADrAwAgDwAA6gMAII4CAADoAwAwjwIAABoAEJACAADoAwAwkQIBAAAAAa4CQACwAwAhrwJAALADACG8AgEAwQMAIb0CAgDpAwAh0gIBAMEDACHnAgAA5wMAIAIAAAAcACAbAADkBAAgAgAAAOIEACAbAADjBAAgCY4CAADhBAAwjwIAAOIEABCQAgAA4QQAMJECAQDBAwAhrgJAALADACGvAkAAsAMAIbwCAQDBAwAhvQICAOkDACHSAgEAwQMAIQmOAgAA4QQAMI8CAADiBAAQkAIAAOEEADCRAgEAwQMAIa4CQACwAwAhrwJAALADACG8AgEAwQMAIb0CAgDpAwAh0gIBAMEDACEFkQIBAPkDACGuAkAA-gMAIa8CQAD6AwAhvQICAJoEACHSAgEA-QMAIQYPAADlBAAgkQIBAPkDACGuAkAA-gMAIa8CQAD6AwAhvQICAJoEACHSAgEA-QMAIQUiAAD1BgAgIwAA-AYAIO0CAAD2BgAg7gIAAPcGACDzAgAAoQEAIAYPAADnBAAgkQIBAAAAAa4CQAAAAAGvAkAAAAABvQICAAAAAdICAQAAAAEDIgAA9QYAIO0CAAD2BgAg8wIAAKEBACAHCQAAnQQAIJECAQAAAAGuAkAAAAABrwJAAAAAAbkCAgAAAAG6AgEAAAABuwIBAAAAAQIAAAAYACAiAADzBAAgAwAAABgAICIAAPMEACAjAADyBAAgARsAAPQGADANCQAAsQMAIAwAAOsDACCOAgAA7QMAMI8CAAAWABCQAgAA7QMAMJECAQAAAAGuAkAAsAMAIa8CQACwAwAhuQICAOkDACG6AgEArQMAIbsCAQDBAwAhvAIBAMEDACHoAgAA7AMAIAIAAAAYACAbAADyBAAgAgAAAPAEACAbAADxBAAgCo4CAADvBAAwjwIAAPAEABCQAgAA7wQAMJECAQDBAwAhrgJAALADACGvAkAAsAMAIbkCAgDpAwAhugIBAK0DACG7AgEAwQMAIbwCAQDBAwAhCo4CAADvBAAwjwIAAPAEABCQAgAA7wQAMJECAQDBAwAhrgJAALADACGvAkAAsAMAIbkCAgDpAwAhugIBAK0DACG7AgEAwQMAIbwCAQDBAwAhBpECAQD5AwAhrgJAAPoDACGvAkAA-gMAIbkCAgCaBAAhugIBAIEEACG7AgEA-QMAIQcJAACbBAAgkQIBAPkDACGuAkAA-gMAIa8CQAD6AwAhuQICAJoEACG6AgEAgQQAIbsCAQD5AwAhBwkAAJ0EACCRAgEAAAABrgJAAAAAAa8CQAAAAAG5AgIAAAABugIBAAAAAbsCAQAAAAEICAAAqgQAIAsAAKgEACCRAgEAAAABkgIBAAAAAa4CQAAAAAG9AgIAAAABvgIIAAAAAb8CAQAAAAECAAAAEgAgIgAA_AQAIAMAAAASACAiAAD8BAAgIwAA-wQAIAEbAADzBgAwAgAAABIAIBsAAPsEACACAAAAuwQAIBsAAPoEACAGkQIBAPkDACGSAgEA-QMAIa4CQAD6AwAhvQICAJoEACG-AggApAQAIb8CAQD5AwAhCAgAAKcEACALAAClBAAgkQIBAPkDACGSAgEA-QMAIa4CQAD6AwAhvQICAJoEACG-AggApAQAIb8CAQD5AwAhCAgAAKoEACALAACoBAAgkQIBAAAAAZICAQAAAAGuAkAAAAABvQICAAAAAb4CCAAAAAG_AgEAAAABAyIAAPEGACDtAgAA8gYAIPMCAAD7AQAgAyIAAO8GACDtAgAA8AYAIPMCAAABACAEIgAA9AQAMO0CAAD1BAAw7wIAAPcEACDzAgAAtwQAMAQiAADoBAAw7QIAAOkEADDvAgAA6wQAIPMCAADsBAAwBCIAANoEADDtAgAA2wQAMO8CAADdBAAg8wIAAN4EADAEIgAAzAQAMO0CAADNBAAw7wIAAM8EACDzAgAA0AQAMAAAAAsiAACHBQAwIwAAjAUAMO0CAACIBQAw7gIAAIkFADDvAgAAigUAIPACAACLBQAw8QIAAIsFADDyAgAAiwUAMPMCAACLBQAw9AIAAI0FADD1AgAAjgUAMBAIAAD-BAAgCgAA_wQAIA0AAIAFACAQAACBBQAgEQAAggUAIJECAQAAAAGSAgEAAAABrgJAAAAAAa8CQAAAAAG-AggAAAABxAIBAAAAAcUCAQAAAAHGAgIAAAABxwIBAAAAAcgCAQAAAAHJAiAAAAABAgAAAA0AICIAAJIFACADAAAADQAgIgAAkgUAICMAAJEFACABGwAA7gYAMBUHAADyAwAgCAAAsQMAIAoAANwDACANAADdAwAgEAAAyAMAIBEAANcDACCOAgAA8QMAMI8CAAALABCQAgAA8QMAMJECAQAAAAGSAgEAwQMAIa4CQACwAwAhrwJAALADACG-AggA4AMAIcQCAQDBAwAhxQIBAMEDACHGAgIA6QMAIccCAQDBAwAhyAIBAK0DACHJAiAArwMAIcoCAQDBAwAhAgAAAA0AIBsAAJEFACACAAAAjwUAIBsAAJAFACAPjgIAAI4FADCPAgAAjwUAEJACAACOBQAwkQIBAMEDACGSAgEAwQMAIa4CQACwAwAhrwJAALADACG-AggA4AMAIcQCAQDBAwAhxQIBAMEDACHGAgIA6QMAIccCAQDBAwAhyAIBAK0DACHJAiAArwMAIcoCAQDBAwAhD44CAACOBQAwjwIAAI8FABCQAgAAjgUAMJECAQDBAwAhkgIBAMEDACGuAkAAsAMAIa8CQACwAwAhvgIIAOADACHEAgEAwQMAIcUCAQDBAwAhxgICAOkDACHHAgEAwQMAIcgCAQCtAwAhyQIgAK8DACHKAgEAwQMAIQuRAgEA-QMAIZICAQD5AwAhrgJAAPoDACGvAkAA-gMAIb4CCACkBAAhxAIBAPkDACHFAgEA-QMAIcYCAgCaBAAhxwIBAPkDACHIAgEAgQQAIckCIACCBAAhEAgAAMcEACAKAADIBAAgDQAAyQQAIBAAAMoEACARAADLBAAgkQIBAPkDACGSAgEA-QMAIa4CQAD6AwAhrwJAAPoDACG-AggApAQAIcQCAQD5AwAhxQIBAPkDACHGAgIAmgQAIccCAQD5AwAhyAIBAIEEACHJAiAAggQAIRAIAAD-BAAgCgAA_wQAIA0AAIAFACAQAACBBQAgEQAAggUAIJECAQAAAAGSAgEAAAABrgJAAAAAAa8CQAAAAAG-AggAAAABxAIBAAAAAcUCAQAAAAHGAgIAAAABxwIBAAAAAcgCAQAAAAHJAiAAAAABBCIAAIcFADDtAgAAiAUAMO8CAACKBQAg8wIAAIsFADAAAAAABSIAAOkGACAjAADsBgAg7QIAAOoGACDuAgAA6wYAIPMCAAANACADIgAA6QYAIO0CAADqBgAg8wIAAA0AIAAAAAUiAADkBgAgIwAA5wYAIO0CAADlBgAg7gIAAOYGACDzAgAAAQAgAyIAAOQGACDtAgAA5QYAIPMCAAABACAAAAAAAAUiAADfBgAgIwAA4gYAIO0CAADgBgAg7gIAAOEGACDzAgAADQAgAyIAAN8GACDtAgAA4AYAIPMCAAANACAAAAAFIgAA2QYAICMAAN0GACDtAgAA2gYAIO4CAADcBgAg8wIAAAEAIAsiAACrBQAwIwAArwUAMO0CAACsBQAw7gIAAK0FADDvAgAArgUAIPACAADeBAAw8QIAAN4EADDyAgAA3gQAMPMCAADeBAAw9AIAALAFADD1AgAA4QQAMAYMAAClBQAgkQIBAAAAAa4CQAAAAAGvAkAAAAABvAIBAAAAAb0CAgAAAAECAAAAHAAgIgAAswUAIAMAAAAcACAiAACzBQAgIwAAsgUAIAEbAADbBgAwAgAAABwAIBsAALIFACACAAAA4gQAIBsAALEFACAFkQIBAPkDACGuAkAA-gMAIa8CQAD6AwAhvAIBAPkDACG9AgIAmgQAIQYMAACkBQAgkQIBAPkDACGuAkAA-gMAIa8CQAD6AwAhvAIBAPkDACG9AgIAmgQAIQYMAAClBQAgkQIBAAAAAa4CQAAAAAGvAkAAAAABvAIBAAAAAb0CAgAAAAEDIgAA2QYAIO0CAADaBgAg8wIAAAEAIAQiAACrBQAw7QIAAKwFADDvAgAArgUAIPMCAADeBAAwAAAAAAAAAAHwAkAAAAABBSIAANQGACAjAADXBgAg7QIAANUGACDuAgAA1gYAIPMCAAABACADIgAA1AYAIO0CAADVBgAg8wIAAAEAIAAAAAUiAADPBgAgIwAA0gYAIO0CAADQBgAg7gIAANEGACDzAgAAAQAgAyIAAM8GACDtAgAA0AYAIPMCAAABACAAAAAB8AIgAAAAAQsiAAClBgAwIwAAqgYAMO0CAACmBgAw7gIAAKcGADDvAgAAqAYAIPACAACpBgAw8QIAAKkGADDyAgAAqQYAMPMCAACpBgAw9AIAAKsGADD1AgAArAYAMAsiAACcBgAwIwAAoAYAMO0CAACdBgAw7gIAAJ4GADDvAgAAnwYAIPACAADQBAAw8QIAANAEADDyAgAA0AQAMPMCAADQBAAw9AIAAKEGADD1AgAA0wQAMAciAACXBgAgIwAAmgYAIO0CAACYBgAg7gIAAJkGACDxAgAAJQAg8gIAACUAIPMCAADsAgAgCyIAAIsGADAjAACQBgAw7QIAAIwGADDuAgAAjQYAMO8CAACOBgAg8AIAAI8GADDxAgAAjwYAMPICAACPBgAw8wIAAI8GADD0AgAAkQYAMPUCAACSBgAwCyIAAP8FADAjAACEBgAw7QIAAIAGADDuAgAAgQYAMO8CAACCBgAg8AIAAIMGADDxAgAAgwYAMPICAACDBgAw8wIAAIMGADD0AgAAhQYAMPUCAACGBgAwCyIAAPYFADAjAAD6BQAw7QIAAPcFADDuAgAA-AUAMO8CAAD5BQAg8AIAAIsFADDxAgAAiwUAMPICAACLBQAw8wIAAIsFADD0AgAA-wUAMPUCAACOBQAwCyIAAOoFADAjAADvBQAw7QIAAOsFADDuAgAA7AUAMO8CAADtBQAg8AIAAO4FADDxAgAA7gUAMPICAADuBQAw8wIAAO4FADD0AgAA8AUAMPUCAADxBQAwCyIAAOEFADAjAADlBQAw7QIAAOIFADDuAgAA4wUAMO8CAADkBQAg8AIAALcEADDxAgAAtwQAMPICAAC3BAAw8wIAALcEADD0AgAA5gUAMPUCAAC6BAAwCyIAANgFADAjAADcBQAw7QIAANkFADDuAgAA2gUAMO8CAADbBQAg8AIAAOwEADDxAgAA7AQAMPICAADsBAAw8wIAAOwEADD0AgAA3QUAMPUCAADvBAAwByIAANMFACAjAADWBQAg7QIAANQFACDuAgAA1QUAIPECAAA7ACDyAgAAOwAg8wIAAKEBACAEDgAAtQUAIJECAQAAAAGuAkAAAAABrwJAAAAAAQIAAAChAQAgIgAA0wUAIAMAAAA7ACAiAADTBQAgIwAA1wUAIAYAAAA7ACAOAACqBQAgGwAA1wUAIJECAQD5AwAhrgJAAPoDACGvAkAA-gMAIQQOAACqBQAgkQIBAPkDACGuAkAA-gMAIa8CQAD6AwAhBwwAAJ4EACCRAgEAAAABrgJAAAAAAa8CQAAAAAG5AgIAAAABugIBAAAAAbwCAQAAAAECAAAAGAAgIgAA4AUAIAMAAAAYACAiAADgBQAgIwAA3wUAIAEbAADOBgAwAgAAABgAIBsAAN8FACACAAAA8AQAIBsAAN4FACAGkQIBAPkDACGuAkAA-gMAIa8CQAD6AwAhuQICAJoEACG6AgEAgQQAIbwCAQD5AwAhBwwAAJwEACCRAgEA-QMAIa4CQAD6AwAhrwJAAPoDACG5AgIAmgQAIboCAQCBBAAhvAIBAPkDACEHDAAAngQAIJECAQAAAAGuAkAAAAABrwJAAAAAAbkCAgAAAAG6AgEAAAABvAIBAAAAAQgLAACoBAAgDAAAqQQAIJECAQAAAAGuAkAAAAABvAIBAAAAAb0CAgAAAAG-AggAAAABvwIBAAAAAQIAAAASACAiAADpBQAgAwAAABIAICIAAOkFACAjAADoBQAgARsAAM0GADACAAAAEgAgGwAA6AUAIAIAAAC7BAAgGwAA5wUAIAaRAgEA-QMAIa4CQAD6AwAhvAIBAPkDACG9AgIAmgQAIb4CCACkBAAhvwIBAPkDACEICwAApQQAIAwAAKYEACCRAgEA-QMAIa4CQAD6AwAhvAIBAPkDACG9AgIAmgQAIb4CCACkBAAhvwIBAPkDACEICwAAqAQAIAwAAKkEACCRAgEAAAABrgJAAAAAAbwCAQAAAAG9AgIAAAABvgIIAAAAAb8CAQAAAAEICgAAwAQAIJECAQAAAAGVAgAAAMICAq4CQAAAAAGvAkAAAAABwAIIAAAAAcICAQAAAAHDAgEAAAABAgAAADcAICIAAPUFACADAAAANwAgIgAA9QUAICMAAPQFACABGwAAzAYAMA0JAACxAwAgCgAA3AMAII4CAADfAwAwjwIAADUAEJACAADfAwAwkQIBAAAAAZUCAADhA8ICIq4CQACwAwAhrwJAALADACG7AgEAwQMAIcACCADgAwAhwgIBAMEDACHDAgEAwQMAIQIAAAA3ACAbAAD0BQAgAgAAAPIFACAbAADzBQAgC44CAADxBQAwjwIAAPIFABCQAgAA8QUAMJECAQDBAwAhlQIAAOEDwgIirgJAALADACGvAkAAsAMAIbsCAQDBAwAhwAIIAOADACHCAgEAwQMAIcMCAQDBAwAhC44CAADxBQAwjwIAAPIFABCQAgAA8QUAMJECAQDBAwAhlQIAAOEDwgIirgJAALADACGvAkAAsAMAIbsCAQDBAwAhwAIIAOADACHCAgEAwQMAIcMCAQDBAwAhB5ECAQD5AwAhlQIAALAEwgIirgJAAPoDACGvAkAA-gMAIcACCACkBAAhwgIBAPkDACHDAgEA-QMAIQgKAACyBAAgkQIBAPkDACGVAgAAsATCAiKuAkAA-gMAIa8CQAD6AwAhwAIIAKQEACHCAgEA-QMAIcMCAQD5AwAhCAoAAMAEACCRAgEAAAABlQIAAADCAgKuAkAAAAABrwJAAAAAAcACCAAAAAHCAgEAAAABwwIBAAAAARAHAAD9BAAgCgAA_wQAIA0AAIAFACAQAACBBQAgEQAAggUAIJECAQAAAAGuAkAAAAABrwJAAAAAAb4CCAAAAAHEAgEAAAABxQIBAAAAAcYCAgAAAAHHAgEAAAAByAIBAAAAAckCIAAAAAHKAgEAAAABAgAAAA0AICIAAP4FACADAAAADQAgIgAA_gUAICMAAP0FACABGwAAywYAMAIAAAANACAbAAD9BQAgAgAAAI8FACAbAAD8BQAgC5ECAQD5AwAhrgJAAPoDACGvAkAA-gMAIb4CCACkBAAhxAIBAPkDACHFAgEA-QMAIcYCAgCaBAAhxwIBAPkDACHIAgEAgQQAIckCIACCBAAhygIBAPkDACEQBwAAxgQAIAoAAMgEACANAADJBAAgEAAAygQAIBEAAMsEACCRAgEA-QMAIa4CQAD6AwAhrwJAAPoDACG-AggApAQAIcQCAQD5AwAhxQIBAPkDACHGAgIAmgQAIccCAQD5AwAhyAIBAIEEACHJAiAAggQAIcoCAQD5AwAhEAcAAP0EACAKAAD_BAAgDQAAgAUAIBAAAIEFACARAACCBQAgkQIBAAAAAa4CQAAAAAGvAkAAAAABvgIIAAAAAcQCAQAAAAHFAgEAAAABxgICAAAAAccCAQAAAAHIAgEAAAAByQIgAAAAAcoCAQAAAAEMkQIBAAAAAa4CQAAAAAGvAkAAAAAB1gIBAAAAAdcCAQAAAAHYAgEAAAAB2QIBAAAAAdoCAQAAAAHbAkAAAAAB3AJAAAAAAd0CAQAAAAHeAgEAAAABAgAAADIAICIAAIoGACADAAAAMgAgIgAAigYAICMAAIkGACABGwAAygYAMBEDAACxAwAgjgIAAOIDADCPAgAAMAAQkAIAAOIDADCRAgEAAAABogIBAMEDACGuAkAAsAMAIa8CQACwAwAh1gIBAMEDACHXAgEAwQMAIdgCAQCtAwAh2QIBAK0DACHaAgEArQMAIdsCQADjAwAh3AJAAOMDACHdAgEArQMAId4CAQCtAwAhAgAAADIAIBsAAIkGACACAAAAhwYAIBsAAIgGACAQjgIAAIYGADCPAgAAhwYAEJACAACGBgAwkQIBAMEDACGiAgEAwQMAIa4CQACwAwAhrwJAALADACHWAgEAwQMAIdcCAQDBAwAh2AIBAK0DACHZAgEArQMAIdoCAQCtAwAh2wJAAOMDACHcAkAA4wMAId0CAQCtAwAh3gIBAK0DACEQjgIAAIYGADCPAgAAhwYAEJACAACGBgAwkQIBAMEDACGiAgEAwQMAIa4CQACwAwAhrwJAALADACHWAgEAwQMAIdcCAQDBAwAh2AIBAK0DACHZAgEArQMAIdoCAQCtAwAh2wJAAOMDACHcAkAA4wMAId0CAQCtAwAh3gIBAK0DACEMkQIBAPkDACGuAkAA-gMAIa8CQAD6AwAh1gIBAPkDACHXAgEA-QMAIdgCAQCBBAAh2QIBAIEEACHaAgEAgQQAIdsCQAC9BQAh3AJAAL0FACHdAgEAgQQAId4CAQCBBAAhDJECAQD5AwAhrgJAAPoDACGvAkAA-gMAIdYCAQD5AwAh1wIBAPkDACHYAgEAgQQAIdkCAQCBBAAh2gIBAIEEACHbAkAAvQUAIdwCQAC9BQAh3QIBAIEEACHeAgEAgQQAIQyRAgEAAAABrgJAAAAAAa8CQAAAAAHWAgEAAAAB1wIBAAAAAdgCAQAAAAHZAgEAAAAB2gIBAAAAAdsCQAAAAAHcAkAAAAAB3QIBAAAAAd4CAQAAAAEHkQIBAAAAAa4CQAAAAAGvAkAAAAAB1QJAAAAAAd8CAQAAAAHgAgEAAAAB4QIBAAAAAQIAAAAuACAiAACWBgAgAwAAAC4AICIAAJYGACAjAACVBgAgARsAAMkGADAMAwAAsQMAII4CAADkAwAwjwIAACwAEJACAADkAwAwkQIBAAAAAaICAQDBAwAhrgJAALADACGvAkAAsAMAIdUCQACwAwAh3wIBAAAAAeACAQCtAwAh4QIBAK0DACECAAAALgAgGwAAlQYAIAIAAACTBgAgGwAAlAYAIAuOAgAAkgYAMI8CAACTBgAQkAIAAJIGADCRAgEAwQMAIaICAQDBAwAhrgJAALADACGvAkAAsAMAIdUCQACwAwAh3wIBAMEDACHgAgEArQMAIeECAQCtAwAhC44CAACSBgAwjwIAAJMGABCQAgAAkgYAMJECAQDBAwAhogIBAMEDACGuAkAAsAMAIa8CQACwAwAh1QJAALADACHfAgEAwQMAIeACAQCtAwAh4QIBAK0DACEHkQIBAPkDACGuAkAA-gMAIa8CQAD6AwAh1QJAAPoDACHfAgEA-QMAIeACAQCBBAAh4QIBAIEEACEHkQIBAPkDACGuAkAA-gMAIa8CQAD6AwAh1QJAAPoDACHfAgEA-QMAIeACAQCBBAAh4QIBAIEEACEHkQIBAAAAAa4CQAAAAAGvAkAAAAAB1QJAAAAAAd8CAQAAAAHgAgEAAAAB4QIBAAAAAQ8SAACSBAAgkQIBAAAAAaMCAQAAAAGkAgEAAAABpQIBAAAAAaYCgAAAAAGnAoAAAAABqAKAAAAAAakCgAAAAAGqAoAAAAABqwIgAAAAAawCIAAAAAGtAgEAAAABrgJAAAAAAa8CQAAAAAECAAAA7AIAICIAAJcGACADAAAAJQAgIgAAlwYAICMAAJsGACARAAAAJQAgEgAAhAQAIBsAAJsGACCRAgEA-QMAIaMCAQCBBAAhpAIBAIEEACGlAgEAgQQAIaYCgAAAAAGnAoAAAAABqAKAAAAAAakCgAAAAAGqAoAAAAABqwIgAIIEACGsAiAAggQAIa0CAQCBBAAhrgJAAPoDACGvAkAA-gMAIQ8SAACEBAAgkQIBAPkDACGjAgEAgQQAIaQCAQCBBAAhpQIBAIEEACGmAoAAAAABpwKAAAAAAagCgAAAAAGpAoAAAAABqgKAAAAAAasCIACCBAAhrAIgAIIEACGtAgEAgQQAIa4CQAD6AwAhrwJAAPoDACEEDAAAmQUAIJECAQAAAAGuAkAAAAABvAIBAAAAAQIAAAAJACAiAACkBgAgAwAAAAkAICIAAKQGACAjAACjBgAgARsAAMgGADACAAAACQAgGwAAowYAIAIAAADUBAAgGwAAogYAIAORAgEA-QMAIa4CQAD6AwAhvAIBAPkDACEEDAAAmAUAIJECAQD5AwAhrgJAAPoDACG8AgEA-QMAIQQMAACZBQAgkQIBAAAAAa4CQAAAAAG8AgEAAAABC5ECAQAAAAGuAkAAAAABrwJAAAAAAcMCAQAAAAHLAgEAAAABzAIBAAAAAc0CAQAAAAHOAgEAAAABzwIBAAAAAdACAQAAAAHRAiAAAAABAgAAAAUAICIAALAGACADAAAABQAgIgAAsAYAICMAAK8GACABGwAAxwYAMBADAACxAwAgjgIAAPUDADCPAgAAAwAQkAIAAPUDADCRAgEAAAABogIBAMEDACGuAkAAsAMAIa8CQACwAwAhwwIBAK0DACHLAgEAwQMAIcwCAQDBAwAhzQIBAMEDACHOAgEArQMAIc8CAQDBAwAh0AIBAMEDACHRAiAArwMAIQIAAAAFACAbAACvBgAgAgAAAK0GACAbAACuBgAgD44CAACsBgAwjwIAAK0GABCQAgAArAYAMJECAQDBAwAhogIBAMEDACGuAkAAsAMAIa8CQACwAwAhwwIBAK0DACHLAgEAwQMAIcwCAQDBAwAhzQIBAMEDACHOAgEArQMAIc8CAQDBAwAh0AIBAMEDACHRAiAArwMAIQ-OAgAArAYAMI8CAACtBgAQkAIAAKwGADCRAgEAwQMAIaICAQDBAwAhrgJAALADACGvAkAAsAMAIcMCAQCtAwAhywIBAMEDACHMAgEAwQMAIc0CAQDBAwAhzgIBAK0DACHPAgEAwQMAIdACAQDBAwAh0QIgAK8DACELkQIBAPkDACGuAkAA-gMAIa8CQAD6AwAhwwIBAIEEACHLAgEA-QMAIcwCAQD5AwAhzQIBAPkDACHOAgEAgQQAIc8CAQD5AwAh0AIBAPkDACHRAiAAggQAIQuRAgEA-QMAIa4CQAD6AwAhrwJAAPoDACHDAgEAgQQAIcsCAQD5AwAhzAIBAPkDACHNAgEA-QMAIc4CAQCBBAAhzwIBAPkDACHQAgEA-QMAIdECIACCBAAhC5ECAQAAAAGuAkAAAAABrwJAAAAAAcMCAQAAAAHLAgEAAAABzAIBAAAAAc0CAQAAAAHOAgEAAAABzwIBAAAAAdACAQAAAAHRAiAAAAABBCIAAKUGADDtAgAApgYAMO8CAACoBgAg8wIAAKkGADAEIgAAnAYAMO0CAACdBgAw7wIAAJ8GACDzAgAA0AQAMAMiAACXBgAg7QIAAJgGACDzAgAA7AIAIAQiAACLBgAw7QIAAIwGADDvAgAAjgYAIPMCAACPBgAwBCIAAP8FADDtAgAAgAYAMO8CAACCBgAg8wIAAIMGADAEIgAA9gUAMO0CAAD3BQAw7wIAAPkFACDzAgAAiwUAMAQiAADqBQAw7QIAAOsFADDvAgAA7QUAIPMCAADuBQAwBCIAAOEFADDtAgAA4gUAMO8CAADkBQAg8wIAALcEADAEIgAA2AUAMO0CAADZBQAw7wIAANsFACDzAgAA7AQAMAMiAADTBQAg7QIAANQFACDzAgAAoQEAIAAACwMAAJMEACASAACUBAAgowIAAP0DACCkAgAA_QMAIKUCAAD9AwAgpgIAAP0DACCnAgAA_QMAIKgCAAD9AwAgqQIAAP0DACCqAgAA_QMAIK0CAAD9AwAgAAAAAAACAwAAkwQAIA4AALYFACAHBwAAxgYAIAgAAJMEACAKAADBBgAgDQAAwgYAIBAAALYFACARAAC8BgAgyAIAAP0DACACCQAAkwQAIAoAAMEGACACBQAAlAUAIMUCAAD9AwAgC5ECAQAAAAGuAkAAAAABrwJAAAAAAcMCAQAAAAHLAgEAAAABzAIBAAAAAc0CAQAAAAHOAgEAAAABzwIBAAAAAdACAQAAAAHRAiAAAAABA5ECAQAAAAGuAkAAAAABvAIBAAAAAQeRAgEAAAABrgJAAAAAAa8CQAAAAAHVAkAAAAAB3wIBAAAAAeACAQAAAAHhAgEAAAABDJECAQAAAAGuAkAAAAABrwJAAAAAAdYCAQAAAAHXAgEAAAAB2AIBAAAAAdkCAQAAAAHaAgEAAAAB2wJAAAAAAdwCQAAAAAHdAgEAAAAB3gIBAAAAAQuRAgEAAAABrgJAAAAAAa8CQAAAAAG-AggAAAABxAIBAAAAAcUCAQAAAAHGAgIAAAABxwIBAAAAAcgCAQAAAAHJAiAAAAABygIBAAAAAQeRAgEAAAABlQIAAADCAgKuAkAAAAABrwJAAAAAAcACCAAAAAHCAgEAAAABwwIBAAAAAQaRAgEAAAABrgJAAAAAAbwCAQAAAAG9AgIAAAABvgIIAAAAAb8CAQAAAAEGkQIBAAAAAa4CQAAAAAGvAkAAAAABuQICAAAAAboCAQAAAAG8AgEAAAABFQQAALEGACAFAAC2BgAgCAAAswYAIAoAALgGACANAAC5BgAgDwAAugYAIBEAALIGACAUAAC1BgAgFQAAtwYAIJECAQAAAAGqAoAAAAABqwIgAAAAAa4CQAAAAAGvAkAAAAABwwIBAAAAAcQCAQAAAAHiAgEAAAAB4wIgAAAAAeQCAQAAAAHlAgEAAAAB5gIBAAAAAQIAAAABACAiAADPBgAgAwAAAEYAICIAAM8GACAjAADTBgAgFwAAAEYAIAQAAMkFACAFAADOBQAgCAAAywUAIAoAANAFACANAADRBQAgDwAA0gUAIBEAAMoFACAUAADNBQAgFQAAzwUAIBsAANMGACCRAgEA-QMAIaoCgAAAAAGrAiAAyAUAIa4CQAD6AwAhrwJAAPoDACHDAgEAgQQAIcQCAQD5AwAh4gIBAPkDACHjAiAAggQAIeQCAQCBBAAh5QIBAIEEACHmAgEAgQQAIRUEAADJBQAgBQAAzgUAIAgAAMsFACAKAADQBQAgDQAA0QUAIA8AANIFACARAADKBQAgFAAAzQUAIBUAAM8FACCRAgEA-QMAIaoCgAAAAAGrAiAAyAUAIa4CQAD6AwAhrwJAAPoDACHDAgEAgQQAIcQCAQD5AwAh4gIBAPkDACHjAiAAggQAIeQCAQCBBAAh5QIBAIEEACHmAgEAgQQAIRUEAACxBgAgBQAAtgYAIAgAALMGACAKAAC4BgAgDQAAuQYAIA8AALoGACARAACyBgAgEwAAtAYAIBUAALcGACCRAgEAAAABqgKAAAAAAasCIAAAAAGuAkAAAAABrwJAAAAAAcMCAQAAAAHEAgEAAAAB4gIBAAAAAeMCIAAAAAHkAgEAAAAB5QIBAAAAAeYCAQAAAAECAAAAAQAgIgAA1AYAIAMAAABGACAiAADUBgAgIwAA2AYAIBcAAABGACAEAADJBQAgBQAAzgUAIAgAAMsFACAKAADQBQAgDQAA0QUAIA8AANIFACARAADKBQAgEwAAzAUAIBUAAM8FACAbAADYBgAgkQIBAPkDACGqAoAAAAABqwIgAMgFACGuAkAA-gMAIa8CQAD6AwAhwwIBAIEEACHEAgEA-QMAIeICAQD5AwAh4wIgAIIEACHkAgEAgQQAIeUCAQCBBAAh5gIBAIEEACEVBAAAyQUAIAUAAM4FACAIAADLBQAgCgAA0AUAIA0AANEFACAPAADSBQAgEQAAygUAIBMAAMwFACAVAADPBQAgkQIBAPkDACGqAoAAAAABqwIgAMgFACGuAkAA-gMAIa8CQAD6AwAhwwIBAIEEACHEAgEA-QMAIeICAQD5AwAh4wIgAIIEACHkAgEAgQQAIeUCAQCBBAAh5gIBAIEEACEVBAAAsQYAIAUAALYGACAIAACzBgAgCgAAuAYAIA0AALkGACARAACyBgAgEwAAtAYAIBQAALUGACAVAAC3BgAgkQIBAAAAAaoCgAAAAAGrAiAAAAABrgJAAAAAAa8CQAAAAAHDAgEAAAABxAIBAAAAAeICAQAAAAHjAiAAAAAB5AIBAAAAAeUCAQAAAAHmAgEAAAABAgAAAAEAICIAANkGACAFkQIBAAAAAa4CQAAAAAGvAkAAAAABvAIBAAAAAb0CAgAAAAEDAAAARgAgIgAA2QYAICMAAN4GACAXAAAARgAgBAAAyQUAIAUAAM4FACAIAADLBQAgCgAA0AUAIA0AANEFACARAADKBQAgEwAAzAUAIBQAAM0FACAVAADPBQAgGwAA3gYAIJECAQD5AwAhqgKAAAAAAasCIADIBQAhrgJAAPoDACGvAkAA-gMAIcMCAQCBBAAhxAIBAPkDACHiAgEA-QMAIeMCIACCBAAh5AIBAIEEACHlAgEAgQQAIeYCAQCBBAAhFQQAAMkFACAFAADOBQAgCAAAywUAIAoAANAFACANAADRBQAgEQAAygUAIBMAAMwFACAUAADNBQAgFQAAzwUAIJECAQD5AwAhqgKAAAAAAasCIADIBQAhrgJAAPoDACGvAkAA-gMAIcMCAQCBBAAhxAIBAPkDACHiAgEA-QMAIeMCIACCBAAh5AIBAIEEACHlAgEAgQQAIeYCAQCBBAAhEQcAAP0EACAIAAD-BAAgCgAA_wQAIA0AAIAFACARAACCBQAgkQIBAAAAAZICAQAAAAGuAkAAAAABrwJAAAAAAb4CCAAAAAHEAgEAAAABxQIBAAAAAcYCAgAAAAHHAgEAAAAByAIBAAAAAckCIAAAAAHKAgEAAAABAgAAAA0AICIAAN8GACADAAAACwAgIgAA3wYAICMAAOMGACATAAAACwAgBwAAxgQAIAgAAMcEACAKAADIBAAgDQAAyQQAIBEAAMsEACAbAADjBgAgkQIBAPkDACGSAgEA-QMAIa4CQAD6AwAhrwJAAPoDACG-AggApAQAIcQCAQD5AwAhxQIBAPkDACHGAgIAmgQAIccCAQD5AwAhyAIBAIEEACHJAiAAggQAIcoCAQD5AwAhEQcAAMYEACAIAADHBAAgCgAAyAQAIA0AAMkEACARAADLBAAgkQIBAPkDACGSAgEA-QMAIa4CQAD6AwAhrwJAAPoDACG-AggApAQAIcQCAQD5AwAhxQIBAPkDACHGAgIAmgQAIccCAQD5AwAhyAIBAIEEACHJAiAAggQAIcoCAQD5AwAhFQUAALYGACAIAACzBgAgCgAAuAYAIA0AALkGACAPAAC6BgAgEQAAsgYAIBMAALQGACAUAAC1BgAgFQAAtwYAIJECAQAAAAGqAoAAAAABqwIgAAAAAa4CQAAAAAGvAkAAAAABwwIBAAAAAcQCAQAAAAHiAgEAAAAB4wIgAAAAAeQCAQAAAAHlAgEAAAAB5gIBAAAAAQIAAAABACAiAADkBgAgAwAAAEYAICIAAOQGACAjAADoBgAgFwAAAEYAIAUAAM4FACAIAADLBQAgCgAA0AUAIA0AANEFACAPAADSBQAgEQAAygUAIBMAAMwFACAUAADNBQAgFQAAzwUAIBsAAOgGACCRAgEA-QMAIaoCgAAAAAGrAiAAyAUAIa4CQAD6AwAhrwJAAPoDACHDAgEAgQQAIcQCAQD5AwAh4gIBAPkDACHjAiAAggQAIeQCAQCBBAAh5QIBAIEEACHmAgEAgQQAIRUFAADOBQAgCAAAywUAIAoAANAFACANAADRBQAgDwAA0gUAIBEAAMoFACATAADMBQAgFAAAzQUAIBUAAM8FACCRAgEA-QMAIaoCgAAAAAGrAiAAyAUAIa4CQAD6AwAhrwJAAPoDACHDAgEAgQQAIcQCAQD5AwAh4gIBAPkDACHjAiAAggQAIeQCAQCBBAAh5QIBAIEEACHmAgEAgQQAIREHAAD9BAAgCAAA_gQAIAoAAP8EACANAACABQAgEAAAgQUAIJECAQAAAAGSAgEAAAABrgJAAAAAAa8CQAAAAAG-AggAAAABxAIBAAAAAcUCAQAAAAHGAgIAAAABxwIBAAAAAcgCAQAAAAHJAiAAAAABygIBAAAAAQIAAAANACAiAADpBgAgAwAAAAsAICIAAOkGACAjAADtBgAgEwAAAAsAIAcAAMYEACAIAADHBAAgCgAAyAQAIA0AAMkEACAQAADKBAAgGwAA7QYAIJECAQD5AwAhkgIBAPkDACGuAkAA-gMAIa8CQAD6AwAhvgIIAKQEACHEAgEA-QMAIcUCAQD5AwAhxgICAJoEACHHAgEA-QMAIcgCAQCBBAAhyQIgAIIEACHKAgEA-QMAIREHAADGBAAgCAAAxwQAIAoAAMgEACANAADJBAAgEAAAygQAIJECAQD5AwAhkgIBAPkDACGuAkAA-gMAIa8CQAD6AwAhvgIIAKQEACHEAgEA-QMAIcUCAQD5AwAhxgICAJoEACHHAgEA-QMAIcgCAQCBBAAhyQIgAIIEACHKAgEA-QMAIQuRAgEAAAABkgIBAAAAAa4CQAAAAAGvAkAAAAABvgIIAAAAAcQCAQAAAAHFAgEAAAABxgICAAAAAccCAQAAAAHIAgEAAAAByQIgAAAAARUEAACxBgAgCAAAswYAIAoAALgGACANAAC5BgAgDwAAugYAIBEAALIGACATAAC0BgAgFAAAtQYAIBUAALcGACCRAgEAAAABqgKAAAAAAasCIAAAAAGuAkAAAAABrwJAAAAAAcMCAQAAAAHEAgEAAAAB4gIBAAAAAeMCIAAAAAHkAgEAAAAB5QIBAAAAAeYCAQAAAAECAAAAAQAgIgAA7wYAIAWRAgEAAAABrgJAAAAAAa8CQAAAAAHEAgEAAAABxQIBAAAAAQIAAAD7AQAgIgAA8QYAIAaRAgEAAAABkgIBAAAAAa4CQAAAAAG9AgIAAAABvgIIAAAAAb8CAQAAAAEGkQIBAAAAAa4CQAAAAAGvAkAAAAABuQICAAAAAboCAQAAAAG7AgEAAAABBQMAALQFACCRAgEAAAABogIBAAAAAa4CQAAAAAGvAkAAAAABAgAAAKEBACAiAAD1BgAgAwAAADsAICIAAPUGACAjAAD5BgAgBwAAADsAIAMAAKkFACAbAAD5BgAgkQIBAPkDACGiAgEA-QMAIa4CQAD6AwAhrwJAAPoDACEFAwAAqQUAIJECAQD5AwAhogIBAPkDACGuAkAA-gMAIa8CQAD6AwAhBZECAQAAAAGuAkAAAAABrwJAAAAAAb0CAgAAAAHSAgEAAAABFQQAALEGACAFAAC2BgAgCAAAswYAIAoAALgGACANAAC5BgAgDwAAugYAIBMAALQGACAUAAC1BgAgFQAAtwYAIJECAQAAAAGqAoAAAAABqwIgAAAAAa4CQAAAAAGvAkAAAAABwwIBAAAAAcQCAQAAAAHiAgEAAAAB4wIgAAAAAeQCAQAAAAHlAgEAAAAB5gIBAAAAAQIAAAABACAiAAD7BgAgAwAAAEYAICIAAPsGACAjAAD_BgAgFwAAAEYAIAQAAMkFACAFAADOBQAgCAAAywUAIAoAANAFACANAADRBQAgDwAA0gUAIBMAAMwFACAUAADNBQAgFQAAzwUAIBsAAP8GACCRAgEA-QMAIaoCgAAAAAGrAiAAyAUAIa4CQAD6AwAhrwJAAPoDACHDAgEAgQQAIcQCAQD5AwAh4gIBAPkDACHjAiAAggQAIeQCAQCBBAAh5QIBAIEEACHmAgEAgQQAIRUEAADJBQAgBQAAzgUAIAgAAMsFACAKAADQBQAgDQAA0QUAIA8AANIFACATAADMBQAgFAAAzQUAIBUAAM8FACCRAgEA-QMAIaoCgAAAAAGrAiAAyAUAIa4CQAD6AwAhrwJAAPoDACHDAgEAgQQAIcQCAQD5AwAh4gIBAPkDACHjAiAAggQAIeQCAQCBBAAh5QIBAIEEACHmAgEAgQQAIQORAgEAAAABogIBAAAAAa4CQAAAAAEDAAAARgAgIgAA7wYAICMAAIMHACAXAAAARgAgBAAAyQUAIAgAAMsFACAKAADQBQAgDQAA0QUAIA8AANIFACARAADKBQAgEwAAzAUAIBQAAM0FACAVAADPBQAgGwAAgwcAIJECAQD5AwAhqgKAAAAAAasCIADIBQAhrgJAAPoDACGvAkAA-gMAIcMCAQCBBAAhxAIBAPkDACHiAgEA-QMAIeMCIACCBAAh5AIBAIEEACHlAgEAgQQAIeYCAQCBBAAhFQQAAMkFACAIAADLBQAgCgAA0AUAIA0AANEFACAPAADSBQAgEQAAygUAIBMAAMwFACAUAADNBQAgFQAAzwUAIJECAQD5AwAhqgKAAAAAAasCIADIBQAhrgJAAPoDACGvAkAA-gMAIcMCAQCBBAAhxAIBAPkDACHiAgEA-QMAIeMCIACCBAAh5AIBAIEEACHlAgEAgQQAIeYCAQCBBAAhAwAAAP4BACAiAADxBgAgIwAAhgcAIAcAAAD-AQAgGwAAhgcAIJECAQD5AwAhrgJAAPoDACGvAkAA-gMAIcQCAQD5AwAhxQIBAIEEACEFkQIBAPkDACGuAkAA-gMAIa8CQAD6AwAhxAIBAPkDACHFAgEAgQQAIRUEAACxBgAgBQAAtgYAIAgAALMGACAKAAC4BgAgDQAAuQYAIA8AALoGACARAACyBgAgEwAAtAYAIBQAALUGACCRAgEAAAABqgKAAAAAAasCIAAAAAGuAkAAAAABrwJAAAAAAcMCAQAAAAHEAgEAAAAB4gIBAAAAAeMCIAAAAAHkAgEAAAAB5QIBAAAAAeYCAQAAAAECAAAAAQAgIgAAhwcAIAaRAgEAAAABkgIBAAAAAa4CQAAAAAG8AgEAAAABvQICAAAAAb4CCAAAAAEDAAAARgAgIgAAhwcAICMAAIwHACAXAAAARgAgBAAAyQUAIAUAAM4FACAIAADLBQAgCgAA0AUAIA0AANEFACAPAADSBQAgEQAAygUAIBMAAMwFACAUAADNBQAgGwAAjAcAIJECAQD5AwAhqgKAAAAAAasCIADIBQAhrgJAAPoDACGvAkAA-gMAIcMCAQCBBAAhxAIBAPkDACHiAgEA-QMAIeMCIACCBAAh5AIBAIEEACHlAgEAgQQAIeYCAQCBBAAhFQQAAMkFACAFAADOBQAgCAAAywUAIAoAANAFACANAADRBQAgDwAA0gUAIBEAAMoFACATAADMBQAgFAAAzQUAIJECAQD5AwAhqgKAAAAAAasCIADIBQAhrgJAAPoDACGvAkAA-gMAIcMCAQCBBAAhxAIBAPkDACHiAgEA-QMAIeMCIACCBAAh5AIBAIEEACHlAgEAgQQAIeYCAQCBBAAhFQQAALEGACAFAAC2BgAgCAAAswYAIA0AALkGACAPAAC6BgAgEQAAsgYAIBMAALQGACAUAAC1BgAgFQAAtwYAIJECAQAAAAGqAoAAAAABqwIgAAAAAa4CQAAAAAGvAkAAAAABwwIBAAAAAcQCAQAAAAHiAgEAAAAB4wIgAAAAAeQCAQAAAAHlAgEAAAAB5gIBAAAAAQIAAAABACAiAACNBwAgEQcAAP0EACAIAAD-BAAgDQAAgAUAIBAAAIEFACARAACCBQAgkQIBAAAAAZICAQAAAAGuAkAAAAABrwJAAAAAAb4CCAAAAAHEAgEAAAABxQIBAAAAAcYCAgAAAAHHAgEAAAAByAIBAAAAAckCIAAAAAHKAgEAAAABAgAAAA0AICIAAI8HACAJCQAAvwQAIJECAQAAAAGVAgAAAMICAq4CQAAAAAGvAkAAAAABuwIBAAAAAcACCAAAAAHCAgEAAAABwwIBAAAAAQIAAAA3ACAiAACRBwAgAwAAAEYAICIAAI0HACAjAACVBwAgFwAAAEYAIAQAAMkFACAFAADOBQAgCAAAywUAIA0AANEFACAPAADSBQAgEQAAygUAIBMAAMwFACAUAADNBQAgFQAAzwUAIBsAAJUHACCRAgEA-QMAIaoCgAAAAAGrAiAAyAUAIa4CQAD6AwAhrwJAAPoDACHDAgEAgQQAIcQCAQD5AwAh4gIBAPkDACHjAiAAggQAIeQCAQCBBAAh5QIBAIEEACHmAgEAgQQAIRUEAADJBQAgBQAAzgUAIAgAAMsFACANAADRBQAgDwAA0gUAIBEAAMoFACATAADMBQAgFAAAzQUAIBUAAM8FACCRAgEA-QMAIaoCgAAAAAGrAiAAyAUAIa4CQAD6AwAhrwJAAPoDACHDAgEAgQQAIcQCAQD5AwAh4gIBAPkDACHjAiAAggQAIeQCAQCBBAAh5QIBAIEEACHmAgEAgQQAIQMAAAALACAiAACPBwAgIwAAmAcAIBMAAAALACAHAADGBAAgCAAAxwQAIA0AAMkEACAQAADKBAAgEQAAywQAIBsAAJgHACCRAgEA-QMAIZICAQD5AwAhrgJAAPoDACGvAkAA-gMAIb4CCACkBAAhxAIBAPkDACHFAgEA-QMAIcYCAgCaBAAhxwIBAPkDACHIAgEAgQQAIckCIACCBAAhygIBAPkDACERBwAAxgQAIAgAAMcEACANAADJBAAgEAAAygQAIBEAAMsEACCRAgEA-QMAIZICAQD5AwAhrgJAAPoDACGvAkAA-gMAIb4CCACkBAAhxAIBAPkDACHFAgEA-QMAIcYCAgCaBAAhxwIBAPkDACHIAgEAgQQAIckCIACCBAAhygIBAPkDACEDAAAANQAgIgAAkQcAICMAAJsHACALAAAANQAgCQAAsQQAIBsAAJsHACCRAgEA-QMAIZUCAACwBMICIq4CQAD6AwAhrwJAAPoDACG7AgEA-QMAIcACCACkBAAhwgIBAPkDACHDAgEA-QMAIQkJAACxBAAgkQIBAPkDACGVAgAAsATCAiKuAkAA-gMAIa8CQAD6AwAhuwIBAPkDACHAAggApAQAIcICAQD5AwAhwwIBAPkDACERBwAA_QQAIAgAAP4EACAKAAD_BAAgEAAAgQUAIBEAAIIFACCRAgEAAAABkgIBAAAAAa4CQAAAAAGvAkAAAAABvgIIAAAAAcQCAQAAAAHFAgEAAAABxgICAAAAAccCAQAAAAHIAgEAAAAByQIgAAAAAcoCAQAAAAECAAAADQAgIgAAnAcAIBUEAACxBgAgBQAAtgYAIAgAALMGACAKAAC4BgAgDwAAugYAIBEAALIGACATAAC0BgAgFAAAtQYAIBUAALcGACCRAgEAAAABqgKAAAAAAasCIAAAAAGuAkAAAAABrwJAAAAAAcMCAQAAAAHEAgEAAAAB4gIBAAAAAeMCIAAAAAHkAgEAAAAB5QIBAAAAAeYCAQAAAAECAAAAAQAgIgAAngcAIAMAAAALACAiAACcBwAgIwAAogcAIBMAAAALACAHAADGBAAgCAAAxwQAIAoAAMgEACAQAADKBAAgEQAAywQAIBsAAKIHACCRAgEA-QMAIZICAQD5AwAhrgJAAPoDACGvAkAA-gMAIb4CCACkBAAhxAIBAPkDACHFAgEA-QMAIcYCAgCaBAAhxwIBAPkDACHIAgEAgQQAIckCIACCBAAhygIBAPkDACERBwAAxgQAIAgAAMcEACAKAADIBAAgEAAAygQAIBEAAMsEACCRAgEA-QMAIZICAQD5AwAhrgJAAPoDACGvAkAA-gMAIb4CCACkBAAhxAIBAPkDACHFAgEA-QMAIcYCAgCaBAAhxwIBAPkDACHIAgEAgQQAIckCIACCBAAhygIBAPkDACEDAAAARgAgIgAAngcAICMAAKUHACAXAAAARgAgBAAAyQUAIAUAAM4FACAIAADLBQAgCgAA0AUAIA8AANIFACARAADKBQAgEwAAzAUAIBQAAM0FACAVAADPBQAgGwAApQcAIJECAQD5AwAhqgKAAAAAAasCIADIBQAhrgJAAPoDACGvAkAA-gMAIcMCAQCBBAAhxAIBAPkDACHiAgEA-QMAIeMCIACCBAAh5AIBAIEEACHlAgEAgQQAIeYCAQCBBAAhFQQAAMkFACAFAADOBQAgCAAAywUAIAoAANAFACAPAADSBQAgEQAAygUAIBMAAMwFACAUAADNBQAgFQAAzwUAIJECAQD5AwAhqgKAAAAAAasCIADIBQAhrgJAAPoDACGvAkAA-gMAIcMCAQCBBAAhxAIBAPkDACHiAgEA-QMAIeMCIACCBAAh5AIBAIEEACHlAgEAgQQAIeYCAQCBBAAhFQQAALEGACAFAAC2BgAgCgAAuAYAIA0AALkGACAPAAC6BgAgEQAAsgYAIBMAALQGACAUAAC1BgAgFQAAtwYAIJECAQAAAAGqAoAAAAABqwIgAAAAAa4CQAAAAAGvAkAAAAABwwIBAAAAAcQCAQAAAAHiAgEAAAAB4wIgAAAAAeQCAQAAAAHlAgEAAAAB5gIBAAAAAQIAAAABACAiAACmBwAgBZECAQAAAAGTAgEAAAABlAIBAAAAAZUCAQAAAAGWAkAAAAABAwAAAEYAICIAAKYHACAjAACrBwAgFwAAAEYAIAQAAMkFACAFAADOBQAgCgAA0AUAIA0AANEFACAPAADSBQAgEQAAygUAIBMAAMwFACAUAADNBQAgFQAAzwUAIBsAAKsHACCRAgEA-QMAIaoCgAAAAAGrAiAAyAUAIa4CQAD6AwAhrwJAAPoDACHDAgEAgQQAIcQCAQD5AwAh4gIBAPkDACHjAiAAggQAIeQCAQCBBAAh5QIBAIEEACHmAgEAgQQAIRUEAADJBQAgBQAAzgUAIAoAANAFACANAADRBQAgDwAA0gUAIBEAAMoFACATAADMBQAgFAAAzQUAIBUAAM8FACCRAgEA-QMAIaoCgAAAAAGrAiAAyAUAIa4CQAD6AwAhrwJAAPoDACHDAgEAgQQAIcQCAQD5AwAh4gIBAPkDACHjAiAAggQAIeQCAQCBBAAh5QIBAIEEACHmAgEAgQQAIRADAACRBAAgkQIBAAAAAaICAQAAAAGjAgEAAAABpAIBAAAAAaUCAQAAAAGmAoAAAAABpwKAAAAAAagCgAAAAAGpAoAAAAABqgKAAAAAAasCIAAAAAGsAiAAAAABrQIBAAAAAa4CQAAAAAGvAkAAAAABAgAAAOwCACAiAACsBwAgAwAAACUAICIAAKwHACAjAACwBwAgEgAAACUAIAMAAIMEACAbAACwBwAgkQIBAPkDACGiAgEA-QMAIaMCAQCBBAAhpAIBAIEEACGlAgEAgQQAIaYCgAAAAAGnAoAAAAABqAKAAAAAAakCgAAAAAGqAoAAAAABqwIgAIIEACGsAiAAggQAIa0CAQCBBAAhrgJAAPoDACGvAkAA-gMAIRADAACDBAAgkQIBAPkDACGiAgEA-QMAIaMCAQCBBAAhpAIBAIEEACGlAgEAgQQAIaYCgAAAAAGnAoAAAAABqAKAAAAAAakCgAAAAAGqAoAAAAABqwIgAIIEACGsAiAAggQAIa0CAQCBBAAhrgJAAPoDACGvAkAA-gMAIQsEBgIFNAQGABQIJg8KOQcNOgoPPAwRCgMTLxIUMxMVOAgBAwABAgMAAQwABAcGAA4HAAUIAAEKEwcNGQoQHQsRIAMCBQ4EBgAGAQUPAAMIAAELAAgMAAQDBgAJCQABChQHAQoVAAIJAAEMAAQCDAAEDwAMAwMAAQYADQ4eCwEOHwAECiEADSIAECMAESQAAwMAAQYAERIqEAEIAA8BEisAAQMAAQEDAAEIBD0ABUEACkMADUQAET4AEz8AFEAAFUIAAAAAAwYAGSgAGikAGwAAAAMGABkoABopABsBAwABAQMAAQMGACAoACEpACIAAAADBgAgKAAhKQAiAQMAAQEDAAEDBgAnKAAoKQApAAAAAwYAJygAKCkAKQAAAAMGAC8oADApADEAAAADBgAvKAAwKQAxAQMAAQEDAAEDBgA2KAA3KQA4AAAAAwYANigANykAOAIMAAQPAAwCDAAEDwAMBQYAPSgAQCkAQXoAPnsAPwAAAAAABQYAPSgAQCkAQXoAPnsAPwEDAAEBAwABAwYARigARykASAAAAAMGAEYoAEcpAEgCAwABDAAEAgMAAQwABAMGAE0oAE4pAE8AAAADBgBNKABOKQBPAAADBgBUKABVKQBWAAAAAwYAVCgAVSkAVgIHAAUIAAECBwAFCAABBQYAWygAXikAX3oAXHsAXQAAAAAABQYAWygAXikAX3oAXHsAXQEJAAEBCQABBQYAZCgAZykAaHoAZXsAZgAAAAAABQYAZCgAZykAaHoAZXsAZgMIAAELAAgMAAQDCAABCwAIDAAEBQYAbSgAcCkAcXoAbnsAbwAAAAAABQYAbSgAcCkAcXoAbnsAbwIJAAEMAAQCCQABDAAEBQYAdigAeSkAenoAd3sAeAAAAAAABQYAdigAeSkAenoAd3sAeAEDAAEBAwABAwYAfygAgAEpAIEBAAAAAwYAfygAgAEpAIEBAQgADwEIAA8DBgCGASgAhwEpAIgBAAAAAwYAhgEoAIcBKQCIARYCARdFARhIARlJARpKARxMAR1OFR5PFh9RASBTFSFUFyRVASVWASZXFSpaGCtbHCxcEi1dEi5eEi9fEjBgEjFiEjJkFTNlHTRnEjVpFTZqHjdrEjhsEjltFTpwHztxIzxyEz1zEz50Ez91E0B2E0F4E0J6FUN7JER9E0V_FUaAASVHgQETSIIBE0mDARVKhgEmS4cBKkyJAStNigErTo0BK0-OAStQjwErUZEBK1KTARVTlAEsVJYBK1WYARVWmQEtV5oBK1ibAStZnAEVWp8BLlugATJcogEMXaMBDF6lAQxfpgEMYKcBDGGpAQxiqwEVY6wBM2SuAQxlsAEVZrEBNGeyAQxoswEMabQBFWq3ATVruAE5bLkBC226AQtuuwELb7wBC3C9AQtxvwELcsEBFXPCATp0xAELdcYBFXbHATt3yAELeMkBC3nKARV8zQE8fc4BQn7PAQJ_0AECgAHRAQKBAdIBAoIB0wECgwHVAQKEAdcBFYUB2AFDhgHaAQKHAdwBFYgB3QFEiQHeAQKKAd8BAosB4AEVjAHjAUWNAeQBSY4B5QEDjwHmAQOQAecBA5EB6AEDkgHpAQOTAesBA5QB7QEVlQHuAUqWAfABA5cB8gEVmAHzAUuZAfQBA5oB9QEDmwH2ARWcAfkBTJ0B-gFQngH8AQWfAf0BBaABgAIFoQGBAgWiAYICBaMBhAIFpAGGAhWlAYcCUaYBiQIFpwGLAhWoAYwCUqkBjQIFqgGOAgWrAY8CFawBkgJTrQGTAleuAZQCBK8BlQIEsAGWAgSxAZcCBLIBmAIEswGaAgS0AZwCFbUBnQJYtgGfAgS3AaECFbgBogJZuQGjAgS6AaQCBLsBpQIVvAGoAlq9AakCYL4BqgIIvwGrAgjAAawCCMEBrQIIwgGuAgjDAbACCMQBsgIVxQGzAmHGAbUCCMcBtwIVyAG4AmLJAbkCCMoBugIIywG7AhXMAb4CY80BvwJpzgHAAgfPAcECB9ABwgIH0QHDAgfSAcQCB9MBxgIH1AHIAhXVAckCatYBywIH1wHNAhXYAc4Ca9kBzwIH2gHQAgfbAdECFdwB1AJs3QHVAnLeAdYCCt8B1wIK4AHYAgrhAdkCCuIB2gIK4wHcAgrkAd4CFeUB3wJz5gHhAgrnAeMCFegB5AJ06QHlAgrqAeYCCusB5wIV7AHqAnXtAesCe-4B7QIP7wHuAg_wAfACD_EB8QIP8gHyAg_zAfQCD_QB9gIV9QH3Anz2AfkCD_cB-wIV-AH8An35Af0CD_oB_gIP-wH_AhX8AYIDfv0BgwOCAf4BhAMQ_wGFAxCAAoYDEIEChwMQggKIAxCDAooDEIQCjAMVhQKNA4MBhgKPAxCHApEDFYgCkgOEAYkCkwMQigKUAxCLApUDFYwCmAOFAY0CmQOJAQ"
};
async function decodeBase64AsWasm(wasmBase64) {
  const { Buffer: Buffer2 } = await import("buffer");
  const wasmArray = Buffer2.from(wasmBase64, "base64");
  return new WebAssembly.Module(wasmArray);
}
config.compilerWasm = {
  getRuntime: async () => await import("@prisma/client/runtime/query_compiler_fast_bg.postgresql.mjs"),
  getQueryCompilerWasmModule: async () => {
    const { wasm } = await import("@prisma/client/runtime/query_compiler_fast_bg.postgresql.wasm-base64.mjs");
    return await decodeBase64AsWasm(wasm);
  },
  importName: "./query_compiler_fast_bg.js"
};
function getPrismaClientClass() {
  return runtime.getPrismaClient(config);
}

// src/generated/prisma/internal/prismaNamespace.ts
var prismaNamespace_exports = {};
__export(prismaNamespace_exports, {
  AccountScalarFieldEnum: () => AccountScalarFieldEnum,
  AnyNull: () => AnyNull2,
  CartItemScalarFieldEnum: () => CartItemScalarFieldEnum,
  CartScalarFieldEnum: () => CartScalarFieldEnum,
  CategoryScalarFieldEnum: () => CategoryScalarFieldEnum,
  CustomerAddressScalarFieldEnum: () => CustomerAddressScalarFieldEnum,
  DbNull: () => DbNull2,
  Decimal: () => Decimal2,
  JsonNull: () => JsonNull2,
  JsonNullValueFilter: () => JsonNullValueFilter,
  MedicineScalarFieldEnum: () => MedicineScalarFieldEnum,
  ModelName: () => ModelName,
  NullTypes: () => NullTypes2,
  NullableJsonNullValueInput: () => NullableJsonNullValueInput,
  NullsOrder: () => NullsOrder,
  OrderItemScalarFieldEnum: () => OrderItemScalarFieldEnum,
  OrderScalarFieldEnum: () => OrderScalarFieldEnum,
  PrismaClientInitializationError: () => PrismaClientInitializationError2,
  PrismaClientKnownRequestError: () => PrismaClientKnownRequestError2,
  PrismaClientRustPanicError: () => PrismaClientRustPanicError2,
  PrismaClientUnknownRequestError: () => PrismaClientUnknownRequestError2,
  PrismaClientValidationError: () => PrismaClientValidationError2,
  QueryMode: () => QueryMode,
  ReviewScalarFieldEnum: () => ReviewScalarFieldEnum,
  SellerDocumentScalarFieldEnum: () => SellerDocumentScalarFieldEnum,
  SellerScalarFieldEnum: () => SellerScalarFieldEnum,
  SessionScalarFieldEnum: () => SessionScalarFieldEnum,
  SortOrder: () => SortOrder,
  Sql: () => Sql2,
  TransactionIsolationLevel: () => TransactionIsolationLevel,
  UserScalarFieldEnum: () => UserScalarFieldEnum,
  VerificationScalarFieldEnum: () => VerificationScalarFieldEnum,
  WishlistScalarFieldEnum: () => WishlistScalarFieldEnum,
  defineExtension: () => defineExtension,
  empty: () => empty2,
  getExtensionContext: () => getExtensionContext,
  join: () => join2,
  prismaVersion: () => prismaVersion,
  raw: () => raw2,
  sql: () => sql
});
import * as runtime2 from "@prisma/client/runtime/client";
var PrismaClientKnownRequestError2 = runtime2.PrismaClientKnownRequestError;
var PrismaClientUnknownRequestError2 = runtime2.PrismaClientUnknownRequestError;
var PrismaClientRustPanicError2 = runtime2.PrismaClientRustPanicError;
var PrismaClientInitializationError2 = runtime2.PrismaClientInitializationError;
var PrismaClientValidationError2 = runtime2.PrismaClientValidationError;
var sql = runtime2.sqltag;
var empty2 = runtime2.empty;
var join2 = runtime2.join;
var raw2 = runtime2.raw;
var Sql2 = runtime2.Sql;
var Decimal2 = runtime2.Decimal;
var getExtensionContext = runtime2.Extensions.getExtensionContext;
var prismaVersion = {
  client: "7.5.0",
  engine: "280c870be64f457428992c43c1f6d557fab6e29e"
};
var NullTypes2 = {
  DbNull: runtime2.NullTypes.DbNull,
  JsonNull: runtime2.NullTypes.JsonNull,
  AnyNull: runtime2.NullTypes.AnyNull
};
var DbNull2 = runtime2.DbNull;
var JsonNull2 = runtime2.JsonNull;
var AnyNull2 = runtime2.AnyNull;
var ModelName = {
  User: "User",
  Session: "Session",
  Account: "Account",
  Verification: "Verification",
  Cart: "Cart",
  CartItem: "CartItem",
  CustomerAddress: "CustomerAddress",
  Wishlist: "Wishlist",
  Category: "Category",
  Medicine: "Medicine",
  Order: "Order",
  OrderItem: "OrderItem",
  Review: "Review",
  Seller: "Seller",
  SellerDocument: "SellerDocument"
};
var TransactionIsolationLevel = runtime2.makeStrictEnum({
  ReadUncommitted: "ReadUncommitted",
  ReadCommitted: "ReadCommitted",
  RepeatableRead: "RepeatableRead",
  Serializable: "Serializable"
});
var UserScalarFieldEnum = {
  id: "id",
  name: "name",
  email: "email",
  emailVerified: "emailVerified",
  image: "image",
  createdAt: "createdAt",
  updatedAt: "updatedAt",
  role: "role",
  phone: "phone",
  address: "address",
  isActive: "isActive",
  notificationPreferences: "notificationPreferences"
};
var SessionScalarFieldEnum = {
  id: "id",
  expiresAt: "expiresAt",
  token: "token",
  createdAt: "createdAt",
  updatedAt: "updatedAt",
  ipAddress: "ipAddress",
  userAgent: "userAgent",
  userId: "userId"
};
var AccountScalarFieldEnum = {
  id: "id",
  accountId: "accountId",
  providerId: "providerId",
  userId: "userId",
  accessToken: "accessToken",
  refreshToken: "refreshToken",
  idToken: "idToken",
  accessTokenExpiresAt: "accessTokenExpiresAt",
  refreshTokenExpiresAt: "refreshTokenExpiresAt",
  scope: "scope",
  password: "password",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var VerificationScalarFieldEnum = {
  id: "id",
  identifier: "identifier",
  value: "value",
  expiresAt: "expiresAt",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var CartScalarFieldEnum = {
  id: "id",
  userId: "userId",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var CartItemScalarFieldEnum = {
  id: "id",
  cartId: "cartId",
  medicineId: "medicineId",
  quantity: "quantity",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var CustomerAddressScalarFieldEnum = {
  id: "id",
  userId: "userId",
  recipientName: "recipientName",
  street: "street",
  city: "city",
  state: "state",
  postalCode: "postalCode",
  country: "country",
  phone: "phone",
  isDefault: "isDefault",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var WishlistScalarFieldEnum = {
  id: "id",
  userId: "userId",
  medicineId: "medicineId",
  createdAt: "createdAt"
};
var CategoryScalarFieldEnum = {
  id: "id",
  name: "name",
  description: "description",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var MedicineScalarFieldEnum = {
  id: "id",
  name: "name",
  description: "description",
  price: "price",
  stock: "stock",
  manufacturer: "manufacturer",
  imageUrl: "imageUrl",
  requiresPrescription: "requiresPrescription",
  createdAt: "createdAt",
  updatedAt: "updatedAt",
  categoryId: "categoryId",
  sellerId: "sellerId"
};
var OrderScalarFieldEnum = {
  id: "id",
  totalAmount: "totalAmount",
  status: "status",
  shippingAddress: "shippingAddress",
  phone: "phone",
  createdAt: "createdAt",
  updatedAt: "updatedAt",
  customerId: "customerId"
};
var OrderItemScalarFieldEnum = {
  id: "id",
  quantity: "quantity",
  price: "price",
  createdAt: "createdAt",
  orderId: "orderId",
  medicineId: "medicineId",
  sellerId: "sellerId"
};
var ReviewScalarFieldEnum = {
  id: "id",
  rating: "rating",
  comment: "comment",
  createdAt: "createdAt",
  updatedAt: "updatedAt",
  customerId: "customerId",
  medicineId: "medicineId"
};
var SellerScalarFieldEnum = {
  id: "id",
  userId: "userId",
  storeName: "storeName",
  storeDescription: "storeDescription",
  storeLogo: "storeLogo",
  businessHours: "businessHours",
  shippingSettings: "shippingSettings",
  returnPolicy: "returnPolicy",
  payoutInfo: "payoutInfo",
  notificationPreferences: "notificationPreferences",
  isActive: "isActive",
  isPaused: "isPaused",
  pausedReason: "pausedReason",
  createdAt: "createdAt",
  updatedAt: "updatedAt"
};
var SellerDocumentScalarFieldEnum = {
  id: "id",
  sellerId: "sellerId",
  documentType: "documentType",
  documentUrl: "documentUrl",
  status: "status",
  uploadedAt: "uploadedAt"
};
var SortOrder = {
  asc: "asc",
  desc: "desc"
};
var NullableJsonNullValueInput = {
  DbNull: DbNull2,
  JsonNull: JsonNull2
};
var QueryMode = {
  default: "default",
  insensitive: "insensitive"
};
var JsonNullValueFilter = {
  DbNull: DbNull2,
  JsonNull: JsonNull2,
  AnyNull: AnyNull2
};
var NullsOrder = {
  first: "first",
  last: "last"
};
var defineExtension = runtime2.Extensions.defineExtension;

// src/generated/prisma/enums.ts
var Role = {
  CUSTOMER: "CUSTOMER",
  SELLER: "SELLER",
  ADMIN: "ADMIN"
};
var OrderStatus = {
  PLACED: "PLACED",
  PROCESSING: "PROCESSING",
  SHIPPED: "SHIPPED",
  DELIVERED: "DELIVERED",
  CANCELLED: "CANCELLED"
};

// src/generated/prisma/client.ts
globalThis["__dirname"] = path.dirname(fileURLToPath(import.meta.url));
var PrismaClient = getPrismaClientClass();

// src/lib/prisma.ts
var connectionString = `${process.env.DATABASE_URL}`;
var adapter = new PrismaPg({ connectionString });
var prisma = new PrismaClient({ adapter });

// src/lib/auth.ts
import nodemailer from "nodemailer";
import { bearer } from "better-auth/plugins";
var transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  auth: {
    user: process.env.APP_USER,
    pass: process.env.APP_PASSWORD
  }
});
var auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql"
  }),
  plugins: [
    bearer()
  ],
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins: [
    "http://localhost:3000",
    "https://medigo1.vercel.app"
  ],
  cookie: {
    name: "better-auth",
    attributes: {
      // For localhost: use 'lax', for production: use 'none'
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      // For localhost: false, for production: true
      secure: process.env.NODE_ENV === "production"
    }
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "CUSTOMER",
        required: false
      },
      phone: {
        type: "string",
        required: false
      },
      address: {
        type: "string",
        required: false
      },
      isActive: {
        type: "boolean",
        defaultValue: true,
        required: false
      }
    }
  },
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    requireEmailVerification: false
  },
  emailVerification: {
    sendOnSignUp: false,
    autoSignInAfterVerification: false,
    sendVerificationEmail: async ({ user, url, token }, request) => {
      try {
        const verificationUrl = `${process.env.APP_URL}/verify-email?token=${token}`;
        const info = await transporter.sendMail({
          from: '"MediGo" <medigo.support@gmail.com>',
          to: user.email,
          subject: "Verify Your Email \u2714",
          html: `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verify Your Email - MediGo</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f7fa;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 10px; margin-top: 20px; box-shadow: 0 4px 8px rgba(0,0,0,0.05);">
        <!-- Header -->
        <tr>
            <td style="padding: 30px 40px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 10px 10px 0 0; text-align: center;">
                <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 600;">MediGo</h1>
                <p style="color: #e0e7ff; margin: 5px 0 0; font-size: 16px;">Your Trusted Online Medicine Shop</p>
            </td>
        </tr>
        
        <!-- Main Content -->
        <tr>
            <td style="padding: 40px;">
                <h2 style="color: #333333; margin: 0 0 20px; font-size: 24px;">Verify Your Email Address</h2>
                
                <p style="color: #666666; line-height: 1.6; margin: 0 0 15px;">Hello ${user.name},</p>
                
                <p style="color: #666666; line-height: 1.6; margin: 0 0 20px;">Thank you for signing up with <strong style="color: #667eea;">MediGo</strong>! To complete your registration and start exploring our wide range of medicines, please verify your email address by clicking the button below:</p>
                
                <!-- Verification Button -->
                <table cellpadding="0" cellspacing="0" style="margin: 30px 0;">
                    <tr>
                        <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 50px; text-align: center; box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);">
                            <a href="${verificationUrl}" style="display: inline-block; padding: 14px 40px; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 16px; letter-spacing: 0.5px;">Verify Email Address</a>
                        </td>
                    </tr>
                </table>
                
                <!-- Alternative Link -->
                <p style="color: #666666; line-height: 1.6; margin: 0 0 20px;">Or copy and paste this link into your browser:</p>
                <p style="background-color: #f8f9ff; padding: 15px; border-radius: 8px; border-left: 4px solid #667eea; word-break: break-all; margin: 0 0 20px;">
                    <a href="${verificationUrl}" style="color: #667eea; text-decoration: none; font-size: 14px;">${verificationUrl}</a>
                </p>
                
                <!-- Expiry Notice -->
                <div style="background-color: #fff3e0; padding: 15px; border-radius: 8px; border-left: 4px solid #ff9800; margin: 25px 0;">
                    <p style="color: #e65100; margin: 0; font-size: 14px;">
                        <strong>\u26A0\uFE0F Link Expires in 24 Hours</strong><br>
                        This verification link will expire in 24 hours for security reasons.
                    </p>
                </div>
                
                <!-- Alternative Instructions -->
                <p style="color: #666666; line-height: 1.6; margin: 20px 0 0;">If you didn't create an account with MediGo, you can safely ignore this email.</p>
            </td>
        </tr>
        
        <!-- Benefits Section -->
        <tr>
            <td style="padding: 0 40px 30px;">
                <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                        <td style="border-top: 1px solid #eaeef2; padding-top: 25px;">
                            <h3 style="color: #333333; margin: 0 0 20px; font-size: 18px; text-align: center;">What you can do with MediGo:</h3>
                            
                            <table width="100%" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td width="33%" style="text-align: center; padding: 10px;">
                                        <div style="background-color: #f0f4ff; width: 50px; height: 50px; line-height: 50px; border-radius: 50%; margin: 0 auto 10px; font-size: 24px;">\u{1F48A}</div>
                                        <p style="color: #666666; margin: 0; font-size: 14px;">Browse Medicines</p>
                                    </td>
                                    <td width="33%" style="text-align: center; padding: 10px;">
                                        <div style="background-color: #f0f4ff; width: 50px; height: 50px; line-height: 50px; border-radius: 50%; margin: 0 auto 10px; font-size: 24px;">\u{1F69A}</div>
                                        <p style="color: #666666; margin: 0; font-size: 14px;">Fast Delivery</p>
                                    </td>
                                    <td width="33%" style="text-align: center; padding: 10px;">
                                        <div style="background-color: #f0f4ff; width: 50px; height: 50px; line-height: 50px; border-radius: 50%; margin: 0 auto 10px; font-size: 24px;">\u{1F4B0}</div>
                                        <p style="color: #666666; margin: 0; font-size: 14px;">Best Prices</p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
        
        <!-- Footer -->
        <tr>
            <td style="background-color: #2d3748; padding: 30px 40px; border-radius: 0 0 10px 10px;">
                <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                        <td style="text-align: center;">
                            <p style="color: #a0aec0; margin: 0 0 10px; font-size: 14px;">\xA9 2026 MediGo. All rights reserved.</p>
                            <p style="color: #a0aec0; margin: 0 0 15px; font-size: 14px;">123 Health Street, Wellness City, HC 12345</p>
                            
                            <!-- Social Links -->
                            <table cellpadding="0" cellspacing="0" style="margin: 0 auto 20px;">
                                <tr>
                                    <td style="padding: 0 8px;">
                                        <a href="#" style="color: #a0aec0; text-decoration: none; font-size: 14px;">Facebook</a>
                                    </td>
                                    <td style="padding: 0 8px;">
                                        <a href="#" style="color: #a0aec0; text-decoration: none; font-size: 14px;">Twitter</a>
                                    </td>
                                    <td style="padding: 0 8px;">
                                        <a href="#" style="color: #a0aec0; text-decoration: none; font-size: 14px;">Instagram</a>
                                    </td>
                                </tr>
                            </table>
                            
                            <p style="color: #718096; margin: 0; font-size: 12px;">This email was sent to {{email}}. If you didn't create an account, please ignore this email.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`
        });
      } catch (error) {
        console.error(error);
        throw error;
      }
    }
  },
  socialProviders: {
    google: {
      prompt: "select_account consent",
      accessType: "offline",
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET
    }
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60
      // 5 minutes
    }
  },
  advanced: {
    cookiePrefix: "better-auth",
    useSecureCookies: process.env.NODE_ENV === "production",
    crossSubDomainCookies: {
      enabled: false
    },
    disableCSRFCheck: true
  }
});

export {
  prismaNamespace_exports,
  Role,
  OrderStatus,
  prisma,
  auth
};
