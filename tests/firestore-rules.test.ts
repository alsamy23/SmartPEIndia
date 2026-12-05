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
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from "firebase/firestore";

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
});

