import { describe, expect, it } from "vitest";
import {
  aggregateSubjectAttendance,
  classifyAttendanceStatus,
  computeAttendancePct,
  computeCanStillMiss,
  computeMustAttendToRecover,
  computeOverallAttendance,
  computeProjectedPct,
  simulateLeaveImpact,
} from "@/lib/domain/attendance-math";

describe("attendance-math", () => {
  it("computes the spec example: 36/40 = 90% and missing 2 = 36/42 = 85.7%", () => {
    const current = computeAttendancePct(36, 40);
    expect(current).toBe(90);

    const projected = computeProjectedPct(36, 40, 2);
    expect(projected).not.toBeNull();
    expect(projected!.toFixed(1)).toBe("85.7");
  });

  it("handles 0 conducted sessions safely without NaN", () => {
    expect(computeAttendancePct(0, 0)).toBeNull();
    expect(computeProjectedPct(0, 0, 0)).toBeNull();
    expect(classifyAttendanceStatus(null, 75)).toBe("no_data");
    expect(computeCanStillMiss(0, 0, 75)).toBe(0);
    expect(computeMustAttendToRecover(0, 0, 75)).toBe(0);
  });

  it("computes canStillMiss and mustAttendToRecover accurately", () => {
    // 36/40 = 90%, threshold 75%: (3600 - 3000)/75 = 8 classes can miss (36/48 = 75%)
    expect(computeCanStillMiss(36, 40, 75)).toBe(8);
    expect(computeMustAttendToRecover(36, 40, 75)).toBe(0);

    // 27/38 = 71.05%, threshold 75%: ceil((2850 - 2700)/25) = 6 classes -> 33/44 = 75%
    expect(computeCanStillMiss(27, 38, 75)).toBe(0);
    expect(computeMustAttendToRecover(27, 38, 75)).toBe(6);

    // Impossible recovery when threshold is 100% and a class was already missed
    expect(computeMustAttendToRecover(9, 10, 100)).toBeNull();
  });

  it("classifies status bands accurately", () => {
    expect(classifyAttendanceStatus(74.9, 75)).toBe("danger");
    expect(classifyAttendanceStatus(75.0, 75)).toBe("watch");
    expect(classifyAttendanceStatus(79.9, 75)).toBe("watch");
    expect(classifyAttendanceStatus(80.0, 75)).toBe("safe");
  });

  it("ignores suggested and cancelled entries during aggregation", () => {
    const summary = aggregateSubjectAttendance(
      {
        id: 1,
        code: "AID301",
        name: "Machine Learning",
        faculty: "Prof. Deshmukh",
        initialConducted: 40,
        initialAttended: 36,
      },
      [
        { subjectId: 1, status: "suggested" },
        { subjectId: 1, status: "cancelled" },
        { subjectId: 1, status: "present" },
        { subjectId: 1, status: "absent" },
        { subjectId: 2, status: "present" }, // different subject
      ],
      75
    );

    expect(summary.conducted).toBe(42);
    expect(summary.attended).toBe(37);
    expect(summary.percentage!.toFixed(1)).toBe("88.1");
  });

  it("simulates leave impact across subjects and produces plain-language verdict", () => {
    const subjects = [
      aggregateSubjectAttendance(
        {
          id: 1,
          code: "AID301",
          name: "Machine Learning",
          faculty: "Prof. Deshmukh",
          initialConducted: 40,
          initialAttended: 36,
        },
        [],
        75
      ),
      aggregateSubjectAttendance(
        {
          id: 3,
          code: "AID303",
          name: "Econometrics & Stats",
          faculty: "Dr. Nair",
          initialConducted: 38,
          initialAttended: 27,
        },
        [],
        75
      ),
    ];

    const overall = computeOverallAttendance(subjects, 75);
    expect(overall.conducted).toBe(78);
    expect(overall.attended).toBe(63);

    const sim = simulateLeaveImpact(subjects, { 1: 1, 3: 2 }, 75);
    expect(sim.totalPlannedMissed).toBe(3);
    expect(sim.subjects[1].afterPct!.toFixed(1)).toBe("67.5");
    expect(sim.verdict).toContain("Econometrics & Stats");
    expect(sim.verdict).toContain("below 75%");
  });
});
