# morsel

A personal food and nutrient tracking app. Log meals in plain language, get a full macro and micronutrient breakdown powered by Claude AI, track GI issues and supplements, and get insights into patterns, gaps, and correlations over time.

## Features

- **Natural language meal logging** — type or paste speech-to-text ("2 scrambled eggs with toast and OJ") and get an instant nutrient breakdown
- **Full macro & micronutrient analysis** — calories, protein, carbs, fat, fiber, and 10+ micronutrients per meal and per food item
- **Persistent cloud log** — all meals, supplements, GI events, and weight logs stored in Supabase
- **Smart insights** — detects nutrient gaps, calorie anomalies, and goal progress on demand
- **GI event tracking** — log symptoms and severity; the app correlates foods eaten before events to flag likely triggers
- **Supplement logging** — track name, dose, and timing alongside meals
- **Goal-aware analysis** — set your goal (muscle gain, weight loss, balance, or just monitor) and get relevant protein/calorie guidance
- **Email digests** — weekly or monthly nutrition summaries sent via Resend
- **Swappable nutrient provider** — currently uses Claude for estimates; architected to swap in USDA FoodData Central or Nutritionix without touching app logic

## Stack

- [Next.js 15](https://nextjs.org) (App Router, TypeScript)
- [Supabase](https://supabase.com) — PostgreSQL, Auth (magic link), Row Level Security
- [Anthropic Claude](https://anthropic.com) — food parsing and nutrient estimation
- [Resend](https://resend.com) — email digests
- [Tailwind CSS](https://tailwindcss.com)

## Getting started

### 1. Clone and install

```bash
git clone https://github.com/guytsror/morsel.git
cd morsel
npm install
```

### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Run the migration in `supabase/migrations/001_initial.sql` via the Supabase SQL editor
3. Copy your project URL and anon key from **Project Settings → API**

### 3. Set up environment variables

```bash
cp .env.local.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
ANTHROPIC_API_KEY=your_anthropic_api_key
RESEND_API_KEY=your_resend_api_key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**Get your keys:**
- Supabase: Project Settings → API
- Anthropic: [console.anthropic.com](https://console.anthropic.com)
- Resend: [resend.com](https://resend.com) (free tier covers personal use)

### 4. Configure Supabase Auth

In your Supabase project, go to **Authentication → URL Configuration** and add:
- Site URL: `http://localhost:3000`
- Redirect URLs: `http://localhost:3000/dashboard`

### 5. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with your email.

## Project structure

```
src/
├── app/
│   ├── (auth)/login/          # Magic link login page
│   ├── (app)/                 # Protected app shell + nav
│   │   ├── dashboard/         # Today's summary + insights preview
│   │   ├── log/               # Meal input and nutrient breakdown
│   │   ├── insights/          # All insights, run analysis
│   │   ├── gi/                # GI event logging
│   │   ├── supplements/       # Supplement logging
│   │   └── profile/           # Goals, weight, email digest
│   └── api/                   # API routes
├── lib/
│   ├── supabase/              # Client, server, middleware, types
│   ├── nutrient/              # NutrientProvider interface + Claude implementation
│   ├── analysis/              # Insight generation, GI correlation logic
│   └── email/                 # Resend digest template
└── supabase/migrations/       # Database schema
```

## Swapping the nutrient provider

The nutrient layer is abstracted behind a `NutrientProvider` interface in `src/lib/nutrient/types.ts`. To switch to a different data source:

1. Create a new file e.g. `src/lib/nutrient/usda-provider.ts` implementing the `NutrientProvider` interface
2. Update the single line in `src/lib/nutrient/service.ts`

No other code needs to change.

## Deployment

Deploy to [Vercel](https://vercel.com) by connecting the GitHub repo. Add all environment variables in the Vercel dashboard, and update:
- `NEXT_PUBLIC_APP_URL` to your production URL
- Supabase Auth redirect URLs to include your production domain
