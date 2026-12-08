import { db, ensureDbReady } from "./index";
import {
  attendanceAuditLog,
  attendanceEntries,
  budgetProfiles,
  careerProfiles,
  categoryLimits,
  categoryRules,
  consentRecords,
  expenses,
  internshipListings,
  listingReports,
  locationSignals,
  mockInterviews,
  resumeAnalyses,
  savingsGoals,
  splitExpenses,
  splitGroups,
  splitMembers,
  splitSettlements,
  splitShares,
  studentSettings,
  subjects,
  timetableSlots,
} from "./schema.sqlite";

const DEMO_LISTINGS = [
  {
    title: "Data Analytics Intern",
    company: "Vile Parle FinTech Labs (Demo)",
    companyDomain: "vpfintech-demo.in",
    contactEmail: "careers@vpfintech-demo.in",
    location: "Mumbai (Hybrid)",
    stipendInr: 15000,
    stipendLabel: "₹15,000 / month",
    requiresFee: false,
    skills: ["Python", "SQL", "Pandas", "Excel"],
    description: "Work with our analytics team on cohort dashboards and SQL reporting.",
    riskFlags: [],
  },
  {
    title: "ML Engineering Intern",
    company: "Andheri HealthAI (Demo)",
    companyDomain: "andherihealth-demo.in",
    contactEmail: "talent@andherihealth-demo.in",
    location: "Andheri East, Mumbai",
    stipendInr: 18000,
    stipendLabel: "₹18,000 / month",
    requiresFee: false,
    skills: ["Python", "Scikit-learn", "FastAPI", "Git"],
    description: "Build lightweight text classification pipelines for triage notes.",
    riskFlags: [],
  },
  {
    title: "Guaranteed MNC Placement Intern",
    company: "Apex Global Careers (Demo)",
    companyDomain: "apexglobal-demo.com",
    contactEmail: "hr.apexcareers99@gmail.com",
    location: "Remote",
    stipendInr: 85000,
    stipendLabel: "₹85,000 / month",
    requiresFee: true,
    skills: ["MS Office", "Communication"],
    description: "Pay ₹1,499 registration & laptop security fee for guaranteed ₹85k stipend.",
    riskFlags: [
      "Asks for upfront registration/security fee",
      "Uses free email domain (@gmail.com) instead of company domain",
      "Unrealistic fresher stipend claim (₹85,000/month) with 'guaranteed' promise",
    ],
  },
  {
    title: "Frontend React Intern",
    company: "Bandra StudioWorks (Demo)",
    companyDomain: "studioworks-demo.in",
    contactEmail: "jobs@studioworks-demo.in",
    location: "Bandra West, Mumbai",
    stipendInr: 14000,
    stipendLabel: "₹14,000 / month",
    requiresFee: false,
    skills: ["React", "TypeScript", "Tailwind CSS", "Next.js"],
    description: "Build accessible responsive UI components for local D2C brands.",
    riskFlags: [],
  },
  {
    title: "Business Analyst Intern",
    company: "Juhu Retail Insights (Demo)",
    companyDomain: "juhuretail-demo.in",
    contactEmail: "hiring@juhuretail-demo.in",
    location: "Mumbai (On-site)",
    stipendInr: 12000,
    stipendLabel: "₹12,000 / month",
    requiresFee: false,
    skills: ["Excel", "SQL", "Power BI", "Statistics"],
    description: "Analyze weekly store SKU sell-through and prepare category decks.",
    riskFlags: [],
  },
  {
    title: "Crypto & AI Instant Income Intern",
    company: "Unknown Venture (Demo)",
    companyDomain: "",
    contactEmail: "fastmoney.interns@yahoo.com",
    location: "Work from phone",
    stipendInr: 65000,
    stipendLabel: "₹65,000 / month",
    requiresFee: true,
    skills: ["Telegram", "Social Media"],
    description: "No interview needed. Deposit ₹999 activation fee to unlock daily tasks.",
    riskFlags: [
      "Asks for upfront activation fee",
      "Missing company website / domain information",
      "Uses free email domain (@yahoo.com)",
      "Unrealistic pay claim with no-interview promise",
    ],
  },
  {
    title: "Python Backend Intern",
    company: "Powai CloudStack (Demo)",
    companyDomain: "powaicloud-demo.io",
    contactEmail: "eng-hiring@powaicloud-demo.io",
    location: "Powai, Mumbai",
    stipendInr: 20000,
    stipendLabel: "₹20,000 / month",
    requiresFee: false,
    skills: ["Python", "FastAPI", "PostgreSQL", "Docker"],
    description: "Assist with REST endpoints, pytest suites, and OpenAPI schemas.",
    riskFlags: [],
  },
  {
    title: "Product Design Intern",
    company: "Lower Parel Craft (Demo)",
    companyDomain: "lpcraft-demo.in",
    contactEmail: "design@lpcraft-demo.in",
    location: "Lower Parel, Mumbai",
    stipendInr: 12000,
    stipendLabel: "₹12,000 / month",
    requiresFee: false,
    skills: ["Figma", "UI Design", "User Research"],
    description: "Create mobile-first wireframes and conduct usability walkthroughs.",
    riskFlags: [],
  },
  {
    title: "Campus Marketing Ambassador",
    company: "QuickCert Academy (Demo)",
    companyDomain: "quickcert-demo.in",
    contactEmail: "recruit@partner-mailer.gmail.com",
    location: "NM College Campus",
    stipendInr: 10000,
    stipendLabel: "₹10,000 / month",
    requiresFee: true,
    skills: ["Marketing", "Canva", "Communication"],
    description: "Mandatory ₹750 kit purchase required before onboarding.",
    riskFlags: [
      "Requires mandatory kit purchase / fee",
      "Contact email domain does not match stated company domain",
    ],
  },
  {
    title: "SQL & BI Intern",
    company: "Dadar Logistics Tech (Demo)",
    companyDomain: "dadarlogistics-demo.in",
    contactEmail: "hr@dadarlogistics-demo.in",
    location: "Mumbai (Hybrid)",
    stipendInr: 13500,
    stipendLabel: "₹13,500 / month",
    requiresFee: false,
    skills: ["SQL", "Python", "Data Visualization"],
    description: "Build delivery SLA trackers and clean fleet telemetry CSVs.",
    riskFlags: [],
  },
  {
    title: "QA Automation Intern",
    company: "Malad SaaS Works (Demo)",
    companyDomain: "maladsaas-demo.com",
    contactEmail: "qa@maladsaas-demo.com",
    location: "Malad West, Mumbai",
    stipendInr: 11000,
    stipendLabel: "₹11,000 / month",
    requiresFee: false,
    skills: ["Playwright", "TypeScript", "Git"],
    description: "Write end-to-end browser checks for checkout and onboarding flows.",
    riskFlags: [],
  },
  {
    title: "AI Research Assistant (Part-Time)",
    company: "SVKM Innovation Cell (Demo)",
    companyDomain: "svkm-cell-demo.edu.in",
    contactEmail: "cell@svkm-cell-demo.edu.in",
    location: "Vile Parle West, Mumbai",
    stipendInr: 8000,
    stipendLabel: "₹8,000 / month",
    requiresFee: false,
    skills: ["Python", "Statistics", "LaTeX", "NLP"],
    description: "Support faculty-led applied NLP experiments on campus datasets.",
    riskFlags: [],
  },
  {
    title: "FinTech Operations Intern",
    company: "BKC LedgerPay (Demo)",
    companyDomain: "ledgerpay-demo.in",
    contactEmail: "ops@ledgerpay-demo.in",
    location: "BKC, Mumbai",
    stipendInr: 16000,
    stipendLabel: "₹16,000 / month",
    requiresFee: false,
    skills: ["Excel", "SQL", "Communication"],
    description: "Reconcile merchant settlement reports and support UPI dispute ops.",
    riskFlags: [],
  },
  {
    title: "Remote Data Entry & Training Intern",
    company: "Starline Solutions (Demo)",
    companyDomain: "starline-demo.co.in",
    contactEmail: "starline.hr.mumbai@gmail.com",
    location: "Remote",
    stipendInr: 45000,
    stipendLabel: "₹45,000 / month",
    requiresFee: false,
    skills: ["Typing", "Excel"],
    description: "Earn ₹45,000/month part-time from home. Zero experience required.",
    riskFlags: [
      "Uses free email domain (@gmail.com) instead of company domain",
      "Unrealistic stipend for entry-level data entry",
    ],
  },
  {
    title: "Growth & Content Analytics Intern",
    company: "Worli MediaPulse (Demo)",
    companyDomain: "mediapulse-demo.in",
    contactEmail: "careers@mediapulse-demo.in",
    location: "Worli, Mumbai",
    stipendInr: 12500,
    stipendLabel: "₹12,500 / month",
    requiresFee: false,
    skills: ["Python", "Google Analytics", "SQL"],
    description: "Track campaign attribution and build weekly retention summaries.",
    riskFlags: [],
  },
  {
    title: "Full-Stack Next.js Intern",
    company: "Goregaon BuildLabs (Demo)",
    companyDomain: "buildlabs-demo.in",
    contactEmail: "tech@buildlabs-demo.in",
    location: "Goregaon East, Mumbai",
    stipendInr: 17000,
    stipendLabel: "₹17,000 / month",
    requiresFee: false,
    skills: ["Next.js", "TypeScript", "PostgreSQL", "Tailwind CSS"],
    description: "Ship internal admin tools and customer onboarding portals.",
    riskFlags: [],
  },
  {
    title: "Quantitative Research Intern",
    company: "Nariman Point Alpha (Demo)",
    companyDomain: "npalpha-demo.in",
    contactEmail: "quant@npalpha-demo.in",
    location: "Nariman Point, Mumbai",
    stipendInr: 22000,
    stipendLabel: "₹22,000 / month",
    requiresFee: false,
    skills: ["Python", "Statistics", "Linear Algebra", "Pandas"],
    description: "Backtest factor models on historical NSE equity series.",
    riskFlags: [],
  },
  {
    title: "Cloud & DevOps Intern",
    company: "Thane InfraGrid (Demo)",
    companyDomain: "infragrid-demo.in",
    contactEmail: "devops@infragrid-demo.in",
    location: "Thane (Hybrid)",
    stipendInr: 14000,
    stipendLabel: "₹14,000 / month",
    requiresFee: false,
    skills: ["Docker", "Linux", "GitHub Actions"],
    description: "Maintain CI workflows and container health checks.",
    riskFlags: [],
  },
  {
    title: "Paid Certificate + Internship Program",
    company: "NextGen TechTrain (Demo)",
    companyDomain: "nextgentrain-demo.com",
    contactEmail: "admissions@nextgentrain-demo.com",
    location: "Remote",
    stipendInr: 0,
    stipendLabel: "Unpaid (₹2,500 training fee)",
    requiresFee: true,
    skills: ["Python", "Machine Learning"],
    description: "1-month project program; candidates pay ₹2,500 for certificate issuance.",
    riskFlags: ["Charges candidates a ₹2,500 training/certificate fee"],
  },
  {
    title: "NLP & Prompt Evaluation Intern",
    company: "Santacruz LexiAI (Demo)",
    companyDomain: "lexiai-demo.in",
    contactEmail: "team@lexiai-demo.in",
    location: "Santacruz East, Mumbai",
    stipendInr: 16500,
    stipendLabel: "₹16,500 / month",
    requiresFee: false,
    skills: ["Python", "NLP", "JSON", "Evaluation"],
    description: "Create evaluation rubrics and golden test sets for document extraction.",
    riskFlags: [],
  },
  {
    title: "E-Commerce Pricing Analyst Intern",
    company: "Chembur CartIQ (Demo)",
    companyDomain: "cartiq-demo.in",
    contactEmail: "hiring@cartiq-demo.in",
    location: "Mumbai (Hybrid)",
    stipendInr: 13000,
    stipendLabel: "₹13,000 / month",
    requiresFee: false,
    skills: ["Python", "Excel", "Statistics"],
    description: "Monitor competitor catalog pricing and margin bands.",
    riskFlags: [],
  },
  {
    title: "Mobile PWA Intern",
    company: "Dadar SwiftWeb (Demo)",
    companyDomain: "swiftweb-demo.in",
    contactEmail: "jobs@swiftweb-demo.in",
    location: "Dadar, Mumbai",
    stipendInr: 15000,
    stipendLabel: "₹15,000 / month",
    requiresFee: false,
    skills: ["React", "TypeScript", "PWA", "Tailwind CSS"],
    description: "Optimize mobile web vitals and offline caching for field apps.",
    riskFlags: [],
  },
  {
    title: "Cybersecurity & Compliance Intern",
    company: "Fort RiskGuard (Demo)",
    companyDomain: "riskguard-demo.in",
    contactEmail: "sec@riskguard-demo.in",
    location: "Fort, Mumbai",
    stipendInr: 15500,
    stipendLabel: "₹15,500 / month",
    requiresFee: false,
    skills: ["Linux", "Networking", "Python", "OWASP"],
    description: "Assist with dependency audits and OWASP checklist reviews.",
    riskFlags: [],
  },
  {
    title: "Corporate HR & Talent Sourcing Intern",
    company: "BlueWave Consulting (Demo)",
    companyDomain: "bluewave-demo.in",
    contactEmail: "talent@unrelated-agency.org",
    location: "Andheri West, Mumbai",
    stipendInr: 11000,
    stipendLabel: "₹11,000 / month",
    requiresFee: false,
    skills: ["Communication", "Excel", "LinkedIn"],
    description: "Screen campus resumes and coordinate interview slots.",
    riskFlags: ["Contact email domain (@unrelated-agency.org) does not match company domain"],
  },
  {
    title: "Data Engineering Intern",
    company: "Vashi StreamFlow (Demo)",
    companyDomain: "streamflow-demo.in",
    contactEmail: "data@streamflow-demo.in",
    location: "Navi Mumbai (Hybrid)",
    stipendInr: 18500,
    stipendLabel: "₹18,500 / month",
    requiresFee: false,
    skills: ["Python", "SQL", "ETL", "Pandas"],
    description: "Maintain nightly CSV/Parquet ingestion scripts and data quality checks.",
    riskFlags: [],
  },
  {
    title: "Sustainability Data Intern",
    company: "Colaba GreenMetrics (Demo)",
    companyDomain: "greenmetrics-demo.in",
    contactEmail: "hello@greenmetrics-demo.in",
    location: "Colaba, Mumbai",
    stipendInr: 12000,
    stipendLabel: "₹12,000 / month",
    requiresFee: false,
    skills: ["Python", "Excel", "Statistics"],
    description: "Clean campus energy audit datasets and produce summary charts.",
    riskFlags: [],
  },
];

export async function resetAllData(): Promise<void> {
  await ensureDbReady();
  await db.delete(attendanceAuditLog);
  await db.delete(attendanceEntries);
  await db.delete(locationSignals);
  await db.delete(timetableSlots);
  await db.delete(subjects);
  await db.delete(studentSettings);

  await db.delete(splitSettlements);
  await db.delete(splitShares);
  await db.delete(splitExpenses);
  await db.delete(splitMembers);
  await db.delete(splitGroups);
  await db.delete(expenses);
  await db.delete(savingsGoals);
  await db.delete(categoryRules);
  await db.delete(categoryLimits);
  await db.delete(budgetProfiles);

  await db.delete(listingReports);
  await db.delete(internshipListings);
  await db.delete(mockInterviews);
  await db.delete(resumeAnalyses);
  await db.delete(careerProfiles);

  await db.delete(consentRecords);
}

let seedPromise: Promise<{ seeded: boolean }> | null = null;

export async function seedDemoData(force = false): Promise<{ seeded: boolean }> {
  if (seedPromise) {
    const res = await seedPromise;
    if (!force) return res;
  }

  seedPromise = runSeedDemoData(force).finally(() => {
    seedPromise = null;
  });
  return seedPromise;
}

async function runSeedDemoData(force = false): Promise<{ seeded: boolean }> {
  await ensureDbReady();

  const [existingSubjects, existingSettings] = await Promise.all([
    db.select().from(subjects),
    db.select().from(studentSettings),
  ]);
  if ((existingSubjects.length > 0 || existingSettings.length > 0) && !force) {
    return { seeded: false };
  }

  if (force) {
    await resetAllData();
  }

  const nowIso = new Date().toISOString();
  const todayStr = nowIso.slice(0, 10);
  const monthKey = nowIso.slice(0, 7);

  // Domain A: Student settings, 5 NM College subjects, timetable slots, and 3 pending suggested entries
  await db.insert(studentSettings).values({
    id: 1,
    studentName: "Tanish Sharma (Demo)",
    collegeName: "NM College & SVKM Campus, Vile Parle, Mumbai",
    branch: "B.Sc. AI & Data Analytics",
    semester: "Semester VI (TY)",
    attendanceThreshold: 75,
    campusLat: 19.1032,
    campusLng: 72.8369,
    campusRadiusMeters: 250,
    simulateCampusPresence: false,
    demoDayOffset: 0,
    notifyAttendanceRisk: true,
    notifyEodReview: true,
    notifyBudgetNudges: true,
    notifySplitReminders: true,
  });

  const insertedSubjects = await db
    .insert(subjects)
    .values([
      {
        code: "AID301",
        name: "Machine Learning",
        faculty: "Prof. Deshmukh",
        initialConducted: 40,
        initialAttended: 36,
        isDemo: true,
      },
      {
        code: "AID302",
        name: "Database Systems",
        faculty: "Prof. Kulkarni",
        initialConducted: 36,
        initialAttended: 28,
        isDemo: true,
      },
      {
        code: "AID303",
        name: "Econometrics & Stats",
        faculty: "Dr. Nair",
        initialConducted: 38,
        initialAttended: 27,
        isDemo: true,
      },
      {
        code: "AID304",
        name: "Python for Data Science",
        faculty: "Prof. Shah",
        initialConducted: 32,
        initialAttended: 29,
        isDemo: true,
      },
      {
        code: "AID305",
        name: "Linear Algebra",
        faculty: "Prof. Iyer",
        initialConducted: 30,
        initialAttended: 23,
        isDemo: true,
      },
    ])
    .returning();

  const slotRows = await db
    .insert(timetableSlots)
    .values([
      { subjectId: insertedSubjects[0].id, weekday: 1, startTime: "08:30", endTime: "09:30", room: "CR-402" },
      { subjectId: insertedSubjects[1].id, weekday: 1, startTime: "09:30", endTime: "10:30", room: "Lab-2" },
      { subjectId: insertedSubjects[2].id, weekday: 1, startTime: "10:45", endTime: "11:45", room: "CR-305" },
      { subjectId: insertedSubjects[3].id, weekday: 2, startTime: "08:30", endTime: "09:30", room: "Lab-1" },
      { subjectId: insertedSubjects[4].id, weekday: 2, startTime: "09:30", endTime: "10:30", room: "CR-401" },
      { subjectId: insertedSubjects[0].id, weekday: 3, startTime: "08:30", endTime: "09:30", room: "CR-402" },
      { subjectId: insertedSubjects[2].id, weekday: 3, startTime: "10:45", endTime: "11:45", room: "CR-305" },
      { subjectId: insertedSubjects[1].id, weekday: 4, startTime: "09:30", endTime: "10:30", room: "Lab-2" },
      { subjectId: insertedSubjects[3].id, weekday: 4, startTime: "10:45", endTime: "11:45", room: "Lab-1" },
      { subjectId: insertedSubjects[4].id, weekday: 5, startTime: "08:30", endTime: "09:30", room: "CR-401" },
      { subjectId: insertedSubjects[0].id, weekday: 5, startTime: "09:30", endTime: "10:30", room: "CR-402" },
    ])
    .returning();

  await db.insert(attendanceEntries).values([
    {
      subjectId: insertedSubjects[0].id,
      slotId: slotRows[0].id,
      sessionDate: todayStr,
      status: "suggested",
      source: "demo",
      isDemo: true,
    },
    {
      subjectId: insertedSubjects[1].id,
      slotId: slotRows[1].id,
      sessionDate: todayStr,
      status: "suggested",
      source: "demo",
      isDemo: true,
    },
    {
      subjectId: insertedSubjects[2].id,
      slotId: slotRows[2].id,
      sessionDate: todayStr,
      status: "suggested",
      source: "demo",
      isDemo: true,
    },
  ]);

  // Domain B: Smart UPI Coach & Campus Split
  await db.insert(budgetProfiles).values({
    monthKey,
    monthlyAllowanceInr: 12000,
    fixedCostsInr: 4500,
    savingsGoalInr: 2500,
    isDemo: true,
  });

  await db.insert(categoryLimits).values([
    { category: "food", monthlyLimitInr: 2600 },
    { category: "commute", monthlyLimitInr: 1200 },
    { category: "shopping", monthlyLimitInr: 900 },
    { category: "entertainment", monthlyLimitInr: 1100 },
    { category: "education", monthlyLimitInr: 700 },
    { category: "personal", monthlyLimitInr: 600 },
  ]);

  await db.insert(categoryRules).values([
    { keyword: "nm canteen", category: "food", createdFromCorrection: false },
    { keyword: "anand stall", category: "food", createdFromCorrection: false },
    { keyword: "third wave", category: "food", createdFromCorrection: false },
    { keyword: "best bus", category: "commute", createdFromCorrection: false },
    { keyword: "western railway", category: "commute", createdFromCorrection: false },
    { keyword: "spotify", category: "entertainment", createdFromCorrection: false },
    { keyword: "xerox", category: "education", createdFromCorrection: false },
    { keyword: "amazon", category: "shopping", createdFromCorrection: false },
  ]);

  await db.insert(expenses).values([
    {
      amountInr: 85,
      merchant: "NM Canteen",
      category: "food",
      source: "demo",
      occurredAt: nowIso,
      redactedSummary: "Masala dosa & chai (Demo)",
      isDemo: true,
    },
    {
      amountInr: 40,
      merchant: "BEST Bus + Metro",
      category: "commute",
      source: "demo",
      occurredAt: nowIso,
      redactedSummary: "Vile Parle station shuttle (Demo)",
      isDemo: true,
    },
    {
      amountInr: 240,
      merchant: "Third Wave Coffee",
      category: "food",
      source: "demo",
      occurredAt: nowIso,
      redactedSummary: "Project prep coffee (Demo)",
      isDemo: true,
    },
    {
      amountInr: 119,
      merchant: "Spotify Student",
      category: "entertainment",
      source: "demo",
      occurredAt: nowIso,
      redactedSummary: "Monthly plan (Demo)",
      isDemo: true,
    },
    {
      amountInr: 180,
      merchant: "SVKM Xerox & Binding",
      category: "education",
      source: "demo",
      occurredAt: nowIso,
      redactedSummary: "ML lab journal printout (Demo)",
      isDemo: true,
    },
  ]);

  await db.insert(savingsGoals).values([
    {
      label: "Laptop SSD & RAM Upgrade (Demo)",
      targetInr: 6000,
      savedInr: 3200,
      targetDate: "2027-02-15",
      isDemo: true,
      createdAt: nowIso,
    },
    {
      label: "Post-Exam Konkan Trip Fund (Demo)",
      targetInr: 5000,
      savedInr: 1800,
      targetDate: "2027-04-01",
      isDemo: true,
      createdAt: nowIso,
    },
  ]);

  const groups = await db
    .insert(splitGroups)
    .values([
      { name: "Canteen & Anand Stall", kind: "outing", createdAt: nowIso, isDemo: true },
      { name: "SVKM TechFest Committee", kind: "fest", createdAt: nowIso, isDemo: true },
    ])
    .returning();

  const canteenMembers = await db
    .insert(splitMembers)
    .values([
      { groupId: groups[0].id, name: "Tanish (You)", upiId: "tanish.demo@okaxis", isCurrentUser: true },
      { groupId: groups[0].id, name: "Riya", upiId: "riya.demo@okicici", isCurrentUser: false },
      { groupId: groups[0].id, name: "Kabir", upiId: "kabir.demo@oksbi", isCurrentUser: false },
    ])
    .returning();

  const canteenExp = await db
    .insert(splitExpenses)
    .values({
      groupId: groups[0].id,
      title: "Vada Pav & Cold Coffee",
      paidByMemberId: canteenMembers[1].id,
      amountInr: 360,
      splitMode: "equal",
      createdAt: nowIso,
    })
    .returning();

  await db.insert(splitShares).values([
    { expenseId: canteenExp[0].id, memberId: canteenMembers[0].id, itemLabel: "Equal share", amountInr: 120 },
    { expenseId: canteenExp[0].id, memberId: canteenMembers[1].id, itemLabel: "Equal share", amountInr: 120 },
    { expenseId: canteenExp[0].id, memberId: canteenMembers[2].id, itemLabel: "Equal share", amountInr: 120 },
  ]);

  const festMembers = await db
    .insert(splitMembers)
    .values([
      { groupId: groups[1].id, name: "Tanish (You)", upiId: "tanish.demo@okaxis", isCurrentUser: true },
      { groupId: groups[1].id, name: "Meera", upiId: "meera.demo@okhdfcbank", isCurrentUser: false },
      { groupId: groups[1].id, name: "Dev", upiId: "dev.demo@oksbi", isCurrentUser: false },
      { groupId: groups[1].id, name: "Ananya", upiId: "", isCurrentUser: false },
    ])
    .returning();

  const festExp = await db
    .insert(splitExpenses)
    .values({
      groupId: groups[1].id,
      title: "Stage Banners & Hackathon Badges",
      paidByMemberId: festMembers[0].id,
      amountInr: 1200,
      splitMode: "equal",
      createdAt: nowIso,
    })
    .returning();

  await db.insert(splitShares).values(
    festMembers.map((m) => ({
      expenseId: festExp[0].id,
      memberId: m.id,
      itemLabel: "Equal share",
      amountInr: 300,
    }))
  );

  // Domain C: Career Profile + 26 Demo InternHub Listings
  await db.insert(careerProfiles).values({
    id: 1,
    headline: "B.Sc. AI & Data Analytics (TY) • NM College, Mumbai",
    skillsJson: JSON.stringify(["Python", "SQL", "TypeScript", "React", "Scikit-learn", "FastAPI", "Pandas"]),
    interestsJson: JSON.stringify(["Applied ML", "Data Engineering", "FinTech Analytics", "Product Engineering"]),
    projectsJson: JSON.stringify([
      {
        title: "Mumbai Transit Delay Predictor (Demo)",
        summary: "Built a scikit-learn regression model on synthetic suburban rail schedules.",
      },
      {
        title: "Campus Attendance Forecast Tool (Demo)",
        summary: "Deterministic leave-impact calculator in TypeScript with Vitest coverage.",
      },
    ]),
    resumeText:
      "Tanish Sharma - B.Sc. AI & Data Analytics, NM College Mumbai. Skills: Python, SQL, Pandas, Scikit-learn, React, TypeScript. Built Mumbai Transit Delay Predictor using Python and scikit-learn on 12,000 synthetic rows. Led 4-member SVKM hackathon team.",
    shareHeadline: true,
    shareSkills: true,
    shareProjects: true,
    isDemo: true,
  });

  await db.insert(internshipListings).values(
    DEMO_LISTINGS.map((item, idx) => {
      const workMode = item.location.toLowerCase().includes("remote") || item.location.toLowerCase().includes("phone")
        ? "Remote"
        : item.location.toLowerCase().includes("hybrid")
          ? "Hybrid"
          : "On-site";
      const verificationState =
        item.riskFlags.length > 0
          ? "flagged_for_review"
          : idx % 5 === 0
            ? "additional_verified"
            : idx % 7 === 0
              ? "verification_pending"
              : "basic_checked";
      return {
        title: item.title,
        company: item.company,
        companyDomain: item.companyDomain,
        contactEmail: item.contactEmail,
        recruiterName: `Talent Team • ${item.company.replace(" (Demo)", "")}`,
        location: item.location,
        workMode,
        durationLabel: idx % 3 === 0 ? "6 months" : "3 months",
        stipendInr: item.stipendInr,
        stipendLabel: item.stipendLabel,
        requiresFee: item.requiresFee,
        eligibility: "SY / TY B.Sc. AI, CS, IT, B.Tech or Data Science students",
        deadline: `2026-12-${String(18 + (idx % 12)).padStart(2, "0")}`,
        verificationState,
        skillsJson: JSON.stringify(item.skills),
        description: item.description,
        riskFlagsJson: JSON.stringify(item.riskFlags),
        isDemo: true,
      };
    })
  );

  // Domain D: Consent Defaults
  await db.insert(consentRecords).values([
    {
      domain: "location",
      granted: false,
      retentionSummary:
        "Foreground-only while app is open. Stores boolean campus proximity for 24 hours; never raw GPS trails.",
      updatedAt: nowIso,
    },
    {
      domain: "finance",
      granted: true,
      retentionSummary:
        "Manual, CSV, and redacted SMS entries only. No automatic bank or UPI access.",
      updatedAt: nowIso,
    },
    {
      domain: "career_sharing",
      granted: true,
      retentionSummary:
        "Recruiter previews read only opted-in Career Profile fields; zero access to Attendance or Finance.",
      updatedAt: nowIso,
    },
  ]);

  return { seeded: true };
}
