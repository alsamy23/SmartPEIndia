/**
 * CBSE Class 12 PE practical viva question bank with model answers.
 * Single source shared by the Practical Viva Assistant modal and the
 * /resources/cbse-class-12-pe-viva-questions SEO resource page.
 */
import type { VivaQuestionPrompt } from '../../types.ts';

export const VIVA_QUESTION_BANK: VivaQuestionPrompt[] = [
  // BASKETBALL
  {
    id: 'bb_1',
    category: 'Game',
    subCategory: 'Basketball',
    question: 'What is the standard height of the basketball rim from the court floor, and what are the court dimensions?',
    expectedAnswer: 'The rim is 3.05 meters (10 feet) high. Standard FIBA court dimensions are 28 meters in length by 15 meters in width.',
    marksWeight: 2
  },
  {
    id: 'bb_2',
    category: 'Game',
    subCategory: 'Basketball',
    question: 'Explain the "3-Second Rule", "5-Second Rule", and "24-Second Shot Clock Rule" in basketball.',
    expectedAnswer: '3-Second: Offensive player cannot stay in restricted key area for >3s. 5-Second: Closely guarded player must pass/shoot/dribble within 5s. 24-Second: Team must attempt field goal hitting rim within 24s of gaining possession.',
    marksWeight: 3
  },
  {
    id: 'bb_3',
    category: 'Game',
    subCategory: 'Basketball',
    question: 'What is the difference between a charging foul and a blocking foul?',
    expectedAnswer: 'Charging is an offensive foul where the ball-handler runs into a defender with established legal guarding position. Blocking is a defensive foul when defender moves into the path of an offensive driver without established position.',
    marksWeight: 2
  },
  // FOOTBALL / SOCCER
  {
    id: 'fb_1',
    category: 'Game',
    subCategory: 'Football',
    question: 'Explain the "Offside Rule" according to Law 11 of IFAB.',
    expectedAnswer: 'A player is in an offside position if they are nearer to the opponent’s goal line than both the ball and the second-last opponent at the instant the ball is played to them, unless in their own half.',
    marksWeight: 3
  },
  {
    id: 'fb_2',
    category: 'Game',
    subCategory: 'Football',
    question: 'What are the dimensions of the penalty box and the distance of the penalty spot from the goal line?',
    expectedAnswer: 'The penalty area extends 16.5m (18 yards) from each goalpost. The penalty spot is precisely 11 meters (12 yards) from the center of the goal line.',
    marksWeight: 2
  },
  // VOLLEYBALL
  {
    id: 'vb_1',
    category: 'Game',
    subCategory: 'Volleyball',
    question: 'What is the role and specific playing restrictions of a "Libero" in volleyball?',
    expectedAnswer: 'The Libero is a defensive specialist wearing a contrasting jersey. Restrictions: Cannot attack ball above net height, cannot block or attempt to block, cannot serve (under standard FIVB rules), and cannot set overhead in front of the attack line for an attack.',
    marksWeight: 3
  },
  {
    id: 'vb_2',
    category: 'Game',
    subCategory: 'Volleyball',
    question: 'What is the net height for senior Men and Women in volleyball?',
    expectedAnswer: 'Men: 2.43 meters (7 feet 11⅝ inches). Women: 2.24 meters (7 feet 4⅛ inches). Court dimensions: 18m x 9m with 3m attack line.',
    marksWeight: 2
  },
  // BADMINTON
  {
    id: 'bad_1',
    category: 'Game',
    subCategory: 'Badminton',
    question: 'What is the scoring system in standard BWF badminton, and explain the "setting" rule at 20-all.',
    expectedAnswer: 'Rally point system: Best of 3 games to 21 points. At 20-all, a side must lead by 2 clear points to win. At 29-all, the first side to score the 30th point wins the game.',
    marksWeight: 2
  },
  {
    id: 'bad_2',
    category: 'Game',
    subCategory: 'Badminton',
    question: 'What are the service fault rules regarding racket angle and contact height in badminton?',
    expectedAnswer: 'The shuttle must be contacted below 1.15 meters from the court surface (or below lowest rib under older rules), and the racket shaft must be pointing in a downward direction during contact.',
    marksWeight: 2
  },
  // CRICKET
  {
    id: 'cr_1',
    category: 'Game',
    subCategory: 'Cricket',
    question: 'Name and explain at least 5 ways a batsman can be dismissed in cricket.',
    expectedAnswer: '1. Bowled, 2. Caught, 3. Leg Before Wicket (LBW), 4. Run Out, 5. Stumped, 6. Hit Wicket, 7. Obstructing the field, 8. Timed Out, 9. Hit the ball twice.',
    marksWeight: 3
  },
  // KHO-KHO & KABADDI
  {
    id: 'kk_1',
    category: 'Game',
    subCategory: 'Kho-Kho / Kabaddi',
    question: 'Explain the "Chaser" direction rule in Kho-Kho and the "Bonus Line / Baulk Line" in Kabaddi.',
    expectedAnswer: 'Kho-Kho: Once a active chaser chooses a direction past the cross lane, they cannot change direction without touching the pole. Kabaddi: Raider must cross the Baulk Line for a valid raid; touching foot past Bonus Line with trailing foot in air scores bonus point.',
    marksWeight: 3
  },
  // YOGA ASANAS
  {
    id: 'yo_1',
    category: 'Yoga',
    subCategory: 'Diabetes & Obesity Asanas',
    question: 'Which asana is considered most beneficial for stimulating the pancreas in diabetes, and what are its contraindications?',
    expectedAnswer: 'Ardha Matsyendrasana (Half Lord of the Fishes Pose) or Bhujangasana / Mandukasana. Contraindications: Pregnant women, people with severe spinal injury, peptic ulcers, or recent abdominal surgery must avoid.',
    marksWeight: 3
  },
  {
    id: 'yo_2',
    category: 'Yoga',
    subCategory: 'Asthma & Hypertension',
    question: 'Explain how Gomukhasana and Sukhasana assist individuals suffering from Asthma.',
    expectedAnswer: 'Gomukhasana expands the ribcage, stretches intercostal muscles, and improves lung vital capacity. Sukhasana calms the autonomic nervous system, promoting diaphragmatic deep oxygenation.',
    marksWeight: 2
  },
  {
    id: 'yo_3',
    category: 'Yoga',
    subCategory: 'Postural Alignment',
    question: 'Describe Trikonasana (Triangle Pose) and list its therapeutic benefits for physical posture.',
    expectedAnswer: 'Student stands wide, arms parallel, bending sideways to touch ankle while looking up at opposite hand. Benefits: Corrects scoliosis, strengthens hamstrings, improves lateral spinal flexibility and core stability.',
    marksWeight: 2
  },
  // FITNESS & KHELO INDIA
  {
    id: 'fit_1',
    category: 'Fitness',
    subCategory: 'Khelo India Protocols',
    question: 'What physical component does the "Sit and Reach" test measure, and why must knees remain locked?',
    expectedAnswer: 'Measures hamstring and lower back (lumbar spine) flexibility. Knees must remain flat against the floor to isolate posterior chain muscle length rather than allowing knee flexion to artificially extend reach.',
    marksWeight: 2
  },
  {
    id: 'fit_2',
    category: 'Fitness',
    subCategory: 'Khelo India Protocols',
    question: 'What is the protocol difference between the Partial Curl-Ups test and standard Push-Ups?',
    expectedAnswer: 'Partial Curl-Ups test core abdominal muscular endurance by sliding fingertips 10cm forward on a mat. Push-Ups test upper body pectoral/triceps muscular strength and endurance in a 60s cadence trial.',
    marksWeight: 2
  },
  // GENERAL PE THEORY
  {
    id: 'pe_1',
    category: 'General PE',
    subCategory: 'Sports Injuries & Biomechanics',
    question: 'What does the PRICE / PRICER protocol stand for in acute sports injury management?',
    expectedAnswer: 'P: Protect, R: Rest, I: Ice (cryotherapy), C: Compression, E: Elevation, R: Referral / Rehabilitation.',
    marksWeight: 2
  },
  {
    id: 'pe_2',
    category: 'General PE',
    subCategory: 'Planning & Tournaments',
    question: 'What is a "Bye" in a single knockout tournament, and how is the number of Byes calculated?',
    expectedAnswer: 'A Bye is an advantage given to a team to advance to the next round without playing in round 1. Formula: Number of Byes = Next highest power of 2 minus total number of participating teams (2ⁿ - N).',
    marksWeight: 3
  }
];
