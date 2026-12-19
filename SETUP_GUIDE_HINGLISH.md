# Digital Marketing — Complete Setup Guide (Simple Hinglish)

> **Black Premium Version (19 Dec 2026):** Puri website + admin panel ab black + gold premium theme me hai, smooth motion animation, hero text animation, rotating service word, scroll par card reveal aur price count-up ke saath. Contact ab sirf Gmail hai (owner ka number website me kahin nahi hai), aur order ki detail Gmail par bhejne ka system Step 7 me hai.
> Agar Supabase pehle hi purani file se setup kar chuke ho, to admin panel ke color settings me Background `#050507`, Navy `#11131A`, Gold `#D4AF37` karke Save & Publish kar do, warna purana safed rang dikhega.

Ye folder aapki puri chalne wali website + Owner Admin Panel + Supabase Backend Security files ka complete package hai.

---

## Step 1: Free Supabase Account aur Database Banayein (5 Minute)

1. Browser me [https://supabase.com](https://supabase.com) kholein aur **Start your project** par click karke free account banayein.
2. **New Project** banayein:
   - Project Name: `digital-marketing`
   - Region: **Mumbai (ap-south-1)** chunein (India me fast chalega)
   - Strong Database Password set karein aur save karke rakhein.
3. Project ready hone ke baad left menu me **SQL Editor** -> **New query** kholein.
4. Is folder ke `supabase/setup.sql` file ka **pura code copy karke paste karein** aur **Run** dabayein.
   - Isse aapke saare tables, Row Level Security (public read-only, owner write-only), spam-protected order form, brute-force login lock, aur 2MB image upload rules automatic set ho jayenge.

---

## Step 2: Apna Sirf EK Owner Account aur Strong Password Banayein

1. Supabase me left menu me **Authentication** -> **Providers** -> **Email** kholein:
   - **Confirm email** ON rakhein.
   - **Allow new users to sign up** ko **OFF (Band)** kar dein! (Isse koi bhi bahar ka vyakti naya account nahi bana sakta.)
2. Ab **Authentication** -> **Users** -> **Add user** -> **Create new user** par click karein:
   - Apna **Owner Email** daalein (jaise `yourname@gmail.com`).
   - Ek **Strong Password** daalein (kam se kam 12 characters: bade-chhote akshar, number aur symbol, jaise `Gopal@Studio#2026!`).
   - **Auto Confirm User** tick karein aur **Create user** dabayein.
3. Ab wapas **SQL Editor** me jaakar niche wali 2 line chalayein (apna email badal kar):

```sql
INSERT INTO public.admin_users (user_id, email)
SELECT id, email FROM auth.users WHERE email = 'YOUR_OWNER_EMAIL@gmail.com';
```

Bas! Ab server par confirm ho gaya ki **sirf aapka email hi owner hai**.

---

## Step 3: Website ko Supabase se Connect Karein

1. Supabase me **Project Settings (gear icon)** -> **API** kholein.
2. Wahan se 2 cheezein copy karein:
   - **Project URL** (jaise `https://abcdefgh.supabase.co`)
   - **anon public** key (kabhi bhi `service_role` key mat daalna!)
3. Is folder me `js/config.js` file kholein aur dono values paste karke save kar dein:
   ```js
   window.GDS_CONFIG = {
     SUPABASE_URL: "https://YOUR_PROJECT_ID.supabase.co",
     SUPABASE_ANON_KEY: "YOUR_SUPABASE_ANON_KEY"
   };
   ```

---

## Step 4: Website Online (Live) Kaise Karein (Free Hosting — Netlify)

1. [https://app.netlify.com](https://app.netlify.com) par free account banayein.
2. Dashboard par **Add new site** -> **Deploy manually** par click karein.
3. Pura `digital-marketing` folder drag-and-drop kar dein.
4. 10 second me aapki live website URL mil jayegi (jaise `https://digitalmarketing.netlify.app`).
   - **Public Website:** `https://aapki-site.netlify.app/`
   - **Owner Admin Panel:** `https://aapki-site.netlify.app/admin` (Ye link public website par kahin nahi dikhega.)

*(Tip: Aap apna custom domain jaise `digitalmarketing.in` bhi Netlify me free SSL ke saath jod sakte hain.)*

---

## Step 5: 2-Step Verification (Mobile OTP / Authenticator) Chalu Karein

1. Apne phone me **Google Authenticator** app install karein.
2. Browser me `https://aapki-site.netlify.app/admin` kholein aur apna email + password daal kar login karein.
3. Left/Top menu me **2-Step Security (2FA)** tab par click karein.
4. **2-Step Verification Chalu Karein** dabayein -> QR code scan karein -> 6-digit code daal kar Confirm karein.
5. Agli baar se login par password ke saath mobile Authenticator ka 6-digit OTP bhi maanga jayega.

---

## Step 6: Baad me Price, Photo, Offer ya Orders Kaise Badlein?

1. Apne phone ya laptop me `/admin` kholein aur login karein.
2. **Price badalne ke liye:** `Price Plans` tab me jaayein -> kisi bhi plan ka naam, price ya features badlein.
3. **Photo badalne ke liye:** `Brand, Colors & Offer` (logo), `Hero Section` (hero photo), ya `Demos & Photos` me jaakar nayi photo choose karein (JPG/PNG/WEBP, max 2MB).
4. **Galti check karne ke liye:** Upar **Preview Dekho** button dabayein (Mobile aur Desktop dono view dikhenge).
5. **Live karne ke liye:** **Save & Publish Live** dabayein — 1 second me public website update ho jayegi!
6. **Orders dekhne ke liye:** `Orders` tab me har customer ka naam, mobile, service, package aur status (`Naya / Baat ho gayi / Kaam ho gaya`) milega.
7. **Backup ke liye:** `Backup & Restore` tab me jaakar **Database Backup Save Karein** ya `.json` file download karke rakh lein.

---

## Step 7: Order ki Detail Gmail par Aaye — Email Notification Setup

Website par owner ka koi phone/WhatsApp number nahi hai. Contact sirf Gmail hai: **gopalsolanki769897@gmail.com**
Client order karega to order admin panel me save hoga, aur neeche wala setup pura karne ke baad uski puri detail isi Gmail par email bhi aayegi. Setup pura hue bina website live mat karo, warna email notification nahi jayegi (order sirf admin panel me dikhega, aur customer ke phone par email app khulega).

1. [resend.com](https://resend.com) par **usi Gmail se** free account banao aur ek **API Key** banao. API key kisi ko chat me mat bhejo.
2. Supabase Dashboard me **Edge Functions** -> **Create function** -> naam `order-email` rakho, aur is folder ki `supabase/functions/order-email/index.ts` file ka pura code paste karke **Deploy** karo.
3. **Edge Functions -> Secrets** me ye 3 secret add karo:
   - `RESEND_API_KEY` — Resend wali API key
   - `OWNER_EMAIL` — `gopalsolanki769897@gmail.com`
   - `WEBHOOK_SECRET` — apna banaya hua lamba random password jaisa secret (kahin save karke rakho)
4. Supabase me **Database -> Webhooks -> Create webhook**:
   - Table: `orders`, Event: **INSERT**
   - Type: **Supabase Edge Functions**, Function: `order-email`
   - HTTP Header add karo: `x-webhook-secret` = wahi secret jo upar dala tha
5. Website se ek test order karke check karo — Gmail me "New Order" wala email aana chahiye. Spam folder bhi dekh lena.
6. Baad me apna domain ho to Resend me domain verify karke `FROM_EMAIL` secret add kar sakte ho, taaki email apne domain se jaye.

### Agar Supabase pehle hi purani file se setup ho chuka hai

SQL Editor me ye chalao (purana number wala column hat jayega):

```sql
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS contact_email TEXT NOT NULL DEFAULT 'gopalsolanki769897@gmail.com';
ALTER TABLE public.site_settings DROP COLUMN IF EXISTS whatsapp_number;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_email TEXT DEFAULT '';
```

Phir `supabase/setup.sql` dobara run karo taaki naya `submit_order` function ban jaye.
