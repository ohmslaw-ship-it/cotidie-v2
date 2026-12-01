/** Distinct realistic tasks for sample data — no duplicate titles per day. */
export const LIFE_TASKS: string[] = [
  'Lunch with Aai & Baba',
  'Walk at Pashan lake',
  'Read — Inspired ch. 7–8',
  'Pay Airtel fibre bill',
  'Rewrite case study intro',
  'Water plants on the balcony',
  'Call Darshan — plugin feedback',
  'Weekly review — wins & drains',
  'Pick up mangoes from Mandai',
  'Sort photos for family album',
  'Vacuum living room',
  'Order groceries — Zepto',
  'Review Cotidie journal layout',
  'Return library book — Fergusson',
  'Plan Sunday lunch menu',
  'Text Rohan about trek',
  'Back up laptop to SSD',
  'Draft thank-you note to Aditi',
  'Pick up dry cleaning',
  'Book movie tickets — Audi',
  'Organise desk drawers',
  'Prep daliya for breakfast',
  'Call plumber — leaky tap',
  'Listen to Lenny podcast ep. 112',
  'Update reading queue in Notion',
  'Sort laundry before 10am',
  'Renew Spotify family plan',
  'Write birthday card for Aai',
  'Schedule dentist — follow up',
  'Patch test new moisturiser',
  'Tidy downloads folder',
  'Print boarding pass backup',
  'Meal plan for next three days',
  'Change bedsheets',
  'Fix squeaky chair hinge',
  'Copy PAN card scan to vault',
  'Label spice jars',
  'Chop onions for dinner base',
  'Review bank statement Nov',
];

export const JOBS_TASKS: string[] = [
  'Send Razorpay APM application',
  'Mock PM interview · Aditi',
  'Call Rohan re: CRED',
  'Swiggy take-home: metrics',
  'Update portfolio hero',
  'Groww — round 2 prep',
  'Reply to Zepto recruiter',
  'Refine Razorpay cover letter',
  'LinkedIn headline refresh',
  'Practice estimation — rides Pune',
  'Heptabase case study bullets',
  'Portfolio analytics snippet',
  'Reply to Meesho rejection feedback',
  'Shortlist roles — Bangalore remote',
  'Prepare salary negotiation notes',
  'Update resume PDF export',
  'Draft product sense story — Razorpay',
  'Screen recording — Cotidie demo',
  'Schedule mock with Darshan',
  'Research Razorpay APM team',
  'Outline take-home structure',
  'Collect metrics for Swiggy doc',
  'Email Kunal follow-up',
  'Polish case study visuals',
  'Add testimonials to portfolio',
  'Review JD — PhonePe APM',
  'Cold DM template refresh',
  'Compile interview question bank',
  'Record Loom for portfolio hero',
  'Ship Vercel preview link',
  'Tag portfolio projects',
  'Write README for Cotidie repo',
  'CheckpointGroww behavioural Qs',
  'Print mock interview notes',
  'Prepare “why Razorpay” answer',
  'Update Cotidie changelog',
  'Archive old resume versions',
  'Summarise Inspired ch. 8',
  'Set up calendar blocks for apps',
  'Research CRED checkout flow',
];

export const BODY_TASKS: string[] = [
  'Push day — bench, OHP, dips',
  'Walk 8k steps',
  'Sleep by 12:30',
  'Meal prep — paneer bhurji',
  'Book dentist — Baner clinic',
  'Leg day — Gold’s 07:00',
  'Hydration — 3 L water',
  'Stretch session — 15 min',
  'Foam roll after gym',
  'Track macros in spreadsheet',
  'Buy protein — refill',
  'Sauna 10 min post-lift',
  'Morning walk — no phone',
  'Incline walk — 12 min',
  'Yoga — hips & ankles',
  'Salt bath for recovery',
  'Meal prep — overnight oats',
  'Weigh-in — Sunday AM',
  'Book physio — knee check',
  'Swim laps — 20 min',
  'Cycling — Khadakwasla loop',
  'Core circuit — 10 min',
  'Pack gym bag tonight',
  'Wash shaker bottles',
  'Replace running shoes insoles',
  'Donate old gym tee',
  'Schedule deload week',
  'Try new pre-workout dose',
  'Log creatine timing',
  'Plan protein-heavy lunch',
  'Sunscreen before walk',
  'Track resting heart rate',
  'Mobility — wrist & shoulder',
  'Cold shower — 60 seconds',
  'Buy bananas post-workout',
  'Skip dessert tonight',
  'Bedtime magnesium',
  'Blackout curtains check',
  'No caffeine after 4pm',
];

export function dayTasksForSpace(
  pool: string[],
  dayKey: string,
  count: number,
  seedIndex: number,
): string[] {
  const h = hashString(dayKey);
  const picks: string[] = [];
  const used = new Set<string>();
  for (let i = 0; i < count; i++) {
    const idx = (h + seedIndex + i * 7) % pool.length;
    let title = pool[idx]!;
    let step = 0;
    while (used.has(title) && step < pool.length) {
      const alt = pool[(idx + step + 1) % pool.length]!;
      title = alt;
      step += 1;
    }
    if (used.has(title)) continue;
    used.add(title);
    picks.push(title);
  }
  return picks;
}

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}