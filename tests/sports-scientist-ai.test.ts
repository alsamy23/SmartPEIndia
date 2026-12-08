import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  HEAD_SPORTS_SCIENTIST_SYSTEM_INSTRUCTION,
  buildStandardizedTestSetupFallback,
  buildStudentSkillProgressFallback,
  evaluateStudentSkillProgress,
  generateStandardizedTestSetupGuideline
} from '../services/coachingAiService.ts';

describe('Head Sports Scientist & Youth Academy Assessment AI (Task 1 & Task 2)', () => {
  it('defines the exact Sports Scientist persona, international standards, and zero-video output rules', () => {
    for (const phrase of [
      'FIFA Grassroots/TDS',
      'AAHPERD',
      'Miller',
      'Mor-Christian',
      'SAI Khelo India',
      'aged 6 to 18',
      'under 3 minutes',
      'Significant Improvement',
      'Steady Progress',
      'Plateaued',
      'Needs Focused Attention',
      'Never assume video storage'
    ]) {
      assert.equal(
        HEAD_SPORTS_SCIENTIST_SYSTEM_INSTRUCTION.includes(phrase),
        true,
        `System instruction must include: ${phrase}`
      );
    }
  });

  it('Task 1 fallback builds <3 min ground-ready protocols with m/ft, trials, fouls, 4 benchmark bands, and 5-min lead-up game', () => {
    for (const [sport, skill, age] of [
      ['football', 'Slalom Dribble & Ball Control', 12],
      ['basketball', 'Chest Pass Accuracy', 14],
      ['badminton', 'Wall Volley Control', 10],
      ['kabaddi', 'Toe Touch & Agility Footwork', 15]
    ] as const) {
      const protocol = buildStandardizedTestSetupFallback({
        sport,
        skillName: skill,
        age
      });

      assert.ok(protocol.officialTestName.length > 5);
      assert.ok(protocol.internationalStandardReference.length > 5);
      assert.ok(protocol.setupTimeMinutes <= 3);
      assert.ok(protocol.equipmentAndMeasurements.equipmentList.length >= 3);
      const joinedMeasurements = protocol.equipmentAndMeasurements.groundMeasurementsMetricAndFeet.join(' ');
      assert.equal(joinedMeasurements.includes('m'), true);
      assert.equal(joinedMeasurements.includes('ft'), true);
      assert.ok(protocol.executionRules.warmUpTrial.length > 10);
      assert.ok(protocol.executionRules.officialTrials.length > 10);
      assert.ok(protocol.executionRules.foulsAndPenalties.length >= 2);
      assert.ok(protocol.scoringAndBenchmarks.ranges.beginner);
      assert.ok(protocol.scoringAndBenchmarks.ranges.developing);
      assert.ok(protocol.scoringAndBenchmarks.ranges.proficient);
      assert.ok(protocol.scoringAndBenchmarks.ranges.advanced);
      assert.equal(protocol.beginnerLeadUpGame.durationMinutes, 5);
      assert.ok(protocol.beginnerLeadUpGame.rules.length >= 3);
    }
  });

  it('Task 2 fallback classifies personal improvement curve, detects metric/rubric mismatches, and prescribes 1 drill + 1 measurable target', () => {
    const improved = buildStudentSkillProgressFallback({
      studentProfile: { age: 13, gender: 'Male', sport: 'football', skill: 'Slalom Dribble & Ball Control' },
      currentStandardizedScore: { testName: 'Slalom Dribble', score: 12.6, unit: 'seconds', lowerIsBetter: true },
      historicalTestScores: [
        { cycleLabel: 'Baseline', date: '2026-10-01', score: 15.0, unit: 'seconds', overallQualitativeAvg: 2.5 },
        { cycleLabel: 'Month 1', date: '2026-11-01', score: 13.8, unit: 'seconds', overallQualitativeAvg: 3.1 }
      ],
      mobileAiFitnessMetrics: { testName: 'SAI AI Agility Check', formStabilityScore: 86 },
      qualitativeRatings: {
        fb_ball_control: 2,
        fb_speed_dribbling: 4
      }
    });

    assert.equal(improved.trajectory, 'Significant Improvement');
    assert.ok(improved.curveDeltaPercent >= 15);
    assert.equal(improved.objectiveVsQualitativeCrossCheck.includes('Ball Control'), true);
    assert.equal(improved.objectiveVsQualitativeCrossCheck.includes('zero video stored'), true);
    assert.ok(improved.prescribedCorrectiveDrill.drillName.length > 3);
    assert.ok(improved.nextRetestTarget.targetScore.includes('seconds'));

    const plateaued = buildStudentSkillProgressFallback({
      studentProfile: { age: 11, gender: 'Female', sport: 'basketball', skill: 'Chest Pass' },
      currentStandardizedScore: { testName: 'AAHPERD Speed Pass', score: 16, unit: 'points', lowerIsBetter: false },
      historicalTestScores: [
        { cycleLabel: 'Baseline', date: '2026-11-01', score: 16, unit: 'points' }
      ],
      qualitativeRatings: { bb_passing_chest: 3 }
    });
    assert.equal(plateaued.trajectory, 'Plateaued');

    const attention = buildStudentSkillProgressFallback({
      studentProfile: { age: 15, gender: 'Male', sport: 'badminton', skill: 'Wall Volley' },
      currentStandardizedScore: { testName: 'Miller Wall Volley', score: 14, unit: 'hits', lowerIsBetter: false },
      historicalTestScores: [
        { cycleLabel: 'Baseline', date: '2026-11-01', score: 18, unit: 'hits' }
      ],
      qualitativeRatings: { bad_footwork_shadow: 2 }
    });
    assert.equal(attention.trajectory, 'Needs Focused Attention');
  });

  it('calls /api/ai/generate with gemini-4-hydrogen, omits sampling params & PII, and parses valid JSON for Task 1 & Task 2', async () => {
    const capturedBodies: any[] = [];
    const originalFetch = globalThis.fetch;

    globalThis.fetch = async (input: any, init?: any) => {
      const url = typeof input === 'string' ? input : input?.url || '';
      if (url.startsWith('/api/ai/generate')) {
        const body = JSON.parse(String(init?.body || '{}'));
        capturedBodies.push(body);
        const promptText = JSON.stringify(body.contents);
        if (promptText.includes('TASK 1')) {
          return new Response(
            JSON.stringify({
              text: JSON.stringify(
                buildStandardizedTestSetupFallback({
                  sport: 'football',
                  skillName: 'Slalom Dribble',
                  age: 13
                })
              )
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            text: JSON.stringify(
              buildStudentSkillProgressFallback({
                studentProfile: { age: 13, gender: 'Female', sport: 'football', skill: 'Slalom Dribble' },
                currentStandardizedScore: { testName: 'Slalom Dribble', score: 13.0, unit: 'seconds', lowerIsBetter: true },
                historicalTestScores: [{ cycleLabel: 'Baseline', date: '2026-11-01', score: 14.5, unit: 'seconds' }],
                qualitativeRatings: { fb_ball_control: 4 }
              })
            )
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return originalFetch(input, init);
    };

    try {
      const task1Res = await generateStandardizedTestSetupGuideline({
        sport: 'football',
        skillName: 'Slalom Dribble',
        age: 13,
        standardReference: 'FIFA Grassroots/TDS'
      });
      assert.ok(task1Res.officialTestName.includes('Slalom'));

      const task2Res = await evaluateStudentSkillProgress({
        studentProfile: { age: 13, gender: 'Female', sport: 'football', skill: 'Slalom Dribble' },
        currentStandardizedScore: { testName: 'Slalom Dribble', score: 13.0, unit: 'seconds', lowerIsBetter: true },
        historicalTestScores: [{ cycleLabel: 'Baseline', date: '2026-11-01', score: 14.5, unit: 'seconds' }],
        qualitativeRatings: { fb_ball_control: 4 },
        coachObservation: 'Parent phone +91 9876543210 emailed coach@school.edu.in after session.'
      });
      assert.equal(task2Res.trajectory, 'Significant Improvement');

      assert.equal(capturedBodies.length, 2);
      for (const reqBody of capturedBodies) {
        assert.equal(reqBody.model, 'gemini-4-hydrogen');
        assert.equal('temperature' in reqBody.config, false);
        assert.equal('topP' in reqBody.config, false);
        assert.equal(reqBody.config.responseMimeType, 'application/json');
        assert.ok(reqBody.config.responseSchema);
        assert.ok(reqBody.config.systemInstruction.includes('Head Sports Scientist'));
      }

      const task2Raw = JSON.stringify(capturedBodies[1]);
      assert.equal(task2Raw.includes('9876543210'), false);
      assert.equal(task2Raw.includes('coach@school.edu.in'), false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('wires Task 1 and Task 2 UI components into Coaching Academy screens', () => {
    const sportTemplatesSrc = fs.readFileSync(path.resolve('components/coaching/SportTemplates.tsx'), 'utf8');
    const assessmentEntrySrc = fs.readFileSync(path.resolve('components/coaching/AssessmentEntry.tsx'), 'utf8');
    const progressViewSrc = fs.readFileSync(path.resolve('components/coaching/SkillProgressView.tsx'), 'utf8');

    assert.equal(sportTemplatesSrc.includes('generateStandardizedTestSetupGuideline'), true);
    assert.equal(sportTemplatesSrc.includes('Standardized Test Setup'), true);
    assert.equal(assessmentEntrySrc.includes('evaluateStudentSkillProgress'), true);
    assert.equal(assessmentEntrySrc.includes('sportsScientistEvaluation'), true);
    assert.equal(progressViewSrc.includes('evaluateStudentSkillProgress'), true);
  });
});
