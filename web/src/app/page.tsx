import {
  ArrowDownRight,
  ArrowUpRight,
  Briefcase,
  CalendarCheck,
  FileSearch,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { DemoDataBadge, PrototypeBadge } from "@/components/shared";
import { getHomeDashboard } from "@/db/repositories/dashboard.repo";

export const dynamic = "force-dynamic";

function CampusPixelArt({ collegeName }: { collegeName: string }) {
  return (
    <div className="pixel-campus" aria-hidden="true">
      <div className="pixel-campus__sky">
        <span className="pixel-campus__sun" />
        <span className="pixel-campus__cloud pixel-campus__cloud--one" />
        <span className="pixel-campus__cloud pixel-campus__cloud--two" />
        <span className="pixel-campus__spark pixel-campus__spark--one">✦</span>
        <span className="pixel-campus__spark pixel-campus__spark--two">✳</span>
        <svg
          className="pixel-campus__building"
          viewBox="0 0 320 270"
          role="presentation"
          shapeRendering="crispEdges"
        >
          <path d="M28 239h264v16H28z" fill="#070709" />
          <path d="M49 218h222v21H49z" fill="#a1a1aa" />
          <path d="M67 140h188v78H67z" fill="#f4f4f5" />
          <path d="M54 126h214v17H54z" fill="#d4d4d8" />
          <path d="M75 109h171v17H75z" fill="#f4f4f5" />
          <path d="M96 91h129v18H96z" fill="#f4f4f5" />
          <path d="M120 72h81v19h-81z" fill="#d4d4d8" />
          <path d="M147 48h27v24h-27z" fill="#e4e4e7" />
          <path d="M154 33h13v15h-13z" fill="#e4e4e7" />
          <path d="M79 155h25v31H79zM127 155h25v31h-25zM175 155h25v31h-25zM223 155h25v31h-25z" fill="#18181b" />
          <path d="M87 163h9v15h-9zM135 163h9v15h-9zM183 163h9v15h-9zM231 163h9v15h-9z" fill="#e4e4e7" />
          <path d="M145 194h30v44h-30z" fill="#18181b" />
          <path d="M53 211h-18v-33h18zM267 211h18v-33h-18z" fill="#a1a1aa" />
          <path d="M44 173h13v38H44zM263 173h13v38h-13z" fill="#a1a1aa" />
          <path d="M19 210h31v10H19zM270 210h31v10h-31z" fill="#070709" />
          <path d="M9 220h24v10H9zM288 220h24v10h-24z" fill="#070709" />
          <path d="M38 229h15v10H38zM267 229h15v10h-15z" fill="#070709" />
          <path d="M5 239h24v10H5zM291 239h24v10h-24z" fill="#070709" />
        </svg>
        <div className="pixel-campus__sign">CAMPUS<br />LIFE</div>
        <span className="pixel-campus__ground" />
      </div>
      <div className="pixel-campus__caption">
        <span className="pixel-campus__caption-mark" />
        <span>{collegeName}</span>
        <span className="pixel-campus__caption-year">YOUR CAMPUS, IN PLAY</span>
      </div>
    </div>
  );
}

export default async function HomePage() {
  const data = await getHomeDashboard();
  const { profile, academic, money, split, career } = data;
  const overallPct = academic.overallPercentage?.toFixed(1) ?? "0.0";
  const attendanceStatus = academic.overallStatus;
  const attendanceLabel = {
    no_data: "No data yet",
    safe: "On track",
    watch: "Getting close",
    danger: "Needs a look",
  }[attendanceStatus];

  return (
    <div className="campus-home">
      <section className="campus-hero" aria-labelledby="home-title">
        <div className="campus-hero__copy">
          <div className="campus-hero__eyebrow">
            <span className="pixel-dot" aria-hidden="true" />
            <span>Campus life, in one place</span>
          </div>
          <div className="campus-hero__badges">
            <DemoDataBadge />
            <PrototypeBadge label="Prototype · Local SQLite" />
          </div>
          <h1 id="home-title" className="campus-hero__title">
            Make your
            <br />
            college days
            <br />
            <span>count.</span>
          </h1>
          <p className="campus-hero__description">
            Keep attendance in check, split the bill, and find your next opportunity—all from
            one little corner of campus.
          </p>
          <div className="campus-hero__actions">
            <Link className="pixel-button pixel-button--primary" href="/attendance">
              Check attendance
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            <Link className="pixel-button pixel-button--quiet" href="#campus-tools">
              Explore the tools
              <ArrowDownRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className="campus-hero__privacy">
            <ShieldCheck size={15} aria-hidden="true" />
            Your data stays on this device
          </div>
        </div>
        <CampusPixelArt collegeName={profile.collegeName} />
        <div className="campus-hero__edge" aria-hidden="true" />
      </section>

      <section id="campus-tools" className="campus-tools" aria-labelledby="tools-title">
        <div className="campus-section-heading">
          <div>
            <p className="campus-section-heading__kicker">THE STUDENT TOOLKIT</p>
            <h2 id="tools-title">A little help for the big stuff.</h2>
          </div>
          <Link className="campus-section-heading__link" href="/privacy">
            Meet the privacy center <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div className="campus-tool-grid">
          <Link href="/attendance" className="campus-tool campus-tool--attendance">
            <div className="campus-tool__topline">
              <span className="campus-tool__icon campus-tool__icon--attendance">
                <CalendarCheck size={18} aria-hidden="true" />
              </span>
              <span className="campus-tool__index">01 / SHOW UP</span>
              <ArrowUpRight className="campus-tool__arrow" size={18} aria-hidden="true" />
            </div>
            <div className="campus-tool__title-line">
              <div>
                <h3>Smart attendance</h3>
                <p>Know where you stand before you skip.</p>
              </div>
              <span className="campus-tool__number">{overallPct}<small>%</small></span>
            </div>
            <div
              className="campus-meter"
              role="meter"
              aria-label="Overall attendance"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Number(overallPct)}
              aria-valuetext={`${overallPct}% attendance; the threshold is ${academic.threshold}%`}
            >
              <span style={{ width: `${Math.min(Number(overallPct), 100)}%` }} />
              <i aria-hidden="true" />
            </div>
            <div className="campus-tool__footline">
              <span className={`campus-status campus-status--${attendanceStatus}`}>
                {attendanceLabel}
              </span>
              <span>{academic.pendingReviewCount} sessions to review · {academic.threshold}% threshold</span>
            </div>
          </Link>

          <Link href="/split" className="campus-tool campus-tool--split">
            <div className="campus-tool__topline">
              <span className="campus-tool__icon campus-tool__icon--split">
                <Users size={18} aria-hidden="true" />
              </span>
              <span className="campus-tool__index">02 / CHIP IN</span>
              <ArrowUpRight className="campus-tool__arrow" size={18} aria-hidden="true" />
            </div>
            <h3>Campus Split</h3>
            <p>Good plans. Fair shares. No awkward maths.</p>
            <div className="campus-tool__stat-row">
              <span className="campus-tool__number">{split.groupCount}</span>
              <span>active groups<br />for your crew</span>
            </div>
          </Link>

          <Link href="/coach" className="campus-tool campus-tool--money">
            <div className="campus-tool__topline">
              <span className="campus-tool__icon campus-tool__icon--money">
                <Wallet size={18} aria-hidden="true" />
              </span>
              <span className="campus-tool__index">03 / KEEP BALANCE</span>
              <ArrowUpRight className="campus-tool__arrow" size={18} aria-hidden="true" />
            </div>
            <h3>Smart UPI Coach</h3>
            <p>Know today’s safe-to-spend number.</p>
            <div className="campus-tool__number campus-tool__money-value">
              <small>₹</small>{money.safeToSpendTodayInr.toLocaleString("en-IN")}
            </div>
            <span className="campus-tool__note">₹{money.spentTotalInr.toLocaleString("en-IN")} logged this month · Manual tracking</span>
          </Link>

          <Link href="/career" className="campus-tool campus-tool--career">
            <div className="campus-tool__topline">
              <span className="campus-tool__icon campus-tool__icon--career">
                <FileSearch size={18} aria-hidden="true" />
              </span>
              <span className="campus-tool__index">04 / LEVEL UP</span>
              <ArrowUpRight className="campus-tool__arrow" size={18} aria-hidden="true" />
            </div>
            <h3>AI Career Lab</h3>
            <p>Make your experience sound like you.</p>
            <span className="campus-tool__text-link">{career.resumeReady ? "Continue your resume review" : "Start a resume review"} <ArrowUpRight size={14} aria-hidden="true" /></span>
          </Link>

          <Link href="/internhub" className="campus-tool campus-tool--internhub">
            <div className="campus-tool__topline">
              <span className="campus-tool__icon campus-tool__icon--internhub">
                <Briefcase size={18} aria-hidden="true" />
              </span>
              <span className="campus-tool__index">05 / FIND YOUR NEXT</span>
              <ArrowUpRight className="campus-tool__arrow" size={18} aria-hidden="true" />
            </div>
            <h3>Verified InternHub</h3>
            <p>Find a start. Spot the red flags.</p>
            <div className="campus-tool__footline campus-tool__footline--interns">
              <span><b>{career.topRecommendations.length}</b> verified picks to explore</span>
              <span className="campus-tool__flag">Review every listing</span>
            </div>
          </Link>
        </div>
      </section>

      <footer className="campus-home-footer">
        <span><span className="pixel-dot" aria-hidden="true" /> Made for student life at {profile.collegeName}</span>
        <span>Prototype · Demo data may not reflect live information</span>
      </footer>
    </div>
  );
}
