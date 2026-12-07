import { after, afterEach, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  initializeTestEnvironment,
  RulesTestEnvironment,
  assertSucceeds,
  assertFails
} from "@firebase/rules-unit-testing";
import { doc, getDoc, getDocs, collection, setDoc, updateDoc, deleteDoc } from "firebase/firestore";

describe("SmartPE Firestore Security Rules Emulator Tests", () => {
  let testEnv: RulesTestEnvironment;

  before(async () => {
    const rulesPath = path.resolve("firestore.rules");
    const rules = fs.readFileSync(rulesPath, "utf8");

    testEnv = await initializeTestEnvironment({
      projectId: "smartpe-rules-test-project",
      firestore: {
        rules: rules,
        host: "127.0.0.1",
        port: 8080
      }
    });
  });

  afterEach(async () => {
    await testEnv.clearFirestore();
  });

  after(async () => {
    await testEnv.cleanup();
  });

  it("1. Unauthenticated user cannot read an academy program", async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "academic_programs", "prog_1"), {
        id: "prog_1",
        programName: "Basketball Academy",
        headCoachId: "coach_head",
        coachUids: ["coach_head"],
        coachEmails: ["head@academy.edu.in"],
        inviteCode: "ABC123"
      });
    });

    const docRef = doc(db, "academic_programs", "prog_1");
    await assertFails(getDoc(docRef));
  });

  it("2. Unverified user cannot read an academy program", async () => {
    const db = testEnv.authenticatedContext("unverified_user", {
      email: "unverified@academy.edu.in",
      email_verified: false
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "academic_programs", "prog_1"), {
        id: "prog_1",
        programName: "Basketball Academy",
        headCoachId: "coach_head",
        coachUids: ["coach_head", "unverified_user"],
        coachEmails: ["head@academy.edu.in", "unverified@academy.edu.in"],
        inviteCode: "ABC123"
      });
    });

    const docRef = doc(db, "academic_programs", "prog_1");
    await assertFails(getDoc(docRef));
  });

  it("3. Verified non-member cannot read an academy program even with inviteCode", async () => {
    const db = testEnv.authenticatedContext("non_member", {
      email: "stranger@school.edu.in",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "academic_programs", "prog_1"), {
        id: "prog_1",
        programName: "Basketball Academy",
        headCoachId: "coach_head",
        coachUids: ["coach_head"],
        coachEmails: ["head@academy.edu.in"],
        inviteCode: "ABC123"
      });
    });

    const docRef = doc(db, "academic_programs", "prog_1");
    await assertFails(getDoc(docRef));
  });

  it("4. Verified legitimate academy member can read their academy", async () => {
    const db = testEnv.authenticatedContext("coach_co", {
      email: "coach@academy.edu.in",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "academic_programs", "prog_1"), {
        id: "prog_1",
        programName: "Basketball Academy",
        headCoachId: "coach_head",
        coachUids: ["coach_head", "coach_co"],
        coachEmails: ["head@academy.edu.in", "coach@academy.edu.in"],
        inviteCode: "ABC123"
      });
    });

    const docRef = doc(db, "academic_programs", "prog_1");
    const snap = await assertSucceeds(getDoc(docRef));
    assert.equal(snap.exists(), true);
    assert.equal(snap.data()?.programName, "Basketball Academy");
  });

  it("5. Ordinary coach cannot update academy membership arrays", async () => {
    const db = testEnv.authenticatedContext("coach_co", {
      email: "coach@academy.edu.in",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "academic_programs", "prog_1"), {
        id: "prog_1",
        programName: "Basketball Academy",
        headCoachId: "coach_head",
        coachUids: ["coach_head", "coach_co"],
        coachEmails: ["head@academy.edu.in", "coach@academy.edu.in"],
        inviteCode: "ABC123"
      });
    });

    const docRef = doc(db, "academic_programs", "prog_1");
    await assertFails(
      updateDoc(docRef, {
        coachUids: ["coach_head", "coach_co", "intruder"]
      })
    );
  });

  it("6. Ordinary coach cannot change headCoachId", async () => {
    const db = testEnv.authenticatedContext("coach_co", {
      email: "coach@academy.edu.in",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "academic_programs", "prog_1"), {
        id: "prog_1",
        programName: "Basketball Academy",
        headCoachId: "coach_head",
        coachUids: ["coach_head", "coach_co"],
        coachEmails: ["head@academy.edu.in", "coach@academy.edu.in"],
        inviteCode: "ABC123"
      });
    });

    const docRef = doc(db, "academic_programs", "prog_1");
    await assertFails(
      updateDoc(docRef, {
        headCoachId: "coach_co"
      })
    );
  });

  it("7. Ordinary coach cannot add themselves to another academy", async () => {
    const db = testEnv.authenticatedContext("coach_co", {
      email: "coach@academy.edu.in",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "academic_programs", "prog_2"), {
        id: "prog_2",
        programName: "Football Academy",
        headCoachId: "other_head",
        coachUids: ["other_head"],
        coachEmails: ["other@academy.edu.in"],
        inviteCode: "XYZ789"
      });
    });

    const docRef = doc(db, "academic_programs", "prog_2");
    await assertFails(
      updateDoc(docRef, {
        coachUids: ["other_head", "coach_co"]
      })
    );
  });

  it("8. Head coach can perform permitted academy updates", async () => {
    const db = testEnv.authenticatedContext("coach_head", {
      email: "head@academy.edu.in",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "academic_programs", "prog_1"), {
        id: "prog_1",
        programName: "Basketball Academy",
        headCoachId: "coach_head",
        coachUids: ["coach_head"],
        coachEmails: ["head@academy.edu.in"],
        inviteCode: "ABC123"
      });
    });

    const docRef = doc(db, "academic_programs", "prog_1");
    await assertSucceeds(
      updateDoc(docRef, {
        programName: "Elite Basketball Academy"
      })
    );
    const snap = await getDoc(docRef);
    assert.equal(snap.data()?.programName, "Elite Basketball Academy");
  });

  it("9. Super Admin can perform intended administrative operations", async () => {
    const db = testEnv.authenticatedContext("super_admin", {
      email: "alsamy36@gmail.com",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "academic_programs", "prog_1"), {
        id: "prog_1",
        programName: "Basketball Academy",
        headCoachId: "coach_head",
        coachUids: ["coach_head"],
        coachEmails: ["head@academy.edu.in"],
        inviteCode: "ABC123"
      });
    });

    const docRef = doc(db, "academic_programs", "prog_1");
    await assertSucceeds(deleteDoc(docRef));
    const snap = await getDoc(docRef);
    assert.equal(snap.exists(), false);
  });

  it("10. Cross-academy access is denied", async () => {
    const db = testEnv.authenticatedContext("coach_head", {
      email: "head@academy.edu.in",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "academic_programs", "prog_2"), {
        id: "prog_2",
        programName: "Football Academy",
        headCoachId: "other_head",
        coachUids: ["other_head"],
        coachEmails: ["other@academy.edu.in"],
        inviteCode: "XYZ789"
      });
    });

    const docRef = doc(db, "academic_programs", "prog_2");
    await assertFails(getDoc(docRef));
  });

  it("11. Unverified school invitation claim is denied", async () => {
    const db = testEnv.authenticatedContext("unverified_teacher", {
      email: "teacher@school.edu.in",
      email_verified: false
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "schoolMembers", "pending_invite_1"), {
        schoolId: "school_123",
        email: "teacher@school.edu.in",
        role: "teacher"
      });
    });

    const docRef = doc(db, "schoolMembers", "teacher_uid_1");
    await assertFails(
      setDoc(docRef, {
        schoolId: "school_123",
        email: "teacher@school.edu.in",
        role: "teacher",
        inviteDocId: "pending_invite_1"
      })
    );
  });

  it("12. Verified invitation claim with matching email and role succeeds", async () => {
    const db = testEnv.authenticatedContext("teacher_uid_1", {
      email: "teacher@school.edu.in",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "schoolMembers", "pending_invite_1"), {
        schoolId: "school_123",
        email: "teacher@school.edu.in",
        role: "teacher"
      });
    });

    const docRef = doc(db, "schoolMembers", "teacher_uid_1");
    await assertSucceeds(
      setDoc(docRef, {
        schoolId: "school_123",
        email: "teacher@school.edu.in",
        role: "teacher",
        inviteDocId: "pending_invite_1"
      })
    );
    const snap = await getDoc(docRef);
    assert.equal(snap.exists(), true);
  });

  it("13. School administrator cannot access another school's records", async () => {
    const db = testEnv.authenticatedContext("admin_school_1", {
      email: "principal@school1.edu.in",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "students", "stu_school_2"), {
        id: "stu_school_2",
        schoolId: "school_2",
        studentName: "Secret Student"
      });
    });

    const docRef = doc(db, "students", "stu_school_2");
    await assertFails(getDoc(docRef));
  });

  it("14. School administrator cannot grant themselves unauthorized platform-wide privileges", async () => {
    const db = testEnv.authenticatedContext("admin_school_1", {
      email: "principal@school1.edu.in",
      email_verified: true
    }).firestore();

    const docRef = doc(db, "schools", "global_config");
    await assertFails(
      setDoc(docRef, {
        adminId: "admin_school_1",
        globalPrivilege: true
      })
    );
  });

  it("15. Unverified head coach cannot update academy program or invite code", async () => {
    const db = testEnv.authenticatedContext("coach_head", {
      email: "head@academy.edu.in",
      email_verified: false
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "academic_programs", "prog_1"), {
        id: "prog_1",
        programName: "Basketball Academy",
        headCoachId: "coach_head",
        coachUids: ["coach_head"],
        coachEmails: ["head@academy.edu.in"],
        inviteCode: "CP-7K9M2P4Q",
        trialExpiresAt: "2026-12-30T00:00:00.000Z"
      });
    });

    const docRef = doc(db, "academic_programs", "prog_1");
    await assertFails(
      updateDoc(docRef, {
        programName: "Tampered Academy"
      })
    );
  });

  it("16. Head coach cannot tamper with immutable trialExpiresAt or headCoachId", async () => {
    const db = testEnv.authenticatedContext("coach_head", {
      email: "head@academy.edu.in",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "academic_programs", "prog_1"), {
        id: "prog_1",
        programName: "Basketball Academy",
        headCoachId: "coach_head",
        coachUids: ["coach_head"],
        coachEmails: ["head@academy.edu.in"],
        inviteCode: "CP-7K9M2P4Q",
        trialExpiresAt: "2026-12-10T00:00:00.000Z"
      });
    });

    const docRef = doc(db, "academic_programs", "prog_1");
    await assertFails(
      updateDoc(docRef, {
        trialExpiresAt: "2099-12-31T00:00:00.000Z"
      })
    );
    await assertFails(
      updateDoc(docRef, {
        headCoachId: "other_user"
      })
    );
  });

  it("17. Head coach cannot save a weak/malformed active invite code", async () => {
    const db = testEnv.authenticatedContext("coach_head", {
      email: "head@academy.edu.in",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "academic_programs", "prog_1"), {
        id: "prog_1",
        programName: "Basketball Academy",
        headCoachId: "coach_head",
        coachUids: ["coach_head"],
        coachEmails: ["head@academy.edu.in"],
        inviteCode: "CP-7K9M2P4Q",
        inviteStatus: "active",
        trialExpiresAt: "2026-12-10T00:00:00.000Z"
      });
    });

    const docRef = doc(db, "academic_programs", "prog_1");
    await assertFails(
      updateDoc(docRef, {
        inviteCode: "123",
        inviteStatus: "active"
      })
    );
  });

  it("18. Verified head coach can rotate to a strong CP- invite code and revoke invitations", async () => {
    const db = testEnv.authenticatedContext("coach_head", {
      email: "head@academy.edu.in",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "academic_programs", "prog_1"), {
        id: "prog_1",
        programName: "Basketball Academy",
        headCoachId: "coach_head",
        coachUids: ["coach_head"],
        coachEmails: ["head@academy.edu.in"],
        inviteCode: "CP-7K9M2P4Q",
        inviteStatus: "active",
        trialExpiresAt: "2026-12-10T00:00:00.000Z"
      });
    });

    const docRef = doc(db, "academic_programs", "prog_1");
    await assertSucceeds(
      updateDoc(docRef, {
        inviteCode: "CP-9R4T6W8Z",
        inviteStatus: "active",
        inviteExpiresAt: "2026-12-15T00:00:00.000Z"
      })
    );

    await assertSucceeds(
      updateDoc(docRef, {
        inviteCode: "",
        inviteStatus: "revoked",
        inviteRevokedAt: "2026-12-05T00:00:00.000Z"
      })
    );
  });

  it("19. Creating an academy program requires strong CP- inviteCode and verified matching headCoachId", async () => {
    const db = testEnv.authenticatedContext("coach_head", {
      email: "head@academy.edu.in",
      email_verified: true
    }).firestore();

    const docRef = doc(db, "academic_programs", "prog_new");
    await assertFails(
      setDoc(docRef, {
        id: "prog_new",
        programName: "Bad Invite Academy",
        headCoachId: "coach_head",
        coachUids: ["coach_head"],
        inviteCode: "WEAK",
        trialExpiresAt: "2026-12-10T00:00:00.000Z"
      })
    );

    await assertSucceeds(
      setDoc(docRef, {
        id: "prog_new",
        programName: "Valid Coaching Academy",
        headCoachId: "coach_head",
        coachUids: ["coach_head"],
        coachEmails: ["head@academy.edu.in"],
        coachNames: ["Head Coach"],
        inviteCode: "CP-7K9M2P4Q",
        inviteStatus: "active",
        inviteExpiresAt: "2026-12-10T00:00:00.000Z",
        trialExpiresAt: "2026-12-10T00:00:00.000Z"
      })
    );
  });

  it("20. Unauthenticated spectator can read public live tournament and matches but cannot read scorekeepers or write matches", async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "tournaments", "trn_public1"), {
        id: "trn_public1",
        ownerUid: "owner_1",
        tournamentName: "10-School District Cup",
        sport: "Football",
        format: "knockout",
        courtsCount: 2,
        teamsList: ["School A", "School B"],
        isPublicLive: true,
        status: "live",
        createdAt: "2026-12-05T08:00:00.000Z",
        updatedAt: "2026-12-05T08:00:00.000Z"
      });
      await setDoc(doc(adminDb, "tournaments", "trn_public1", "matches", "m_M1"), {
        id: "m_M1",
        tournamentId: "trn_public1",
        matchNumber: 1,
        matchCode: "M1",
        stage: "Round 1",
        roundIndex: 0,
        roundNumber: 1,
        matchIndexInRound: 0,
        team1: "School A",
        team2: "School B",
        court: "Court 1",
        status: "upcoming",
        updatedAt: "2026-12-05T08:00:00.000Z"
      });
      await setDoc(doc(adminDb, "tournaments", "trn_public1", "scorekeepers", "ref1@school.edu.in"), {
        email: "ref1@school.edu.in",
        assignedCourt: "Court 1",
        addedByUid: "owner_1",
        createdAt: "2026-12-05T08:00:00.000Z"
      });
    });

    await assertSucceeds(getDoc(doc(anonDb, "tournaments", "trn_public1")));
    await assertSucceeds(getDoc(doc(anonDb, "tournaments", "trn_public1", "matches", "m_M1")));
    await assertFails(getDoc(doc(anonDb, "tournaments", "trn_public1", "scorekeepers", "ref1@school.edu.in")));
    await assertFails(
      updateDoc(doc(anonDb, "tournaments", "trn_public1", "matches", "m_M1"), {
        score1: 2,
        score2: 1
      })
    );
  });

  it("21. Unauthenticated spectator is denied when tournament is paused (isPublicLive == false)", async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "tournaments", "trn_paused"), {
        id: "trn_paused",
        ownerUid: "owner_1",
        tournamentName: "Private Cup",
        sport: "Badminton",
        format: "roundrobin",
        courtsCount: 2,
        teamsList: ["Team 1", "Team 2"],
        isPublicLive: false,
        status: "paused",
        createdAt: "2026-12-05T08:00:00.000Z",
        updatedAt: "2026-12-05T08:00:00.000Z"
      });
    });

    await assertFails(getDoc(doc(anonDb, "tournaments", "trn_paused")));
  });

  it("22. Court-scoped scorekeeper can update assigned court match scores only and cannot edit other courts", async () => {
    const ref1Db = testEnv.authenticatedContext("ref1_uid", {
      email: "ref1@school.edu.in",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "tournaments", "trn_courts"), {
        id: "trn_courts",
        ownerUid: "owner_1",
        tournamentName: "Inter-School Badminton",
        sport: "Badminton",
        format: "knockout",
        courtsCount: 2,
        teamsList: ["School 1", "School 2", "School 3", "School 4"],
        isPublicLive: true,
        status: "live",
        createdAt: "2026-12-05T08:00:00.000Z",
        updatedAt: "2026-12-05T08:00:00.000Z"
      });
      await setDoc(doc(adminDb, "tournaments", "trn_courts", "scorekeepers", "ref1@school.edu.in"), {
        email: "ref1@school.edu.in",
        assignedCourt: "Court 1",
        addedByUid: "owner_1",
        createdAt: "2026-12-05T08:00:00.000Z"
      });
      await setDoc(doc(adminDb, "tournaments", "trn_courts", "matches", "m_M1"), {
        id: "m_M1",
        tournamentId: "trn_courts",
        matchNumber: 1,
        matchCode: "M1",
        stage: "Semifinal 1",
        roundIndex: 0,
        roundNumber: 1,
        matchIndexInRound: 0,
        team1: "School 1",
        team2: "School 2",
        court: "Court 1",
        status: "upcoming",
        updatedAt: "2026-12-05T08:00:00.000Z"
      });
      await setDoc(doc(adminDb, "tournaments", "trn_courts", "matches", "m_M2"), {
        id: "m_M2",
        tournamentId: "trn_courts",
        matchNumber: 2,
        matchCode: "M2",
        stage: "Semifinal 2",
        roundIndex: 0,
        roundNumber: 1,
        matchIndexInRound: 1,
        team1: "School 3",
        team2: "School 4",
        court: "Court 2",
        status: "upcoming",
        updatedAt: "2026-12-05T08:00:00.000Z"
      });
    });

    await assertSucceeds(
      updateDoc(doc(ref1Db, "tournaments", "trn_courts", "matches", "m_M1"), {
        score1: 21,
        score2: 18,
        winner: "School 1",
        loser: "School 2",
        status: "completed",
        updatedByUid: "ref1_uid",
        updatedByName: "Referee 1",
        updatedAt: "2026-12-05T09:00:00.000Z"
      })
    );

    await assertFails(
      updateDoc(doc(ref1Db, "tournaments", "trn_courts", "matches", "m_M2"), {
        score1: 21,
        score2: 19,
        winner: "School 3",
        loser: "School 4",
        status: "completed",
        updatedByUid: "ref1_uid",
        updatedByName: "Referee 1",
        updatedAt: "2026-12-05T09:00:00.000Z"
      })
    );
  });

  it("23. Scorekeeper cannot tamper with team names or court assignment on a match", async () => {
    const ref1Db = testEnv.authenticatedContext("ref1_uid", {
      email: "ref1@school.edu.in",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "tournaments", "trn_tamper"), {
        id: "trn_tamper",
        ownerUid: "owner_1",
        tournamentName: "Tamper Guard Cup",
        sport: "Football",
        format: "knockout",
        courtsCount: 2,
        teamsList: ["Team A", "Team B"],
        isPublicLive: true,
        status: "live",
        createdAt: "2026-12-05T08:00:00.000Z",
        updatedAt: "2026-12-05T08:00:00.000Z"
      });
      await setDoc(doc(adminDb, "tournaments", "trn_tamper", "scorekeepers", "ref1@school.edu.in"), {
        email: "ref1@school.edu.in",
        assignedCourt: "Court 1",
        addedByUid: "owner_1",
        createdAt: "2026-12-05T08:00:00.000Z"
      });
      await setDoc(doc(adminDb, "tournaments", "trn_tamper", "matches", "m_M1"), {
        id: "m_M1",
        tournamentId: "trn_tamper",
        matchNumber: 1,
        matchCode: "M1",
        stage: "Final",
        roundIndex: 0,
        roundNumber: 1,
        matchIndexInRound: 0,
        team1: "Team A",
        team2: "Team B",
        court: "Court 1",
        status: "upcoming",
        updatedAt: "2026-12-05T08:00:00.000Z"
      });
    });

    await assertFails(
      updateDoc(doc(ref1Db, "tournaments", "trn_tamper", "matches", "m_M1"), {
        team1: "Fake Team",
        score1: 3,
        score2: 0,
        status: "completed",
        updatedAt: "2026-12-05T09:00:00.000Z"
      })
    );
  });

  it("24. Unverified email user cannot create a live tournament", async () => {
    const unverifiedDb = testEnv.authenticatedContext("unverified_uid", {
      email: "coach@school.edu.in",
      email_verified: false
    }).firestore();

    await assertFails(
      setDoc(doc(unverifiedDb, "tournaments", "trn_unverified"), {
        id: "trn_unverified",
        ownerUid: "unverified_uid",
        tournamentName: "Unverified Cup",
        sport: "Football",
        format: "knockout",
        courtsCount: 2,
        teamsList: ["Team 1", "Team 2"],
        isPublicLive: true,
        status: "live",
        createdAt: "2026-12-05T08:00:00.000Z",
        updatedAt: "2026-12-05T08:00:00.000Z"
      })
    );
  });

  it("25. Super Admin is DENIED reading/listing students, results, teams, academy athletes/assessments, workloads, login_activity, and usage_events", async () => {
    const superDb = testEnv.authenticatedContext("super_admin", {
      email: "alsamy36@gmail.com",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "students", "stu_1"), {
        id: "stu_1",
        schoolId: "school_other",
        name: "Private Student"
      });
      await setDoc(doc(adminDb, "results", "res_1"), {
        id: "res_1",
        schoolId: "school_other",
        studentId: "stu_1"
      });
      await setDoc(doc(adminDb, "teams", "team_1"), {
        id: "team_1",
        schoolId: "school_other",
        name: "Grade 6A"
      });
      await setDoc(doc(adminDb, "academic_athletes", "ath_1"), {
        id: "ath_1",
        programId: "prog_other",
        name: "Private Athlete"
      });
      await setDoc(doc(adminDb, "academic_assessments", "ass_1"), {
        id: "ass_1",
        programId: "prog_other",
        athleteId: "ath_1"
      });
      await setDoc(doc(adminDb, "workloads", "wk_1"), {
        id: "wk_1",
        schoolId: "school_other"
      });
      await setDoc(doc(adminDb, "login_activity", "log_1"), {
        id: "log_1",
        uid: "teacher_other"
      });
      await setDoc(doc(adminDb, "usage_events", "evt_1"), {
        id: "evt_1",
        uid: "teacher_other"
      });
    });

    await assertFails(getDoc(doc(superDb, "students", "stu_1")));
    await assertFails(getDocs(collection(superDb, "students")));
    await assertFails(getDoc(doc(superDb, "results", "res_1")));
    await assertFails(getDoc(doc(superDb, "teams", "team_1")));
    await assertFails(getDoc(doc(superDb, "academic_athletes", "ath_1")));
    await assertFails(getDoc(doc(superDb, "academic_assessments", "ass_1")));
    await assertFails(getDoc(doc(superDb, "workloads", "wk_1")));
    await assertFails(getDoc(doc(superDb, "login_activity", "log_1")));
    await assertFails(getDoc(doc(superDb, "usage_events", "evt_1")));
    await assertFails(getDoc(doc(superDb, "unmatched_collection", "secret_doc")));
  });

  it("26. Cross-school and cross-academy reads are strictly denied for external users", async () => {
    const teacherSchoolA = testEnv.authenticatedContext("teacher_a", {
      email: "teacher@schoola.edu.in",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "schoolMembers", "teacher_a"), {
        uid: "teacher_a",
        schoolId: "school_a",
        role: "teacher"
      });
      await setDoc(doc(adminDb, "results", "res_school_b"), {
        id: "res_school_b",
        schoolId: "school_b",
        studentId: "stu_b"
      });
      await setDoc(doc(adminDb, "academic_athletes", "ath_prog_b"), {
        id: "ath_prog_b",
        programId: "prog_b",
        createdByCoachId: "coach_b"
      });
    });

    await assertFails(getDoc(doc(teacherSchoolA, "results", "res_school_b")));
    await assertFails(getDoc(doc(teacherSchoolA, "academic_athletes", "ath_prog_b")));
  });

  it("27. school_registration_stats enforces zero-PII schema, school-member writes, and Super Admin read-only counts", async () => {
    const schoolMemberDb = testEnv.authenticatedContext("teacher_s1", {
      email: "pe@school1.edu.in",
      email_verified: true
    }).firestore();
    const outsiderDb = testEnv.authenticatedContext("outsider_uid", {
      email: "outsider@school2.edu.in",
      email_verified: true
    }).firestore();
    const superDb = testEnv.authenticatedContext("super_admin", {
      email: "alsamy36@gmail.com",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "schoolMembers", "teacher_s1"), {
        uid: "teacher_s1",
        schoolId: "school_1",
        role: "teacher"
      });
    });

    // Outsider cannot write School 1 stats
    await assertFails(
      setDoc(doc(outsiderDb, "school_registration_stats", "school_1"), {
        scopeId: "school_1",
        institutionName: "School One",
        workspaceType: "school",
        studentCount: 42,
        updatedAt: "2026-12-07T00:00:00.000Z"
      })
    );

    // Member cannot include PII fields like studentNames or teacherEmail
    await assertFails(
      setDoc(doc(schoolMemberDb, "school_registration_stats", "school_1"), {
        scopeId: "school_1",
        institutionName: "School One",
        workspaceType: "school",
        studentCount: 42,
        studentNames: ["Alice", "Bob"],
        updatedAt: "2026-12-07T00:00:00.000Z"
      })
    );

    // Valid zero-PII stat write by school member succeeds
    await assertSucceeds(
      setDoc(doc(schoolMemberDb, "school_registration_stats", "school_1"), {
        scopeId: "school_1",
        institutionName: "School One",
        workspaceType: "school",
        studentCount: 42,
        updatedAt: "2026-12-07T00:00:00.000Z",
        updatedByUid: "teacher_s1"
      })
    );

    // Super Admin can read numeric count & institution name, and outsider cannot
    const superSnap = await assertSucceeds(getDoc(doc(superDb, "school_registration_stats", "school_1")));
    assert.equal(superSnap.data()?.studentCount, 42);
    await assertFails(getDoc(doc(outsiderDb, "school_registration_stats", "school_1")));
  });

  it("28. Verified teacher can claim a mixed-case email invite in schoolMembers", async () => {
    const teacherDb = testEnv.authenticatedContext("teacher_mixed_uid", {
      email: "Coach.Sharma@School.EDU.in",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "schoolMembers", "pending_mixed_1"), {
        schoolId: "school_mixed_1",
        email: "coach.sharma@school.edu.in",
        role: "teacher"
      });
    });

    await assertSucceeds(
      setDoc(doc(teacherDb, "schoolMembers", "teacher_mixed_uid"), {
        uid: "teacher_mixed_uid",
        schoolId: "school_mixed_1",
        email: "coach.sharma@school.edu.in",
        role: "teacher",
        inviteDocId: "pending_mixed_1"
      })
    );
    await assertSucceeds(deleteDoc(doc(teacherDb, "schoolMembers", "pending_mixed_1")));
  });

  it("29. Non-super-admin cannot set users/{uid}.role to super_admin, while verified Super Admin can", async () => {
    const normalUserDb = testEnv.authenticatedContext("normal_user_1", {
      email: "teacher@school.edu.in",
      email_verified: true
    }).firestore();
    const superAdminDb = testEnv.authenticatedContext("super_admin_1", {
      email: "AlSamy36@gmail.com",
      email_verified: true
    }).firestore();

    await assertFails(
      setDoc(doc(normalUserDb, "users", "normal_user_1"), {
        uid: "normal_user_1",
        email: "teacher@school.edu.in",
        role: "super_admin"
      })
    );

    await assertSucceeds(
      setDoc(doc(superAdminDb, "users", "super_admin_1"), {
        uid: "super_admin_1",
        email: "alsamy36@gmail.com",
        role: "super_admin"
      })
    );
  });

  it("30. Level 1 Teacher cannot self-escalate to Level 2 School Admin, while School Admin can promote/demote school members", async () => {
    const teacherDb = testEnv.authenticatedContext("teacher_1", {
      email: "teacher1@school.edu.in",
      email_verified: true
    }).firestore();
    const schoolAdminDb = testEnv.authenticatedContext("admin_1", {
      email: "principal@school.edu.in",
      email_verified: true
    }).firestore();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const adminDb = context.firestore();
      await setDoc(doc(adminDb, "schools", "school_rbac_1"), {
        id: "school_rbac_1",
        name: "Delhi Public Model School",
        adminId: "admin_1"
      });
      await setDoc(doc(adminDb, "schoolMembers", "admin_1"), {
        uid: "admin_1",
        schoolId: "school_rbac_1",
        email: "principal@school.edu.in",
        role: "admin"
      });
      await setDoc(doc(adminDb, "schoolMembers", "teacher_1"), {
        uid: "teacher_1",
        schoolId: "school_rbac_1",
        email: "teacher1@school.edu.in",
        role: "teacher"
      });
      await setDoc(doc(adminDb, "users", "teacher_1"), {
        uid: "teacher_1",
        schoolId: "school_rbac_1",
        email: "teacher1@school.edu.in",
        role: "teacher"
      });
    });

    // Teacher CANNOT self-escalate on schoolMembers or users
    await assertFails(
      updateDoc(doc(teacherDb, "schoolMembers", "teacher_1"), {
        role: "admin"
      })
    );
    await assertFails(
      updateDoc(doc(teacherDb, "users", "teacher_1"), {
        role: "admin"
      })
    );

    // School Admin CAN promote teacher_1 to Level 2 ('admin') and back to Level 1 ('teacher')
    await assertSucceeds(
      updateDoc(doc(schoolAdminDb, "schoolMembers", "teacher_1"), {
        role: "admin"
      })
    );
    await assertSucceeds(
      updateDoc(doc(schoolAdminDb, "users", "teacher_1"), {
        role: "admin"
      })
    );
    await assertSucceeds(
      updateDoc(doc(schoolAdminDb, "schoolMembers", "teacher_1"), {
        role: "teacher"
      })
    );
  });
});
