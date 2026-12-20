import type { GameSpec } from './recordFileGamesSpecsA.ts';

export const GAME_SPECS_PART_B: GameSpec[] = [
  {
    name: 'Kabaddi',
    slug: 'kabaddi',
    surfaceLabel: 'Court',
    origin: 'Ancient indigenous Indian contact team sport originating in Tamil Nadu and across the Indian subcontinent; modern rules were framed in Maharashtra in 1921.',
    governingWorld: 'IKF (International Kabaddi Federation, founded 2004).',
    governingIndia: 'AKFI (Amateur Kabaddi Federation of India, founded 1973; earlier KFI 1950).',
    indiaHistory: 'Demonstrated at the 1936 Berlin Olympics. Included in the 1951 & 1982 Asian Games as demonstration and as a regular medal sport from 1990 (Beijing).',
    olympicNote: 'Demonstrated at 1936 Berlin Olympics; India is the most successful nation at the Asian Games (men and women).',
    playersPerTeam: '12 squad players (7 on court at a time, 5 substitutes).',
    matchDuration: 'Men: 40 min (20-5-20); Women & Juniors: 30 min (15-5-15).',
    scoringUnit: 'Points (1 per touch/tackle, 1 bonus point, 2 extra Lona points for All-Out).',
    dimensionsSummary: 'Men: 13 m × 10 m; Women & Juniors: 12 m × 8 m.',
    dimensionsRows: [
      ['Court Size (Men)', '13 m × 10 m', 'Includes 1 m lobbies on sides'],
      ['Court Size (Women / Junior)', '12 m × 8 m', 'Includes 1 m lobbies on sides'],
      ['Lobby Width (each side)', '1 m (100 cm)', 'Active only after a struggle/touch'],
      ['Baulk Line (from Mid Line)', '3.75 m (Men) / 3 m (Women)', 'Raider must cross to make raid valid'],
      ['Bonus Line (from Baulk Line)', '1 m (100 cm)', 'Active when ≥ 6 defenders on court'],
      ['End Line (from Mid Line)', '6.50 m (Men) / 6 m (Women)', 'Back boundary of each half'],
      ['Sitting Block (each side)', '1 m × 8 m (Men) / 1 m × 6 m (Women)', '2 m behind the end line']
    ],
    equipment: [
      'Cushioned interlocking kabaddi mats (indoor) or levelled soft clay/earth court (outdoor)',
      'Measuring tape and chalk/tape for crisp 5 cm boundary lines',
      'Two stopwatches, whistle, scoreboard, and 30-second raid timer',
      'Warning cards (Green warning, Yellow 2-min suspension, Red send-off)',
      'Non-slip kabaddi shoes (on mat), numbered jersey, and tight-fit shorts'
    ],
    rules: [
      'One raider enters the opponent’s half holding a clear, continuous aloud cant “Kabaddi, Kabaddi…” in a single breath without stopping.',
      'Each raid lasts a maximum of 30 seconds; the raider must cross the baulk line (3.75 m men / 3 m women) with one foot completely across and the other in the air.',
      'The 1 m side lobbies become part of the playing court ONLY after a physical touch or struggle occurs.',
      'To score, the raider tags one or more defenders and returns safely across the mid line before losing the cant.',
      'If 6 or 7 defenders are on court, the raider can score 1 Bonus point by crossing the bonus line completely with one foot while the other foot is in the air.',
      'Super Tackle gives 2 points to the defending team when 3 or fewer defenders tackle a raider. All-Out awards 2 extra Lona points.',
      'If a team plays two consecutive empty raids (no point), the third is a Do-or-Die raid where the raider must score or be declared out.'
    ],
    skills: [
      {
        name: 'Hand Touch (Running & Turning)',
        shortName: 'Hand Touch',
        focus: 'Quick raiding touch to score a safe point',
        steps: [
          'Cross the mid line into the opponent’s court in a low, balanced athletic crouch while maintaining the cant.',
          'Move briskly across the baulk line using quick side-steps and light footwork to keep defenders guessing.',
          'Fake toward one defender, then shift weight sharply and lunge forward extending the lead arm with an open hand.',
          'Brush the defender’s shoulder, arm, or waist lightly and sprint straight back across the mid line without lingering.'
        ],
        benefits: [
          'Safest high-percentage raiding skill for scoring regular points.',
          'Develops explosive lunging speed and breath control.',
          'Sharpens timing and reading of defender spacing.'
        ],
        safety: [
          'Keep nails trimmed short so fingers do not scratch opponents.',
          'Touch with an open hand — never push, slap, or grab hair/clothes.',
          'Warm up groins, knees, and shoulders before raiding.'
        ],
        draw: [
          'Draw a raider lunging low across the baulk line with an extended hand touching a corner defender.',
          'Show speech bubble “Kabaddi…” and quick escape arrow toward the mid line.',
          'Label Mid Line, Baulk Line (3.75 m / 3 m), Low Lunge, Open-Hand Touch, and Escape Path.'
        ],
        labels: ['Mid Line', 'Baulk Line', 'Low Lunge', 'Open-Hand Touch', 'Cant: “Kabaddi…”'],
        viva: [
          ['What is a “cant” in Kabaddi?', 'Continuous, clear repetition of the word “Kabaddi” in a single breath without pausing.'],
          ['What is the distance of the baulk line from the mid line?', '3.75 m for men and 3 m for women/juniors.'],
          ['What is the maximum duration of one raid?', '30 seconds.'],
          ['When does the side lobby become active?', 'Only after a legal touch or struggle between raider and defender.'],
          ['How many points are awarded for a single hand touch?', '1 point per defender touched and safely returned.']
        ]
      },
      {
        name: 'Toe Touch (Raiding)',
        shortName: 'Toe Touch',
        focus: 'Surprising a defender with a sudden low foot reach',
        steps: [
          'Shuffle smoothly in front of the cover or corner defender with hips low and head facing slightly away to disguise intent.',
          'Step the rear foot firmly as an anchor inside the court.',
          'Shoot the front leg straight and rapidly forward along the floor, pointing the toes toward the defender’s ankle or shin.',
          'Withdraw the leg immediately and spring back toward the mid line before the defender can grab the ankle.'
        ],
        benefits: [
          'Catches stationary defenders off guard from longer reach.',
          'Improves hamstring flexibility and leg speed.',
          'Keeps the raider’s upper body safely away from tackles.'
        ],
        safety: [
          'Touch swiftly with the toe/shoe tip — never kick hard into a defender’s shin.',
          'Stretch hamstrings and ankles thoroughly before practicing.',
          'Avoid slippery surfaces to protect the groin.'
        ],
        draw: [
          'Draw a raider sliding the lead foot swiftly forward to tap a defender’s ankle with an immediate pullback arrow.',
          'Label Anchor Back Foot, Fast Extended Toe, Target Ankle, and Quick Recovery.'
        ],
        labels: ['Low Hip Stance', 'Anchor Foot', 'Fast Toe Reach', 'Defender Ankle', 'Pull-Back Arrow'],
        viva: [
          ['Is touching a defender with the toe legal?', 'Yes, a light toe touch is a legal raiding touch (kicking is a foul).'],
          ['Which body part of the defender is normally targeted?', 'The front foot, ankle, or lower shin.'],
          ['What must the raider do immediately after a toe touch?', 'Pull the foot back and return to the mid line before getting caught.'],
          ['Which counter-skill stops a toe touch?', 'Ankle hold by the corner defender.'],
          ['How is a bonus point scored with the foot?', 'Crossing the bonus line with one foot while the other foot is in the air (with 6–7 defenders).']
        ]
      },
      {
        name: 'Ankle Hold (Defence)',
        shortName: 'Ankle Hold',
        focus: 'Classic corner defender skill to stop a moving raider',
        steps: [
          'Stand low at the corner with knees bent, feet ready, and eyes locked on the raider’s lead ankle (especially on a bonus or toe touch).',
          'Step in low and close the moment the raider places full weight on the front foot.',
          'Cup both hands tightly around the ankle (thumbs facing down/wrapped securely) and pull the ankle upward and toward the chest.',
          'Keep elbows tucked and twist slightly inward while teammates rush in to complete the tackle safely.'
        ],
        benefits: [
          'One of the strongest individual defensive skills in Kabaddi.',
          'Builds grip strength, core stability, and fearless reaction speed.',
          'Prevents bonus points and turns defence into attack.'
        ],
        safety: [
          'Never twist a raider’s knee violently or dive from behind onto the knee joint.',
          'Keep head to the side of the leg (not straight under a moving knee).',
          'Practice slowly on cushioned mats before full speed.'
        ],
        draw: [
          'Draw a corner defender dropping low to grip the raider’s ankle with both hands and lifting upward toward the body.',
          'Label Low Corner Stance, Two-Hand Ankle Grip, Pull Upward & Inward, and Support Chain.'
        ],
        labels: ['Low Stance', 'Both Hands on Ankle', 'Pull Up & In', 'Head Safe to Side', 'Team Support'],
        viva: [
          ['Which defending position most commonly executes an ankle hold?', 'The left or right corner defender.'],
          ['Why lift the ankle upward after gripping it?', 'To break the raider’s balance so they cannot push toward the mid line.'],
          ['How many points is a Super Tackle worth?', '2 points (when 3 or fewer defenders are on court).'],
          ['Is grabbing the raider’s jersey or shorts legal?', 'No, holding clothing or hair is illegal.'],
          ['How many extra points are scored for an All-Out (Lona)?', '2 bonus points.']
        ]
      },
      {
        name: 'Thigh Hold & Chain Hold (Defence)',
        shortName: 'Thigh Hold',
        focus: 'Stopping a charging raider around both thighs or with a partner chain',
        steps: [
          'Keep knees bent and arms slightly forward in the cover position, watching the raider’s hips (not the fakes).',
          'As the raider lunges forward, drive your shoulder safely toward the upper thigh while keeping the head up behind/beside the hip.',
          'Wrap both arms tightly around the raider’s thigh(s) and clasp hands firmly together, pulling the raider off balance.',
          'In Chain Hold: lock wrists with the neighbouring defender to block the raider’s escape lane without leaving a gap.'
        ],
        benefits: [
          'Effective against fast, powerful raiders entering mid-court.',
          'Strengthens teamwork, lower-body drive, and upper-back hold.',
          'Controls the central zone cleanly.'
        ],
        safety: [
          'Never hold around the neck or face (strict safety foul).',
          'Keep neck neutral and head to the outside of the hip.',
          'Break grips cleanly as soon as the referee blows the whistle.'
        ],
        draw: [
          'Draw a cover defender wrapping both arms around the raider’s thigh with head safe to the side, plus a mini Chain Hold pair locking wrists.',
          'Label Eyes on Hips, Arms Wrapped Around Thigh, Head to Side (Safe), and Locked Wrist Chain.'
        ],
        labels: ['Watch Hips', 'Wrap Around Thigh', 'Head Safe Outside', 'No Neck Hold', 'Chain Support'],
        viva: [
          ['Where should the defender look before a thigh hold?', 'At the raider’s hips/waist (because eyes and hands can fake).'],
          ['Which body part must NEVER be grabbed during a tackle?', 'The neck, face, throat, hair, or clothing.'],
          ['What is a chain hold?', 'Two or more defenders locking hands/wrists together to corner and tackle a raider.'],
          ['When is a tackle declared successful?', 'When the raider is held down until they lose their cant without crossing the mid line.'],
          ['How many defenders play on a full Kabaddi team?', '7 defenders on court at the start.']
        ]
      }
    ],
    terms: [
      ['Cant', 'Continuous chanting of “Kabaddi” in one breath during a raid.'],
      ['Baulk Line', 'Line 3.75 m (men) / 3 m (women) from mid line that makes a raid valid.'],
      ['Bonus Line', 'Line 1 m behind baulk line; scores 1 point when 6–7 defenders play.'],
      ['Lobby', '1 m side strip that becomes active only after a touch or struggle.'],
      ['Lona', '2 extra points awarded when all 7 opponents are declared out.'],
      ['Super Tackle', '2 points earned by tackling a raider with 3 or fewer defenders.'],
      ['Do-or-Die Raid', 'Third consecutive raid after two empty raids; must score or be out.'],
      ['Pursuit', 'Immediate counter-raid chasing a retreating opponent before they settle.']
    ],
    playersRows: [
      ['Anup Kumar', 'India', 'Arjuna Awardee (2012); led India to 2016 World Cup gold'],
      ['Ajay Thakur', 'India', 'Padma Shri (2019) & Arjuna Awardee; star Indian raider'],
      ['Pardeep Narwal', 'India', 'All-time record raid-point scorer in Pro Kabaddi League'],
      ['Pawan Sehrawat', 'India', 'Arjuna Awardee; captain of 2022 Asian Games gold team'],
      ['Tejaswini Bai / Mamatha Poojari', 'India', 'Arjuna Awardees; Asian Games & World Cup gold winners'],
      ['Sahanand Shetty / Ritu Negi', 'India', 'Ritu Negi led India women to 2022 Asian Games gold (Arjuna)'],
      ['Fazel Atrachali', 'Iran (World)', 'Renowned international left-corner defender'],
      ['Jang Kun Lee', 'South Korea (World)', 'Asian Games silver medallist and top international raider']
    ],
    tournamentsRows: [
      ['Kabaddi World Cup', 'World', 'Global championship run by IKF (India dominant)'],
      ['Asian Games Kabaddi', 'Asia', 'Medal sport since 1990 (men) and 2010 (women)'],
      ['Asian Kabaddi Championship', 'Asia', 'Continental championship'],
      ['Senior National Championship', 'India', 'Annual AKFI inter-state championship'],
      ['Pro Kabaddi League (PKL)', 'India', 'Premier professional mat league (since 2014)'],
      ['Federation Cup', 'India', 'Top-eight state teams annual event'],
      ['SGFI & CBSE Nationals', 'School (India)', 'School tournaments using Fixed match order']
    ],
    generalViva: [
      ['What is the court size for men and women in Kabaddi?', 'Men: 13 m × 10 m; Women & Juniors: 12 m × 8 m.'],
      ['How many players are on the court per team?', '7 players on court (12 in squad).'],
      ['What is the match duration for men and women?', 'Men: 40 min (20-5-20); Women: 30 min (15-5-15).'],
      ['What is the width of each side lobby?', '1 metre (active only after a touch/struggle).'],
      ['When is a Bonus point available?', 'Only when 6 or 7 defenders are on the court.']
    ]
  },
  {
    name: 'Athletics (Track & Field)',
    slug: 'athletics',
    surfaceLabel: 'Track & Field',
    origin: 'Track and field stems from the ancient Greek Olympic Games (776 BCE, the stade sprint). Modern athletics was codified in England in the mid-19th century.',
    governingWorld: 'World Athletics (founded 1912 as IAAF; headquarters in Monaco).',
    governingIndia: 'AFI (Athletics Federation of India, founded 1946).',
    indiaHistory: 'Norman Pritchard won two silver medals at Paris 1900. Milkha Singh (1960), P. T. Usha (1984), and Neeraj Chopra (Tokyo 2020 gold, Paris 2024 silver) inspired India.',
    olympicNote: 'Core sport of every modern Summer Olympic Games since Athens 1896.',
    playersPerTeam: 'Individual events (1 athlete) and Relay teams (4 athletes per team: 4×100 m, 4×400 m).',
    matchDuration: 'Single races (seconds to hours) or 3–6 field-event trials per athlete.',
    scoringUnit: 'Time (seconds/minutes) for track events; Distance/Height (metres & cm) for field events.',
    dimensionsSummary: 'Standard oval: 400 m (8 lanes × 1.22 m wide; two 84.39 m straights; curve radius 36.50 m).',
    courtNote: 'Important note: 400 m track marking is NOT compulsory in the standard 3-practical CBSE Record File. Draw it here only if you chose Athletics (Track & Field) as your Practical 3 sport.',
    dimensionsRows: [
      ['Track Inner Lane (Lane 1)', '400 m (30 cm inside kerb)', 'Measured 20 cm if no kerb'],
      ['Straight Length (each)', '84.39 m', 'Two parallel straights'],
      ['Curve Radius (inner kerb)', '36.50 m', 'Running radius 36.80 m'],
      ['Lane Width & Count', '1.22 m × 8 lanes', 'Line width 5 cm (0.05 m)'],
      ['Relay Exchange Zone', '30 m (including fly zone)', 'Baton 28–30 cm long, ≥ 50 g'],
      ['Long Jump Pit & Board', 'Min 9 m × 2.75 m sand pit', 'Takeoff board 1.22 m × 20 cm'],
      ['Shot Put Circle & Sector', '2.135 m diameter; 34.92°', 'Stopboard 1.21–1.23 m × 10 cm'],
      ['High Jump Landing Mat', 'Min 6 m × 4 m × 70 cm', 'Crossbar 4.00 m long']
    ],
    equipment: [
      'Starting blocks (for sprints ≤ 400 m), digital stopwatch, clapper/starting gun, finish tape',
      'Relay batons (28–30 cm long, 12–13 cm circumference, min 50 g)',
      'Long jump takeoff board (1.22 m × 20 cm), raked sand pit, and 50 m steel/fibreglass tape',
      'Shot put iron ball (men 7.26 kg, women 4 kg, U-18 boys 5 kg, U-18 girls 3 kg)',
      'Running shoes/spikes, hurdles (adjustable heights), measuring cone flags, and lap bell'
    ],
    rules: [
      'Sprints up to 400 m run entirely inside assigned lanes using staggered starts so every athlete covers the exact same distance.',
      'A runner’s finish time is recorded the exact moment the torso (chest/abdomen — not head, arms, or legs) crosses the vertical finish line.',
      'In a 4×100 m relay, the baton must be passed strictly inside the 30 m exchange zone without throwing it.',
      'A false start occurs when a sprinter leaves the blocks before the gun (in senior rules, 1 false start disqualifies the athlete).',
      'In Long Jump, stepping past the takeoff board’s plasticine line is a foul; measurement is taken from the takeoff edge to the nearest break in the sand.',
      'In Shot Put, the shot must rest close to the neck/chin and be pushed (not thrown) from inside the 2.135 m circle; exit from the rear half only.',
      'Field events award 3 qualifying trials plus 3 final trials to the top 8 athletes.'
    ],
    skills: [
      {
        name: 'Crouch Start (Sprinting)',
        shortName: 'Crouch Start',
        focus: 'Explosive launch for 100 m, 200 m, and 400 m sprints',
        steps: [
          '“On Your Marks”: Place hands shoulder-width just behind the start line on thumbs and index fingers (bridge shape); kneel on the back knee with feet in blocks.',
          'Keep head relaxed in line with the spine, looking down about 50 cm ahead of the line.',
          '“Set”: Lift the hips smoothly slightly higher than the shoulders; front knee at ~90°, rear knee at ~120°; hold completely still.',
          '“GO!”: Push powerfully off both blocks, drive the arms vigorously, stay leaning low for the first 10–15 m, then gradually rise into upright sprinting.'
        ],
        benefits: [
          'Maximises horizontal acceleration off the start line.',
          'Builds explosive leg power and reaction time.',
          'Essential for every sprint up to 400 m and first leg of relays.'
        ],
        safety: [
          'Check starting blocks are pinned securely so they cannot slip.',
          'Complete dynamic warm-up and 3–4 progressive strides before maximum starts.',
          'Stay strictly inside your assigned lane.'
        ],
        draw: [
          'Draw three sequential side-view stick figures behind the start line: “On Your Marks”, “Set” (90°/120° angles), and “Go!” (45° drive).',
          'Label Start Line, On Your Marks, Set (Hips Up, 90°/120°), and Go! (45° Drive).'
        ],
        labels: ['Start Line', 'On Your Marks', 'Set (90° / 120°)', 'Hips Above Shoulders', 'Go! Drive Phase'],
        viva: [
          ['What are the three commands of a sprint start?', '“On your marks”, “Set”, and the gun / “Go!”.'],
          ['What is the front and rear knee angle in “Set”?', 'Approximately 90° (front) and 120° (rear).'],
          ['Name the three types of crouch start.', 'Bunch (bullet) start, Medium start, and Elongated start.'],
          ['Which body part stops the clock at the finish line?', 'The torso (chest/trunk).'],
          ['For which races is a crouch start used?', 'Sprints up to and including 400 m (and 4×100 / 4×400 first leg).']
        ]
      },
      {
        name: 'Baton Exchange (4×100 m Relay)',
        shortName: 'Baton Exchange',
        focus: 'Smooth non-visual upsweep/downsweep pass inside 30 m zone',
        steps: [
          'Incoming runner sprints hard while carrying the baton in one hand; outgoing runner starts at top speed when the teammate hits a pre-measured check-mark.',
          'Inside the 30 m exchange zone, the incoming runner shouts “HAND!” as they close within arm’s reach.',
          'Outgoing runner extends the receiving arm back smoothly with an open inverted “V” palm without looking back (non-visual exchange).',
          'Incoming runner places the baton firmly upward (upsweep) or downward (downsweep) into the open hand and stays in lane until clear.'
        ],
        benefits: [
          'Keeps the baton moving near full sprint speed without slowing down.',
          'Teaches precision timing and team trust.',
          'Saves crucial tenths of a second in relay finals.'
        ],
        safety: [
          'Never throw or toss the baton to a teammate.',
          'After passing, jog straight inside your own lane until other runners pass.',
          'Check the lane and check-mark tape before racing.'
        ],
        draw: [
          'Draw a 30 m lane zone with outgoing runner reaching back and incoming runner passing the 28–30 cm baton.',
          'Label 30 m Exchange Zone, Check-Mark, Non-Visual Reach, Upsweep/Downsweep, and Baton (28–30 cm).'
        ],
        labels: ['30 m Exchange Zone', 'Incoming Runner', 'Shout “HAND!”', 'Open Palm (No Look)', 'Outgoing Runner'],
        viva: [
          ['What is the length of a 4×100 m relay exchange zone?', '30 metres (previously 20 m + 10 m acceleration).'],
          ['What are the two main baton exchange methods?', 'Upsweep and downsweep (both non-visual in 4×100 m).'],
          ['Give the length and minimum weight of a baton.', '28–30 cm long, minimum 50 grams.'],
          ['What happens if the baton is dropped?', 'Only the athlete who dropped it may pick it up without obstructing others.'],
          ['Where is a visual exchange usually used?', 'In the 4×400 m relay (when incoming runners are fatigued).']
        ]
      },
      {
        name: 'Long Jump (Sail Technique)',
        shortName: 'Long Jump',
        focus: 'Converting runway speed into horizontal distance into the sand',
        steps: [
          'Approach: Run smoothly and accelerate along the runway (typically 12–16 strides for school athletes) hitting max controllable speed.',
          'Takeoff: Plant the takeoff foot flat on the 20 cm board (do not cross the front line), drive the free knee and arms sharply upward.',
          'Flight (Sail): Bring both legs straight forward in front of the hips with arms reaching forward toward the toes.',
          'Landing: Touch heels together in the sand, bend knees, and push the hips and chest forward past the heel marks (do not fall backward!).'
        ],
        benefits: [
          'Develops sprint speed, explosive takeoff strength, and air control.',
          'Builds strong rhythm and accurate spatial stride judgment.',
          'Classic school track-and-field event for all ages.'
        ],
        safety: [
          'Rake the sand pit deep, soft, and completely level before every jump.',
          'Ensure the runway is dry and no student stands inside the landing pit.',
          'Always walk out forward after landing so you do not ruin your mark.'
        ],
        draw: [
          'Draw a 4-phase diagram: Approach Runway → Takeoff Board (1.22 m × 20 cm) → Flight Arc (Sail) → Sand Pit Landing.',
          'Label Approach, Takeoff Board (No Foul), Flight Arc, Heels-First Landing, and Measured Distance (m).'
        ],
        labels: ['Approach Runway', 'Takeoff Board (20 cm)', 'Sail Flight Arc', 'Heels First', 'Measured Distance (m)'],
        viva: [
          ['What are the four phases of the long jump?', 'Approach, Takeoff, Flight, and Landing.'],
          ['How wide is the takeoff board?', '20 cm wide (1.22 m long).'],
          ['From where to where is a long jump measured?', 'From the front edge of the takeoff board to the nearest mark made in the sand by any body part.'],
          ['When is a jump declared a foul?', 'If the athlete’s toe crosses the plasticine line, takes off beside the board, or walks back through the pit.'],
          ['Name two advanced flight styles.', 'Hang technique and Hitch-kick technique.']
        ]
      },
      {
        name: 'Shot Put (Standing / Glide)',
        shortName: 'Shot Put',
        focus: 'Pushing the metal shot safely from the 2.135 m circle',
        steps: [
          'Hold the shot at the base of the three middle fingers (not flat in the palm), tucked snugly against the side of the neck/jaw with elbow up at ~45°.',
          'Stand sideways at the front of the 2.135 m circle (or glide backward from the rear) with knees bent and weight over the back leg.',
          'Drive the hips and chest explosively upward and forward toward the 34.92° landing sector (“chin-knee-toe” alignment).',
          'Push the shot straight out at an angle of ~40°–42° with a strong wrist flick; stay behind the stopboard and exit only from the rear half after it lands.'
        ],
        benefits: [
          'Builds explosive leg, hip, core, shoulder, and triceps power.',
          'Teaches sequential force transfer from ground to fingertips.',
          'Strengthens full-body balance inside a tight circle.'
        ],
        safety: [
          'Never stand inside or walk across the 34.92° throwing sector during practice.',
          'Always carry the shot back to the circle — never throw it back.',
          'Use age-appropriate weight (5 kg U-18 boys, 3 kg U-18 girls, 7.26 kg men, 4 kg women).'
        ],
        draw: [
          'Draw the 2.135 m throwing circle with stopboard and 34.92° landing sector, plus side view showing 40°–42° release angle.',
          'Label Circle (Ø 2.135 m), Stopboard, Shot at Neck, 40°–42° Release, Sector (34.92°), and Rear Exit.'
        ],
        labels: ['Circle (Ø 2.135 m)', 'Shot at Neck', 'Release 40°–42°', 'Sector (34.92°)', 'Exit Rear Half'],
        viva: [
          ['What is the weight of the shot for senior men and women?', '7.26 kg for men and 4 kg for women.'],
          ['What is the diameter of the shot put circle?', '2.135 metres (7 feet).'],
          ['What is the angle of the shot put landing sector?', '34.92 degrees.'],
          ['From which half of the circle must the athlete exit?', 'The rear half, only after the shot touches the ground.'],
          ['What is the ideal release angle for maximum distance?', 'Approximately 40° to 42°.']
        ]
      }
    ],
    terms: [
      ['Stagger', 'Forward offset in outer lanes so curved-race distances stay equal.'],
      ['Kerb', '5 cm raised inner border around the 400 m track.'],
      ['Baton', 'Hollow tube (28–30 cm) passed between relay runners.'],
      ['False Start', 'Moving from the starting blocks before the starter’s gun fires.'],
      ['Takeoff Board', '1.22 m × 20 cm wooden board with foul-check line for jumps.'],
      ['Sector', 'V-shaped throwing landing zone (34.92° for shot put/discus).'],
      ['Lap Bell', 'Bell rung to signal the final lap of a distance race.'],
      ['Photo Finish', 'High-speed finish-line camera determining exact torso arrival.']
    ],
    playersRows: [
      ['Neeraj Chopra', 'India', 'Tokyo 2020 Olympic gold & Paris 2024 silver (Javelin); World Champion'],
      ['Milkha Singh', 'India', '“Flying Sikh”; 4-time Asian Games gold; 4th at 1960 Olympics 400 m'],
      ['P. T. Usha', 'India', '“Payyoli Express”; 4 Asian Games golds; President of IOA'],
      ['Anju Bobby George', 'India', '2003 World Championships bronze medallist (Long Jump)'],
      ['Avinash Sable', 'India', 'National record holder (3000 m steeplechase); Asian Games gold'],
      ['Usain Bolt', 'Jamaica (World)', 'World record 100 m (9.58 s) & 200 m (19.19 s); 8 Olympic golds'],
      ['Jesse Owens', 'USA (World)', 'Won 4 Olympic gold medals at 1936 Berlin Games'],
      ['Shelly-Ann Fraser-Pryce', 'Jamaica (World)', 'Multiple Olympic & World sprint champion']
    ],
    tournamentsRows: [
      ['Summer Olympic Games', 'World', 'Flagship athletics competition every 4 years'],
      ['World Athletics Championships', 'World', 'Biennial global championship'],
      ['Diamond League', 'World', 'Annual elite international track & field series'],
      ['Asian Games & Asian Champs', 'Asia', 'Premier continental athletics events'],
      ['National Inter-State Champs', 'India', 'Annual senior AFI championship'],
      ['Federation Cup Athletics', 'India', 'Key Indian national qualification meet'],
      ['SGFI & CBSE National Athletics', 'School (India)', 'Inter-school meets run on Fixed match order']
    ],
    generalViva: [
      ['What is the standard length of an athletic track?', '400 metres (two 84.39 m straights + two 115.61 m curves).'],
      ['What is the standard width of one lane?', '1.22 metres.'],
      ['Give the stagger formula for one full 400 m turn.', '[w(n − 1) − 0.10] × 2π, where w = 1.22 m and n = lane number.'],
      ['Who won India’s first Olympic track-and-field gold medal?', 'Neeraj Chopra in Men’s Javelin Throw (Tokyo 2020, 87.58 m).'],
      ['Is 400 m track marking compulsory in the CBSE Record File?', 'No, it is only needed if a student chooses Athletics for Practical 3.']
    ]
  },
  {
    name: 'Table Tennis',
    slug: 'table-tennis',
    surfaceLabel: 'Table',
    origin: 'Originated in Victorian England in the 1880s as an indoor parlour game nicknamed “Ping-Pong” or “Gossima”.',
    governingWorld: 'ITTF (International Table Tennis Federation, founded 1926).',
    governingIndia: 'TTFI (Table Tennis Federation of India, founded 1926 — a founding member of ITTF).',
    indiaHistory: 'India hosted the first World Table Tennis Championships in Asia (Bombay, 1952). Achanta Sharath Kamal and Manika Batra have won multiple Commonwealth & Asian medals.',
    olympicNote: 'Introduced as an Olympic sport at Seoul 1988.',
    playersPerTeam: '1 per side (Singles) or 2 per side (Doubles / Mixed Doubles, hitting alternately).',
    matchDuration: 'Best of 5 or best of 7 games; each game is played to 11 points (win by 2 at 10–10).',
    scoringUnit: 'Points (11 points per game; service alternates every 2 points, or every 1 point at deuce).',
    dimensionsSummary: 'Table 2.74 m long × 1.525 m wide × 76 cm high; net 15.25 cm high.',
    dimensionsRows: [
      ['Table Length × Width', '2.74 m × 1.525 m', '274 cm × 152.5 cm (9 × 5 ft)'],
      ['Table Height from Floor', '76 cm (0.76 m)', 'Flat, matte dark surface'],
      ['White Border Line Width', '2 cm (20 mm)', 'All 4 top edges'],
      ['Centre Line (Doubles)', '3 mm wide', 'White line lengthwise'],
      ['Net Height × Length', '15.25 cm × 1.83 m', '15.25 cm overhang each side'],
      ['Ball Diameter & Weight', '40 mm (4 cm) · 2.7 g', 'White or orange plastic (3-star)'],
      ['Playing Area (recommended)', '14 m × 7 m (min 5 m ceiling)', '8–10 m × 5 m for schools']
    ],
    equipment: [
      'Standard table (2.74 m × 1.525 m × 76 cm) with uniform bounce (23 cm rebound from 30 cm drop)',
      'Net assembly (1.83 m long, 15.25 cm high) clamped firmly on both sides',
      'Racket (blade/paddle): ≥ 85% natural wood, two contrasting rubber sides (one black, one bright colour such as red/blue/green)',
      'Table tennis ball: 40 mm diameter, 2.7 g weight, matte white or orange plastic',
      'Non-marking indoor shoes, flip scoreboard, and towel'
    ],
    rules: [
      'Each game goes to 11 points; at 10–10 (deuce), players must lead by 2 points and alternate service after every single point.',
      'During normal play, service changes after every 2 points regardless of who wins the rally.',
      'Legal Service: Rest the ball on a flat open palm behind the end line above table level, toss it nearly vertically at least 16 cm high without spin, and hit it as it falls so it bounces once on your side, clears the net, and bounces once on the opponent’s side.',
      'A “Let” serve touches the top of the net and lands legally; it is replayed with no point awarded.',
      'The ball may NOT be volleyed (hit before it bounces on your side of the table).',
      'Never rest or touch the playing surface with the free hand while the ball is in play (point to opponent).',
      'In doubles, serves must go diagonally from right half-court to opponent’s right half-court, and partners hit strictly alternately.'
    ],
    skills: [
      {
        name: 'Shakehand Grip',
        shortName: 'Shakehand Grip',
        focus: 'Most versatile all-round table tennis hold',
        steps: [
          'Hold the racket handle naturally as if shaking hands with it, with the blade vertical.',
          'Wrap the bottom three fingers (middle, ring, little) lightly around the handle for comfort.',
          'Extend the index finger flat along the bottom edge of the backhand rubber.',
          'Rest the thumb pad comfortably along the bottom edge of the forehand rubber for instant wrist control.'
        ],
        benefits: [
          'Gives balanced power and control on both forehand and backhand.',
          'Easy for beginners to learn and switch smoothly between strokes.',
          'Prevents wrist stiffness during fast rallies.'
        ],
        safety: [
          'Keep grip relaxed to avoid forearm fatigue.',
          'Ensure the rubber sheet is clean and not peeling.',
          'Warm up wrists, shoulders, and ankles before fast play.'
        ],
        draw: [
          'Draw front and back view of a paddle held in Shakehand Grip showing index finger flat and thumb support.',
          'Label Blade (≥85% Wood), Index Finger Flat, Thumb Support, Three Fingers Around Handle, and Contrast Rubber.'
        ],
        labels: ['Blade Face', 'Thumb (Forehand)', 'Index Finger (Backhand)', 'Relaxed Handle Grip', 'Black / Bright Side'],
        viva: [
          ['Name the two main table tennis grips.', 'Shakehand grip and Penhold grip.'],
          ['Where does the index finger rest in the shakehand grip?', 'Flat along the lower edge of the backhand rubber.'],
          ['What must the two rubber colours be?', 'One side must be black and the other a distinct bright colour (usually red).'],
          ['What percentage of the blade thickness must be natural wood?', 'At least 85%.'],
          ['How should you keep the wrist during rallies?', 'Relaxed and flexible until impact.']
        ]
      },
      {
        name: 'Legal Forehand Service',
        shortName: 'Forehand Service',
        focus: 'Clean, rule-compliant rally start with 16 cm toss',
        steps: [
          'Stand sideways behind the end line with knees slightly bent and the ball resting openly on the flat, un-cupped non-racket palm above table level.',
          'Keep the ball completely visible to the opponent and umpire (do not hide it behind your body or arm).',
          'Toss the ball nearly vertically upward at least 16 cm high with no spin.',
          'Strike the falling ball cleanly behind the end line so it bounces first on your side, clears the 15.25 cm net, and bounces once on the receiver’s side.'
        ],
        benefits: [
          'Avoids service-fault points given away for free.',
          'Allows adding short, long, backspin, or sidespin variations.',
          'Starts every point on your own tactical terms.'
        ],
        safety: [
          'Keep the free hand clear of the table edge while serving.',
          'Do not lean over the table surface on impact.',
          'Recover immediately to the ready stance after serving.'
        ],
        draw: [
          'Draw side view of the 2.74 m table, open palm tossing ball ≥ 16 cm vertically behind end line, bouncing once on each side.',
          'Label Behind End Line, Flat Open Palm, Toss ≥ 16 cm, Bounce 1 (Own), Net (15.25 cm), and Bounce 2.'
        ],
        labels: ['Flat Open Palm', 'Toss ≥ 16 cm', 'Behind End Line', 'Net (15.25 cm)', 'Bounce Each Side'],
        viva: [
          ['What is the minimum vertical toss height on a legal serve?', '16 cm.'],
          ['Where must the ball be held when starting the serve?', 'Resting on a flat, open palm behind the end line and above table level.'],
          ['Can a player hide the ball with their free arm while serving?', 'No, the ball must remain visible to the receiver throughout.'],
          ['What is a “Let” on service?', 'A legal serve that touches the top of the net and lands in — it is replayed.'],
          ['After how many points does service change?', 'Every 2 points (every 1 point after 10–10 deuce).']
        ]
      },
      {
        name: 'Forehand Drive',
        shortName: 'Forehand Drive',
        focus: 'Core attacking rally stroke with light topspin',
        steps: [
          'Stand shoulder-width behind the table with the right foot slightly back (for right-hander) and knees softly bent.',
          'Rotate hips and shoulders slightly right, keeping the racket angle slightly closed (tilted forward ~70°).',
          'Swing smoothly forward and slightly upward, rotating weight from back foot to front foot and brushing the back-top of the ball at the peak of its bounce.',
          'Finish with the racket pointing toward your forehead (“salute” position) and return swiftly to ready stance.'
        ],
        benefits: [
          'Builds crisp rallying consistency and attacking rhythm.',
          'Generates controlled topspin that dips onto the table.',
          'Develops lightning-fast reflexes and footwork.'
        ],
        safety: [
          'Avoid knocking knuckles or paddle against the table corner.',
          'Keep playing area clear of loose balls so nobody slips.',
          'Rotate hips smoothly rather than jerking only the shoulder.'
        ],
        draw: [
          'Draw a player rotating from backswing to forehead-level finish with a slightly dipped topspin ball arc over the net.',
          'Label Closed Racket Angle, Peak of Bounce, Forehead Finish, and Topspin Arc.'
        ],
        labels: ['Backswing (Hip Turn)', 'Closed Angle', 'Hit at Peak Bounce', 'Forehead Finish', 'Topspin Path'],
        viva: [
          ['At what point of the bounce should you hit a forehand drive?', 'At the top (peak) of the bounce.'],
          ['Why slightly close the racket angle on a forehand drive?', 'To impart light topspin so the ball curves down onto the opponent’s table.'],
          ['Where does the racket finish?', 'Roughly in front of the forehead/eyebrow (“salute”).'],
          ['May you hit the ball before it bounces on your side?', 'No, volleying is a fault in table tennis.'],
          ['What is the diameter and weight of a standard ball?', '40 mm diameter, 2.7 grams.']
        ]
      },
      {
        name: 'Backhand Push',
        shortName: 'Backhand Push',
        focus: 'Controlled short defensive stroke with backspin',
        steps: [
          'Stand square to the table with the racket held in front of the waist and the blade face slightly open (tilted upward).',
          'Step the right foot slightly closer beneath the table if the ball lands short.',
          'Move the forearm smoothly forward and slightly downward, brushing gently underneath the back of the ball shortly after it bounces.',
          'Follow through low and flat toward the net to keep the ball short and low with crisp backspin.'
        ],
        benefits: [
          'Returns short spinny serves safely without popping the ball up.',
          'Forces opponents to lift the ball, creating attack chances.',
          'Sharpens delicate touch and spin reading.'
        ],
        safety: [
          'Do not bang the knee against the table leg when stepping in.',
          'Keep the free hand off the playing surface.',
          'Warm up fingers and wrists gently.'
        ],
        draw: [
          'Draw close-up of open racket face brushing underneath the ball with a curved backspin arrow and low bounce over the net.',
          'Label Open Racket Face, Brush Underneath, Backspin Rotation, Low Flight, and Short Bounce.'
        ],
        labels: ['Open Blade Angle', 'Brush Under Ball', 'Backspin Arrow', 'Low Net Clearance', 'Short Target'],
        viva: [
          ['What spin is produced by a backhand push?', 'Backspin (underspin).'],
          ['How should the blade be angled in a backhand push?', 'Slightly open (facing upward).'],
          ['Why keep a push low over the net?', 'So the opponent cannot easily smash it for a winner.'],
          ['Which part of the table do you aim for in a doubles serve?', 'The diagonally opposite right half-court.'],
          ['What is the height of the table tennis net?', '15.25 cm (6 inches).']
        ]
      }
    ],
    terms: [
      ['Deuce', 'Tied score at 10–10; must win by 2 consecutive points.'],
      ['Let', 'Rally halted with no point scored (such as a legal net-cord serve).'],
      ['Topspin', 'Forward spin making the ball dip quickly and jump forward.'],
      ['Backspin (Chop)', 'Backward spin making the ball float low and pull downward on opponent’s bat.'],
      ['Rally', 'The period while the ball is legally in play.'],
      ['Volley', 'Illegal hit of the ball before it bounces on your own side.'],
      ['Loop', 'Heavy, fast topspin stroke played against backspin or topspin.'],
      ['Expedite System', 'Rule triggered if a game remains unfinished after 10 minutes of play.']
    ],
    playersRows: [
      ['Achanta Sharath Kamal', 'India', 'Khel Ratna (2022) & Padma Shri; 10-time Indian National Champion'],
      ['Manika Batra', 'India', 'Khel Ratna (2020); Commonwealth Games singles gold; Paris 2024 R16'],
      ['Sreeja Akula', 'India', 'Arjuna Awardee; Commonwealth Games gold medallist'],
      ['G. Sathiyan', 'India', 'Arjuna Awardee; Commonwealth Games & Asian Games medallist'],
      ['Kamlesh Mehta / Mouma Das', 'India', 'Padma Shri (Mouma Das) & Arjuna Awardees'],
      ['Ma Long', 'China (World)', '6-time Olympic gold medallist; 2-time singles champion'],
      ['Jan-Ove Waldner', 'Sweden (World)', 'Olympic gold & 6-time World Champion'],
      ['Deng Yaping / Sun Yingsha', 'China (World)', 'Multiple Olympic and World Champions']
    ],
    tournamentsRows: [
      ['World Table Tennis Champs', 'World', 'ITTF flagship championship (since 1926)'],
      ['Olympic Table Tennis', 'World', 'Held every 4 years since Seoul 1988'],
      ['ITTF World Cup', 'World', 'Annual elite singles & mixed-team event'],
      ['Asian Games & Asian Champs', 'Asia', 'Premier continental events'],
      ['Senior National Championship', 'India', 'Annual TTFI inter-state championship'],
      ['Ultimate Table Tennis (UTT)', 'India', 'Indian franchise-based league'],
      ['CBSE National Table Tennis', 'School (India)', 'Inter-school event using Fixed match order']
    ],
    generalViva: [
      ['Give the exact dimensions of a table tennis table.', '2.74 m long × 1.525 m wide × 76 cm high.'],
      ['What is the height of the net?', '15.25 cm (with 15.25 cm overhang on each side).'],
      ['How many points win one game?', '11 points (must lead by 2 at 10–10).'],
      ['What are the ball’s diameter and weight?', '40 mm diameter and 2.7 grams.'],
      ['When does a server change during a game?', 'Every 2 points (and every 1 point at deuce).']
    ]
  },
  {
    name: 'Handball',
    slug: 'handball',
    surfaceLabel: 'Court',
    origin: 'Modern 7-a-side indoor team handball developed in Germany, Denmark, and Scandinavia in the late 19th and early 20th centuries; codified in 1917.',
    governingWorld: 'IHF (International Handball Federation, founded 1946).',
    governingIndia: 'HFI (Handball Federation of India, founded 1972 in Rohtak).',
    indiaHistory: 'Introduced in India by Jagat Singh Lohan in 1972; first Senior Nationals took place at Sirsa, Haryana in 1972. India won South Asian Games gold medals.',
    olympicNote: 'Indoor 7-a-side handball joined the Olympics at Munich 1972 (men) and Montreal 1976 (women).',
    playersPerTeam: '14–16 squad players (7 on court: 6 court players + 1 goalkeeper; rolling substitutions).',
    matchDuration: '60 minutes: two halves of 30 minutes with a 10–15 minute half-time break.',
    scoringUnit: 'Goals (1 point per ball wholly crossing the goal line).',
    dimensionsSummary: '40 m long × 20 m wide (two 20 m × 20 m halves).',
    dimensionsRows: [
      ['Court Length × Width', '40 m × 20 m', 'Indoor hardwood or outdoor clay/turf'],
      ['Goal-Area Line (D-Line)', '6 m (600 cm) radius', 'Only goalkeeper allowed inside'],
      ['Free-Throw Line (Dashed)', '9 m (900 cm) radius', 'Dashes 15 cm long, 15 cm gap'],
      ['7-Metre Penalty Mark', '7 m (1 m wide line)', 'In front of midpoint of goal'],
      ['Goalkeeper Restraining Line', '4 m (15 cm wide line)', 'For 7 m penalty shots'],
      ['Goalpost Inner Size', '3 m wide × 2 m high', 'Posts 8 cm × 8 cm, two-tone'],
      ['Substitution Zone', '4.45 m each side of centre', 'Along one sideline only']
    ],
    equipment: [
      'Handball: Size 3 men (58–60 cm, 425–475 g); Size 2 women (54–56 cm, 325–375 g); Size 1 youth (50–52 cm)',
      'Two goals (3 m × 2 m) firmly anchored with slack back nets and two-colour painted posts (8 × 8 cm)',
      'Whistles, scoreboard, stopwatch, green time-out cards, yellow/red/blue disciplinary cards',
      'Indoor grip shoes, numbered jersey, shorts, and long trousers/top for goalkeeper',
      'Optional resin-free indoor ball for clean school floors'
    ],
    rules: [
      'The 3-Second / 3-Step Rule: A player may hold the ball for max 3 seconds and take max 3 steps without dribbling.',
      'Only the feet-above-knee rule applies: outfield players may NOT touch the ball below the knee (except the goalkeeper when defending).',
      'Only the goalkeeper may enter the 6 m goal area; an attacker may jump from outside 6 m, shoot in mid-air, and land inside.',
      'Double dribble is illegal (stopping a dribble and bouncing again gives a free throw to the opponent).',
      'Progressive punishment: Warning (yellow card) → 2-minute suspension (team plays short-handed) → Disqualification (red card after 3 suspensions or serious foul).',
      'A 7-metre throw is awarded when a clear scoring chance is illegally ruined anywhere on the court.',
      'Passive play (stalling without attacking) is warned by the referee’s raised forearm and results in a turnover after max 4 passes.'
    ],
    skills: [
      {
        name: 'Overarm (Shoulder) Pass',
        shortName: 'Overarm Pass',
        focus: 'Fast, crisp primary passing across the court',
        steps: [
          'Hold the ball comfortably in the spread fingers of one hand (palm slightly cupped) with left foot forward (for right-hander).',
          'Draw the throwing arm back beside and slightly above the shoulder with elbow bent near 90° and wrist cocked.',
          'Rotate hips and shoulders forward, transferring weight onto the front foot.',
          'Snap the forearm and wrist straight ahead, releasing the ball cleanly at head/chest height toward the teammate’s target.'
        ],
        benefits: [
          'Quickest way to beat a shifting 6-0 defence.',
          'Builds shoulder, core, and grip strength.',
          'Improves passing accuracy and teamwork.'
        ],
        safety: [
          'Warm up shoulders, wrists, and fingers thoroughly before throwing hard.',
          'Use the right ball size (Size 2 or 3) so fingers can grip without strain.',
          'Always alert the receiver before firing a hard pass.'
        ],
        draw: [
          'Draw a player in side stance stepping forward with elbow at 90° throwing a crisp horizontal pass to a teammate.',
          'Label Left Foot Forward, Elbow 90° High, Spread Finger Grip, Flat Pass Path, and Receiver.'
        ],
        labels: ['Opposite Foot Forward', 'Elbow ~90°', 'Spread Fingers', 'Hip Rotation', 'Target Receiver'],
        viva: [
          ['How many steps may a player take holding the ball?', 'Maximum 3 steps.'],
          ['How many seconds may a player hold a stationary ball?', 'Maximum 3 seconds.'],
          ['Why keep the elbow high during an overarm pass?', 'To get faster speed, cleaner accuracy, and protect the shoulder.'],
          ['What is the weight of a men’s and women’s handball?', 'Men (Size 3): 425–475 g; Women (Size 2): 325–375 g.'],
          ['May a player pass the ball with their shin?', 'No, intentional contact below the knee is a violation.']
        ]
      },
      {
        name: 'Two-Hand Catching',
        shortName: 'Catching',
        focus: 'Securing fast passes cleanly while running',
        steps: [
          'Extend both arms slightly forward toward the incoming ball with fingers spread wide and relaxed.',
          'Form a wide “W” shape (thumbs close behind, fingers pointing up) for balls above the waist; little fingers together for low balls.',
          'Keep eyes fixed on the ball right into the fingertips.',
          'Pull both hands softly back toward the chest to cushion the impact, then shift immediately into one-hand grip ready to pass or shoot.'
        ],
        benefits: [
          'Cuts down turnovers during high-speed counter-attacks.',
          'Improves reaction speed and hand-eye coordination.',
          'Lets the player flow seamlessly into the 3-step attack.'
        ],
        safety: [
          'Never hold stiff, locked fingers pointing straight at the ball.',
          'Keep nails trimmed short.',
          'Start drills with soft passes before speeding up.'
        ],
        draw: [
          'Draw two cupped hands forming a “W” receiving a handball with a soft pullback arrow toward the chest.',
          'Label Relaxed “W” Shape, Eyes on Ball, Soft Cushion Pull, and Ready 1-Hand Grip.'
        ],
        labels: ['Thumbs Form “W”', 'Spread Fingers', 'Eyes on Ball', 'Soft Pull-Back'],
        viva: [
          ['What letter shape do thumbs and fingers form on a high catch?', 'A wide “W” or triangle shape.'],
          ['Why pull the hands slightly backward on contact?', 'To absorb speed and avoid jammed fingers or rebounds.'],
          ['Should you catch with stiff palms or soft fingers?', 'Soft, relaxed spread fingers.'],
          ['What happens if a defender knocks the ball out of your closed hand?', 'Striking the ball directly out of a held hand is a foul (intercepting a pass is legal).'],
          ['How many players are on the court per team?', '7 players (6 court + 1 goalkeeper).']
        ]
      },
      {
        name: 'Dribbling',
        shortName: 'Dribbling',
        focus: 'Moving rapidly on a fast break after 3 steps',
        steps: [
          'Adopt a balanced forward-leaning stance with head up scanning defenders and teammates.',
          'Push the ball downward and slightly forward using the spread fingertips and palm edge (no slapping).',
          'Keep bounces near waist height when moving fast, and slightly lower when guarded.',
          'Catch cleanly with two hands when ready to take your final 3 steps and pass or shoot (never dribble again after catching!).'
        ],
        benefits: [
          'Covers the full 40 m court quickly on a fast break.',
          'Combines smoothly with the 3-step rhythm to escape defenders.',
          'Builds agility and two-hand coordination.'
        ],
        safety: [
          'Keep head up to avoid bumping into defenders.',
          'Check that the floor is clean and dry.',
          'Avoid dribbling straight into a crowd when a teammate is open.'
        ],
        draw: [
          'Draw a runner dribbling forward along a dashed path from 3 steps → bounce → 3 steps, with head up.',
          'Label Head Up, Push With Fingers, Waist-Height Bounce, and 3 Steps Max.'
        ],
        labels: ['Head Up', 'Finger-Pad Push', 'Waist-Height Bounce', 'No Double Dribble'],
        viva: [
          ['When is dribbling most useful in handball?', 'On a fast break or when moving into open space (passing is normally faster).'],
          ['What happens if you stop dribbling and bounce again?', 'Double dribble — free throw for the other team.'],
          ['How many steps are allowed before and after a dribble?', 'Up to 3 steps before dribbling and up to 3 steps after catching it.'],
          ['What are the dimensions of a handball court?', '40 m long × 20 m wide.'],
          ['Can a player dribble with both hands at the same time?', 'No, that is a double-dribble fault.']
        ]
      },
      {
        name: 'Jump Shot',
        shortName: 'Jump Shot',
        focus: 'Shooting over defenders and closer to the 3 m × 2 m goal',
        steps: [
          'Catch the ball near the 9 m line and take a crisp 3-step rhythm (left–right–left for a right-hander) accelerating toward the 6 m line.',
          'Plant the left (opposite) foot strictly OUTSIDE the 6 m line (do not touch it) and drive the right knee sharply upward to leap high and forward.',
          'At the peak of the jump, whip the throwing arm over the shoulder and snap the wrist to shoot past the goalkeeper into a corner.',
          'Release the ball BEFORE either foot touches the floor inside the 6 m goal area, then land safely and softly with bent knees.'
        ],
        benefits: [
          'Gets the shooter over blocking defenders’ raised arms.',
          'Shortens shooting distance safely without breaking the 6 m rule.',
          'Builds explosive vertical jump and aerial balance.'
        ],
        safety: [
          'Never push a jumping shooter in mid-air (serious foul — immediate red card risk).',
          'Land softly on both feet inside clear space without colliding into the goalkeeper.',
          'Check goals are firmly weighted/anchored.'
        ],
        draw: [
          'Draw the 9 m dashed line and 6 m solid line with a shooter leaping off before 6 m, releasing mid-air toward the 3 m × 2 m goal, and landing inside.',
          'Label 3-Step Rhythm, Takeoff Before 6 m, Release Mid-Air, Land After Release, and Goal (3 × 2 m).'
        ],
        labels: ['9 m Dashed Line', 'Takeoff Before 6 m', 'Peak Release', 'Land Safely Inside', 'Goal (3 × 2 m)'],
        viva: [
          ['May a shooter land inside the 6 m goal area after a jump shot?', 'Yes, as long as they jumped from outside 6 m and released the ball before landing.'],
          ['What is the radius of the solid goal-area line?', '6 metres.'],
          ['What is the radius of the dashed free-throw line?', '9 metres.'],
          ['What is the size of a handball goal?', '3 m wide × 2 m high.'],
          ['From where is a penalty throw taken?', 'The 7-metre line.']
        ]
      }
    ],
    terms: [
      ['Goal Area (6 m)', 'D-shaped zone exclusively for the defending goalkeeper.'],
      ['Free-Throw Line (9 m)', 'Dashed arc from which attacking fouls near the goal restart.'],
      ['7-Metre Throw', 'Penalty shot awarded when a clear scoring chance is fouled.'],
      ['Passive Play', 'Illegal stalling without attempting to attack the goal.'],
      ['2-Minute Suspension', 'Temporary penalty forcing the fouled player off for 2 minutes.'],
      ['Fast Break', 'Rapid counter-attack immediately after winning possession.'],
      ['Kempa Trick', 'Catching a pass mid-air inside the 6 m zone and shooting before landing.'],
      ['Blue Card', 'Shown after a red card when a written disciplinary report follows.']
    ],
    playersRows: [
      ['Jagat Singh Lohan', 'India', 'Founder of Handball Federation of India (1972)'],
      ['S. M. Bali', 'India', 'Long-serving HFI administrator & Asian Handball promoter'],
      ['Surjeet Singh', 'India', 'Long-serving Indian men’s national handball captain'],
      ['Deepak Ahlawat', 'India', 'South Asian Games gold medallist with India men’s team'],
      ['Rimjhim / Nina Chanu', 'India', '2019 South Asian Games gold medal women’s team stars'],
      ['Nikola Karabatic', 'France (World)', '3-time Olympic gold & 4-time World Champion'],
      ['Mikkel Hansen', 'Denmark (World)', 'Olympic gold & 3-time IHF World Player of the Year'],
      ['Cristina Neagu', 'Romania (World)', '4-time IHF World Player of the Year']
    ],
    tournamentsRows: [
      ['IHF World Championship', 'World', 'Biennial global championship (men & women)'],
      ['Olympic Handball', 'World', 'Held every 4 years since 1972 (men) / 1976 (women)'],
      ['Asian Handball Championship', 'Asia', 'Continental championship & World qualifier'],
      ['South Asian Games', 'South Asia', 'Regional event (India gold medallist)'],
      ['Senior National Championship', 'India', 'Annual HFI inter-state tournament (since 1972)'],
      ['Premier Handball League (PHL)', 'India', 'Indian franchise handball league'],
      ['SGFI & CBSE Nationals', 'School (India)', 'Inter-school events using Fixed match order']
    ],
    generalViva: [
      ['What is the size of a standard handball court?', '40 m long × 20 m wide.'],
      ['How long is a senior handball match?', '60 minutes (two 30-minute halves).'],
      ['State the 6 m, 7 m, and 9 m lines.', '6 m goal-area line, 7 m penalty mark, 9 m dashed free-throw line.'],
      ['How many players play per team on court?', '7 players (6 outfield + 1 goalkeeper).'],
      ['What is the inner size of a handball goal?', '3 m wide × 2 m high.']
    ]
  },
  {
    name: 'Hockey',
    slug: 'hockey',
    surfaceLabel: 'Field',
    origin: 'Modern field hockey rules were codified in England by the Hockey Association in 1886 (first club Blackheath, 1861).',
    governingWorld: 'FIH (International Hockey Federation, founded 7 January 1924 in Paris).',
    governingIndia: 'Hockey India (founded 2009; earlier Indian Hockey Federation, 1925).',
    indiaHistory: 'India has won a record 8 Olympic gold medals (1928, 1932, 1936, 1948, 1952, 1956, 1964, 1980) plus bronze at Tokyo 2020 and Paris 2024, and the 1975 World Cup.',
    olympicNote: 'First played at 1908 London Olympics; permanent since 1928 Amsterdam (women since 1980).',
    playersPerTeam: '16–18 squad players (11 on field: 10 outfield + 1 goalkeeper; rolling substitutions).',
    matchDuration: '60 minutes: four quarters of 15 minutes (2-min breaks after Q1 & Q3, 5–10 min half-time).',
    scoringUnit: 'Goals (1 point; ball must be touched by an attacker inside the 14.63 m shooting circle).',
    dimensionsSummary: '91.40 m long × 55.00 m wide (100 × 60 yards).',
    dimensionsRows: [
      ['Field Length × Width', '91.40 m × 55.00 m', 'Synthetic water/sand turf or grass'],
      ['Shooting Circle (D) Radius', '14.63 m (16 yards)', 'From outer edge of goalposts'],
      ['Dashed Circle (5 m outside D)', '19.63 m (5 m outer arc)', 'Defenders/attackers spacing line'],
      ['23-Metre Line', '22.90 m (25 yards)', 'From each backline'],
      ['Penalty Stroke Spot', '6.475 m (~6.40 m)', '15 cm diameter dot in front of goal'],
      ['Goalpost Inner Size', '3.66 m wide × 2.14 m high', 'Backboard height 46 cm'],
      ['Penalty Corner Marks', '5 m & 10 m from goalposts', 'On the backline']
    ],
    equipment: [
      'Hockey stick: flat left playing face, rounded back, curved hook (J-shape); max length 105 cm, max weight 737 g, must pass through 5.1 cm ring',
      'Hockey ball: hard dimpled/smooth sphere, weight 156–163 g, circumference 22.4–23.5 cm (usually white/yellow)',
      'Two goals (3.66 m × 2.14 m) with 46 cm backboard, sideboards, and firmly attached nets',
      'Player gear: shin guards, mouth guard (strongly recommended), turf shoes, jersey & shorts/skirt',
      'Goalkeeper kit: helmet with grille, throat guard, chest pad, leg guards, kickers, gloves, and body armour'
    ],
    rules: [
      'Players may ONLY hit or stop the ball with the FLAT (left) side of the hockey stick; using the rounded back is a “back-stick” foul.',
      'A field goal counts ONLY if an attacking player touches the ball inside the 14.63 m shooting circle (D) before it crosses the goal line.',
      'Outfield players may not touch the ball intentionally with feet, shins, or hands (“foot/body foul”); only the goalkeeper may kick inside the D.',
      'No dangerous high-stick play, hacking (hitting an opponent’s stick), or body obstruction (shielding the ball from a tackle with the body).',
      'Penalty Corner (Short Corner) is awarded for unintentional fouls by defenders inside the D (or intentional fouls inside the 23 m line). Up to 5 defenders (including keeper) stand behind the backline.',
      'Penalty Stroke (from 6.475 m spot) is awarded for an intentional foul inside the D or a foul preventing a probable goal.',
      'Cards: Green (2-minute suspension), Yellow (5–10 minute suspension), Red (permanent send-off). No offside rule exists since 1996.'
    ],
    skills: [
      {
        name: 'Basic Grip & Dribbling',
        shortName: 'Dribbling',
        focus: 'Low athletic posture and close control with flat stick face',
        steps: [
          'Place the left hand near the very top of the handle (“V” down the front edge) and the right hand 20–30 cm lower for steering and balance.',
          'Bend knees deeply with back straight (not hunched) and head up watching the field ahead.',
          'Keep the ball slightly in front and to the right of the right foot, touching only with the flat face of the stick.',
          'Push the ball smoothly forward in quick soft taps (open dribble), rotating the stick with the left hand when switching left-to-right (Indian dribble).'
        ],
        benefits: [
          'Keeps the ball glued to the stick during high-speed runs.',
          'Builds strong thigh endurance, core balance, and wrist agility.',
          'The Indian dribble easily beats one-on-one defenders.'
        ],
        safety: [
          'Always wear shin guards and mouth guard on the turf.',
          'Keep the stick blade close to the turf — never swing wildly above shoulder height.',
          'Keep head up to avoid collisions.'
        ],
        draw: [
          'Draw a player dribbling in low posture with left hand at top and right hand lower, plus a small inset showing the flat face vs rounded back.',
          'Label Left Hand (Top), Right Hand (Lower), Flat Face Only, Ball Ahead-Right, and Head Up.'
        ],
        labels: ['Left Hand (Top)', 'Right Hand (Lower)', 'Flat Side Only', 'Low Knees', 'Indian Dribble Zigzag'],
        viva: [
          ['Which side of the hockey stick may legally touch the ball?', 'Only the flat (left) side and its curved edge; never the rounded back.'],
          ['What is the role of the left and right hands in dribbling?', 'Left hand grips the top to turn the stick; right hand stays lower to guide and support.'],
          ['What is the “Indian dribble”?', 'Quickly shifting the ball left and right across the front of the body using the left hand to rotate the stick.'],
          ['What is the maximum weight of a hockey stick?', '737 grams (max length 105 cm).'],
          ['Is the offside rule still active in field hockey?', 'No, it was removed in 1996.']
        ]
      },
      {
        name: 'Push Pass',
        shortName: 'Push Pass',
        focus: 'Accurate, silent ground pass with zero backswing',
        steps: [
          'Stand sideways to the target with feet wide apart, knees bent low, and left shoulder pointing straight at the receiver.',
          'Spread hands apart on the stick (left near top, right low) and place the flat blade firmly right behind the ball (no backswing!).',
          'Shift body weight smoothly from back foot to front foot while stepping toward the target.',
          'Pull the top (left) hand gently back while pushing the lower (right) hand strongly forward, sliding the ball crisply along the turf.'
        ],
        benefits: [
          'Fast, disguised pass because there is no noisy backswing.',
          'Very high accuracy on short and medium distances.',
          'Safe and ideal for beginners and school games.'
        ],
        safety: [
          'Keep the stick on the turf through impact so the ball does not rise dangerously.',
          'Keep the follow-through low (below knee/waist height).',
          'Call the teammate’s name before releasing.'
        ],
        draw: [
          'Draw a sideways player pushing the ball straight along the ground from back-to-front weight shift with hands spaced apart.',
          'Label Left Shoulder to Target, Hands Apart, No Backswing, Flat Blade on Ball, and Low Ground Path.'
        ],
        labels: ['Sideways Stance', 'Hands Apart', 'No Backswing', 'Weight Transfer', 'Ground Pass Path'],
        viva: [
          ['What is the main difference between a push and a hit?', 'A push starts with the stick touching the ball (no backswing); a hit uses a backswing and closer hands.'],
          ['Which pass is used to inject a penalty corner?', 'A fast push (or drag-push) along the ground.'],
          ['How should the hands be spaced during a push?', 'Wide apart (25–30 cm) for extra control and leverage.'],
          ['Where does the left shoulder point?', 'Directly toward the intended target.'],
          ['What is a “flick”?', 'A push that lifts the ball slightly off the ground with a wrist snap.']
        ]
      },
      {
        name: 'Stopping (Trapping the Ball)',
        shortName: 'Stopping',
        focus: 'Cushioning a moving pass cleanly without letting it rebound',
        steps: [
          'Move directly behind the line of the approaching ball with knees deeply bent and feet staggered.',
          'Hold the stick with hands spaced apart, laying the stick shaft angled slightly forward toward the ball so it cannot bounce over.',
          'Place the flat face squarely on the turf in front of the right foot, forming a gentle wall.',
          'Relax the wrists slightly on impact (“give” 2–3 cm backward) so the ball stops dead right beside the blade, ready to pass.'
        ],
        benefits: [
          'Prevents opponent interceptions and accidental foot fouls.',
          'Speeds up passing and shooting inside the shooting circle.',
          'Essential skill for stopping penalty-corner injections.'
        ],
        safety: [
          'Always tuck the right-hand fingers behind the stick shaft — never let fingers stick out in front of a hard ball.',
          'Keep eyes down watching the ball onto the stick.',
          'Wear shin guards and a mouth guard during receiving drills.'
        ],
        draw: [
          'Draw an incoming ball meeting a slightly forward-angled flat stick blade on the turf with soft cushion arrow.',
          'Label Incoming Ball, Hands Apart, Forward-Tilted Blade, Fingers Safe Behind, and Dead Stop.'
        ],
        labels: ['Incoming Ball', 'Hands Wide', 'Blade Tilted Forward', 'Fingers Safe Behind', 'Cushion Stop'],
        viva: [
          ['Why tilt the stick blade slightly forward when stopping?', 'So the ball stays down on the turf instead of popping up into the air.'],
          ['How do you protect your lower-hand fingers while stopping?', 'Keep fingers curled neatly behind the shaft, never wrapping in front.'],
          ['May an outfield player stop the ball with their foot?', 'No, that is a foot foul.'],
          ['What happens if the stick is held too stiffly?', 'The hard hockey ball rebounds away toward opponents.'],
          ['What is the weight of a standard hockey ball?', '156 to 163 grams.']
        ]
      },
      {
        name: 'Hitting (Flat Drive)',
        shortName: 'Hitting',
        focus: 'Powerful strike for long passes and shooting at goal',
        steps: [
          'Slide both hands close together near the upper half of the handle (“hands together” grip) with elbows relaxed.',
          'Stand sideways with left shoulder aimed at the target and the ball positioned slightly in front of the left foot.',
          'Swing the stick cleanly back (around waist/hip height — not dangerously high) while loading weight onto the back foot.',
          'Drive weight forward, keep head down, strike the back of the ball squarely with the sweet spot of the flat face, and finish low pointing at the target.'
        ],
        benefits: [
          'Covers long distances rapidly across the 91.40 m field.',
          'Generates high shot power inside the 14.63 m shooting circle.',
          'Builds strong rotational core and forearm strength.'
        ],
        safety: [
          'Keep both backswing and follow-through below shoulder height to avoid dangerous play.',
          'Ensure no player stands right in the backswing arc.',
          'Only lift a hard shot intentionally toward an open target where it is safe.'
        ],
        draw: [
          'Draw the hitting sequence: Hands Together Grip, Waist-High Backswing, Contact Ahead of Left Foot, and Low Follow-Through.',
          'Label Hands Together, Waist-High Backswing, Sweet-Spot Impact, Head Down, and Hard Low Drive.'
        ],
        labels: ['Hands Together', 'Waist Backswing', 'Ball by Left Foot', 'Head Down', 'Low Follow-Through'],
        viva: [
          ['How do the hands change from a push to a hit?', 'Both hands slide close together near the top of the handle.'],
          ['Where must an attacker touch the ball for a goal to count?', 'Inside the 14.63 m shooting circle (D).'],
          ['What is the inner size of a hockey goal?', '3.66 m wide × 2.14 m high.'],
          ['What card gives a 2-minute temporary suspension?', 'The green card.'],
          ['What is the distance of the penalty stroke spot from the goal line?', '6.475 metres (approx. 7 yards).']
        ]
      }
    ],
    terms: [
      ['Shooting Circle (D)', '14.63 m semicircle inside which goals must be touched.'],
      ['Penalty Corner', 'Set play from backline after a defender foul inside D or intentional foul in 23 m.'],
      ['Penalty Stroke', '1-on-1 shot from 6.475 m spot against the goalkeeper.'],
      ['Back-Stick', 'Foul for touching the ball with the rounded back of the stick.'],
      ['Obstruction', 'Foul for using the body or stick to shield an opponent from tackling.'],
      ['Bully', 'Restart where two opponents tap ground and sticks 3 times between them.'],
      ['Drag Flick', 'Sliding and whipping the ball rapidly toward goal on a penalty corner.'],
      ['Scoop', 'Lifting the ball over an opponent’s stick with a smooth upward shovel.']
    ],
    playersRows: [
      ['Major Dhyan Chand', 'India', '“The Wizard”; 3 Olympic golds (1928, 1932, 1936); National Sports Day 29 Aug'],
      ['Balbir Singh Sr.', 'India', '3 Olympic golds (1948, 1952, 1956); 5 goals in 1952 Olympic final'],
      ['Dhanraj Pillay', 'India', 'Khel Ratna & Padma Shri; played 4 Olympics & 4 World Cups'],
      ['P. R. Sreejesh', 'India', 'Khel Ratna; iconic goalkeeper, Tokyo 2020 & Paris 2024 bronze'],
      ['Harmanpreet Singh', 'India', 'Captain of Paris 2024 bronze team; FIH Player of the Year'],
      ['Rani Rampal / Savita Punia', 'India', 'Khel Ratna (Rani); FIH Goalkeeper of the Year (Savita)'],
      ['Jamie Dwyer', 'Australia (World)', '5-time FIH Player of the Year; Olympic gold medallist'],
      ['Luciana Aymar', 'Argentina (World)', '8-time FIH Women’s Player of the Year']
    ],
    tournamentsRows: [
      ['FIH Hockey World Cup', 'World', 'Held every 4 years (India won 1975 men’s title)'],
      ['Olympic Field Hockey', 'World', 'India holds record 8 men’s gold medals'],
      ['FIH Hockey Pro League', 'World', 'Annual home-and-away global league'],
      ['Sultan Azlan Shah Cup', 'International', 'Renowned annual invitational in Malaysia'],
      ['Senior National Championship', 'India', 'Annual Hockey India inter-state event'],
      ['Beighton Cup / Nehru Cup', 'India', 'Historic Indian tournaments (Beighton started 1895)'],
      ['SGFI & CBSE National Hockey', 'School (India)', 'Inter-school events using Fixed match order']
    ],
    generalViva: [
      ['What is the size of a field hockey pitch?', '91.40 m long × 55.00 m wide.'],
      ['How many Olympic gold medals has India won in men’s hockey?', '8 gold medals (1928–1956, 1964, 1980).'],
      ['Whose birthday is celebrated as National Sports Day (29 Aug)?', 'Major Dhyan Chand.'],
      ['What is the match duration?', '60 minutes (four 15-minute quarters).'],
      ['What do the green, yellow, and red cards mean?', 'Green: 2-min suspension; Yellow: 5–10 min; Red: sent off permanently.']
    ]
  },
  {
    name: 'Yoga & Gymnastics',
    slug: 'yoga-gymnastics',
    surfaceLabel: 'Floor & Mat',
    origin: 'Yoga originated in ancient India over 5,000 years ago (codified by Maharshi Patanjali in the Yoga Sutras). Artistic gymnastics developed in ancient Greece and 19th-century Germany (Friedrich Ludwig Jahn).',
    governingWorld: 'FIG (International Gymnastics Federation, 1881) & World Yogasana (2019).',
    governingIndia: 'GFI (Gymnastics Federation of India, 1951) & National Yogasana Sport Federation (NYSF, 2020).',
    indiaHistory: 'Yogasana is recognised as a competitive sport in India and included in the Khelo India Youth Games and National Games. Dipa Karmakar (4th at Rio 2016 vault) and Pranati Nayak inspired Indian gymnastics.',
    olympicNote: 'Artistic gymnastics has featured at every modern Olympic Games since 1896. International Day of Yoga is celebrated globally every 21 June (since 2015).',
    playersPerTeam: 'Individual routines (plus team totals in 5-member gymnastics or pair/artistic yogasana groups).',
    matchDuration: 'Floor exercise: 70 s (men) / 90 s (women with music); Balance beam: 90 s; Yogasana hold: 15–30 s per posture.',
    scoringUnit: 'Points (Difficulty + Execution score out of 10.0, minus deductions for faults).',
    dimensionsSummary: 'Gymnastics floor: 12 m × 12 m (plus 1 m safety border); Yogasana arena: 2 m × 2 m mat square.',
    dimensionsRows: [
      ['Gymnastics Floor Exercise', '12 m × 12 m', 'Spring floor + 1 m safety border'],
      ['Balance Beam (Women)', '5.00 m long × 10 cm wide', 'Height 1.25 m (125 cm)'],
      ['Vault Runway & Table', '25 m runway × 1 m wide', 'Table 1.35 m (men) / 1.25 m (women)'],
      ['Parallel Bars (Men)', '3.50 m long × 2.00 m high', 'Adjustable width 42–52 cm'],
      ['Horizontal Bar (Men)', '2.40 m wide × 2.80 m high', 'Steel bar Ø 2.8 cm'],
      ['Standard Yoga Mat', '1.80–1.83 m × 60–61 cm', 'Thickness 4–6 mm (non-slip)'],
      ['Yogasana Competition Square', '2 m × 2 m (or 10 m × 10 m hall)', 'Flat cushioned mat area']
    ],
    equipment: [
      'Spring floor exercise area (12 m × 12 m) or interlocking cushioned gymnastics crash mats (2 m × 1 m)',
      'Non-slip yoga mats (1.83 m × 0.61 m, 4–6 mm thick) on a clean, quiet, ventilated floor',
      'Gymnastics apparatus (where available): balance beam (5 m × 10 cm), vaulting box/table, parallel bars, rings',
      'Magnesium carbonate chalk (gymnastics grip), stopwatch, judge score cards, and music player (women’s floor)',
      'Stretchable, comfortable gymnastics leotard/singlet or fitted yogasana costume (barefoot)'
    ],
    rules: [
      'In competitive gymnastics, every routine receives a Difficulty (D) score plus an Execution (E) score (starting from 10.0 with deductions for bent knees, unpointed toes, wobbles, or falls).',
      'Stepping outside the 12 m × 12 m white floor boundary gives a 0.1 (one foot) or 0.3 (both feet) neutral deduction.',
      'A fall off any apparatus (e.g., balance beam) incurs a 1.0-point deduction and must be remounted within 10 seconds.',
      'Gymnasts salute the head judge clearly before starting and after finishing every routine.',
      'In Yogasana sport, competitors perform compulsory and optional postures smoothly with steady breathing, balanced alignment, and minimal tremor.',
      'Each traditional yogasana posture must be held calmly for the required time (usually 15–30 seconds) before releasing gently in reverse order.',
      'Jewellery, watches, and sharp hairpins are strictly prohibited during both yoga and gymnastics routines.'
    ],
    skills: [
      {
        name: 'Forward Roll (Tucked)',
        shortName: 'Forward Roll',
        focus: 'Foundational safe rolling skill on a gymnastics mat',
        steps: [
          'Start in a tight squat at the front of the mat, knees together, hands placed flat on the mat shoulder-width apart with fingers facing forward.',
          'Tuck the chin firmly down onto the chest (look back toward your belly button — NEVER put weight on the top of the head).',
          'Push smoothly off both toes, lift the hips, and roll gently onto the rounded upper back / shoulder blades.',
          'Keep knees tucked tightly to the chest, reach both arms straight forward, and stand up smoothly onto both feet without pushing off the mat with hands.'
        ],
        benefits: [
          'Builds spinal flexibility, spatial awareness, and core control.',
          'Teaches how to fall and roll safely in every sport.',
          'First building block for tumbling combinations.'
        ],
        safety: [
          'Always use a padded gymnastics mat — never roll on bare concrete.',
          'Tuck the chin tightly to protect the neck (cervical spine).',
          'Avoid if experiencing neck pain, dizziness, or recent spinal injury.'
        ],
        draw: [
          'Draw a 4-stage side sequence: Squat & Hands Flat → Chin Tucked (Hips Up) → Round Upper-Back Roll → Stand Up.',
          'Label Squat Start, Chin on Chest, Roll on Shoulders (Not Head), Tight Tuck, and Smooth Stand.'
        ],
        labels: ['Squat Start', 'Chin Tucked', 'Upper Back Contact', 'Tight Tuck', 'Stand Tall'],
        viva: [
          ['Which part of the body touches the mat first during a forward roll (after hands)?', 'The rounded upper back / shoulder blades — never the top of the head.'],
          ['Why must the chin stay tucked to the chest?', 'To protect the neck and keep the spine curved smoothly like a wheel.'],
          ['How should you finish a clean forward roll?', 'Rising smoothly onto both feet with arms stretched forward/upward.'],
          ['What is the size of a gymnastics floor exercise area?', '12 m × 12 m.'],
          ['What are the two scores in artistic gymnastics?', 'Difficulty (D) score and Execution (E) score.']
        ]
      },
      {
        name: 'Cartwheel',
        shortName: 'Cartwheel',
        focus: 'Sideways inverted rotation with straight arms and legs',
        steps: [
          'Stand facing forward along a straight line on the mat with dominant foot stepped forward in a lunge and both arms stretched straight overhead.',
          'Reach the lead hand down onto the line, then the second hand directly inline, kicking the back leg strongly straight up into a wide “V” straddle handstand.',
          'Keep both arms completely locked straight, eyes looking at the hands, and legs straight with toes pointed through the inverted “star” position.',
          'Step down smoothly one foot at a time onto the same straight line, finishing in a tall balanced lunge facing the opposite direction.'
        ],
        benefits: [
          'Strengthens wrists, shoulders, arms, and core stability.',
          'Develops sideways balance, rhythm, and straight-body alignment.',
          'Key link to round-offs and handsprings.'
        ],
        safety: [
          'Keep a clear 3 m lane so swinging legs cannot hit anyone.',
          'Warm up wrists and shoulders thoroughly before inverting.',
          'Use a teacher spotter along a chalk line while learning.'
        ],
        draw: [
          'Draw the 5-position “hand-hand-foot-foot” star sequence along a straight mat line.',
          'Label Lunge Start, Hand 1 → Hand 2, Straight Arms & Wide “V”, Pointed Toes, and Foot 1 → Foot 2.'
        ],
        labels: ['Lunge Start', 'Hand 1 → Hand 2', 'Wide “V” Inverted', 'Pointed Toes', 'Lunge Finish'],
        viva: [
          ['What is the rhythm of a cartwheel?', 'Hand – hand – foot – foot along one straight line.'],
          ['How should the arms and knees be held in a cartwheel?', 'Both arms locked straight and both knees completely straight with pointed toes.'],
          ['Which body position appears at the top of a cartwheel?', 'An inverted wide straddle (star / side handstand).'],
          ['What happens if a gymnast bends their knees in competition?', 'Judges deduct points from the Execution (E) score.'],
          ['How wide is a standard balance beam?', 'Only 10 cm wide (5 m long).']
        ]
      },
      {
        name: 'Surya Namaskar (12-Step Flow)',
        shortName: 'Surya Namaskar',
        focus: 'Classic 12-posture yogasana sequence synchronised with breath',
        steps: [
          'Begin with (1) Pranamasana (prayer), (2) Hastauttanasana (inhale, raised arms), (3) Padahastasana (exhale, forward bend), (4) Ashwa Sanchalanasana (inhale, equestrian lunge).',
          'Move into (5) Dandasana (stick/plank), (6) Ashtanga Namaskara (exhale, knees-chest-chin), (7) Bhujangasana (inhale, cobra), (8) Adho Mukha Svanasana / Parvatasana (exhale, mountain).',
          'Return symmetrically with (9) Ashwa Sanchalanasana (inhale, opposite leg forward), (10) Padahastasana (exhale, forward bend).',
          'Finish with (11) Hastauttanasana (inhale, raised arms) and (12) Pranamasana (exhale, calm prayer pose). Repeat gently for 3–6 rounds.'
        ],
        benefits: [
          'Warms up every major muscle group and joint symmetrically.',
          'Improves spine flexibility, digestion, blood circulation, and lung capacity.',
          'Calms the mind by linking slow breathing with rhythmic movement.'
        ],
        safety: [
          'Move slowly and match every posture with smooth nasal breathing (no jerky bending).',
          'Practice barefoot on a non-slip yoga mat, ideally on an empty stomach.',
          'Avoid deep backbends or forward folds during severe back pain, high fever, or hernia.'
        ],
        draw: [
          'Draw a clean circular or 2-row diagram mapping all 12 numbered Surya Namaskar positions with Inhale/Exhale cues.',
          'Label 12 Postures, Inhale (Back/Up), Exhale (Forward/Down), and 1.83 × 0.61 m Yoga Mat.'
        ],
        labels: ['1–4 Opening', '5–8 Floor & Cobra', '9–12 Closing', 'Inhale / Exhale', '12-Step Cycle'],
        viva: [
          ['How many postures make up one standard round of Surya Namaskar?', '12 postures (or 7 distinct poses mirrored to 12).'],
          ['Which day is celebrated as International Day of Yoga?', '21 June every year (since 2015).'],
          ['Who compiled the ancient Yoga Sutras?', 'Maharshi Patanjali.'],
          ['Should you inhale or exhale while bending backward in Surya Namaskar?', 'Inhale while bending backward / opening the chest; exhale while bending forward.'],
          ['What is the standard size of a yoga mat?', 'Approximately 1.83 m long × 0.61 m wide.']
        ]
      },
      {
        name: 'Vrikshasana (Tree Pose Balance)',
        shortName: 'Vrikshasana',
        focus: 'Single-leg static balance and steady focus on mat or beam',
        steps: [
          'Stand tall barefoot in Samasthiti (feet together, spine upright, shoulders relaxed) and fix your eyes on one steady point (drishti) ahead.',
          'Shift weight onto the left foot, bend the right knee, and place the right sole flat against the inner left thigh (or lower calf — never on the knee joint).',
          'Open the bent knee gently outward to the side while keeping both hips facing straight forward and level.',
          'Inhale and join both palms calmly overhead (or at chest in prayer). Hold steadily for 15–30 seconds with normal breathing, then switch legs.'
        ],
        benefits: [
          'Strengthens ankles, calves, thighs, and spinal posture.',
          'Improves static balance, concentration, and mental stillness.',
          'Directly supports balance-beam and yogasana scoring holds.'
        ],
        safety: [
          'NEVER press the raised foot sideways directly against the side of the standing knee.',
          'Stand near a wall for light support while learning.',
          'Skip or modify if experiencing severe vertigo, ankle sprain, or low blood pressure dizziness.'
        ],
        draw: [
          'Draw Start Position (standing tall) and Final Position (one foot on inner thigh, knee out, palms joined overhead).',
          'Label Steady Gaze (Drishti), Palms Joined Overhead, Foot Above/Below Knee (Never On Knee), and Level Hips.'
        ],
        labels: ['Start: Tadasana', 'Palms Overhead', 'Steady Gaze', 'Foot Above/Below Knee', 'Hold 15–30 s'],
        viva: [
          ['Where must the raised foot NOT be placed in Vrikshasana?', 'Directly against the side of the standing knee joint.'],
          ['What is a “drishti”?', 'A single steady focal point for the eyes to improve balance.'],
          ['What fitness component does Vrikshasana mainly develop?', 'Static balance (plus concentration and leg stability).'],
          ['How long is a competitive yogasana posture typically held?', '15 to 30 seconds smoothly without shaking.'],
          ['Name the 8 limbs of Ashtanga Yoga briefly.', 'Yama, Niyama, Asana, Pranayama, Pratyahara, Dharana, Dhyana, Samadhi.']
        ]
      }
    ],
    terms: [
      ['Asana', 'Steady, comfortable yogic posture (“Sthira Sukham Asanam”).'],
      ['Pranayama', 'Controlled regulation of breath to calm body and mind.'],
      ['Drishti', 'Focused gaze point used to maintain balance and concentration.'],
      ['Salute', 'Formal raised-arm greeting to judges before and after a routine.'],
      ['D-Score / E-Score', 'Difficulty (content) score and Execution (form, out of 10) score.'],
      ['Sticking the Landing', 'Landing cleanly with zero extra step, hop, or wobble.'],
      ['Tuck / Pike / Layout', 'Three body shapes: knees bent, hips bent straight legs, or fully straight.'],
      ['Spotter', 'Coach standing beside a gymnast to guide and protect during skills.']
    ],
    playersRows: [
      ['Dipa Karmakar', 'India', 'Khel Ratna & Padma Shri; 4th at Rio 2016 Olympics (Produnova vault)'],
      ['Ashish Kumar', 'India', 'Arjuna Awardee; India’s first Commonwealth & Asian Games gymnastics medallist'],
      ['Pranati Nayak', 'India', 'Asian Championships bronze medallist; Tokyo 2020 Olympian'],
      ['Pooja Patel / Pratik Patil', 'India', '36th & 37th National Games Yogasana gold medallists'],
      ['B. K. S. Iyengar', 'India', 'Padma Vibhushan; world-renowned modern yoga teacher'],
      ['Simone Biles', 'USA (World)', '7-time Olympic gold & record World Championships medallist'],
      ['Nadia Comaneci', 'Romania (World)', 'First gymnast to score a perfect 10.0 (1976 Olympics)'],
      ['Kohei Uchimura', 'Japan (World)', '3-time Olympic gold & 6-time World all-around champion']
    ],
    tournamentsRows: [
      ['Olympic Gymnastics', 'World', 'Featured at every modern Summer Olympics since 1896'],
      ['FIG World Championships', 'World', 'Premier annual/global gymnastics event'],
      ['National Games of India', 'India', 'Includes both Gymnastics and Yogasana sport'],
      ['Khelo India Youth Games', 'India (Youth)', 'Includes both Gymnastics and Yogasana medals'],
      ['NYSF National Yogasana Champs', 'India', 'National championship run by NYSF'],
      ['GFI Senior Nationals', 'India', 'Annual Indian gymnastics championship'],
      ['SGFI & CBSE Nationals', 'School (India)', 'Inter-school Yoga & Gymnastics with Fixed match order']
    ],
    generalViva: [
      ['What is the size of a gymnastics floor exercise mat?', '12 m × 12 m (plus 1 m safety border).'],
      ['When is International Day of Yoga celebrated?', '21 June every year (since 2015).'],
      ['What are the dimensions of a women’s balance beam?', '5.00 m long, 10 cm wide, and 1.25 m high.'],
      ['Define “Asana” according to Maharshi Patanjali.', '“Sthira Sukham Asanam” — a posture that is steady and comfortable.'],
      ['What does a 1.0-point deduction happen for in gymnastics?', 'Falling off an apparatus such as the balance beam.']
    ]
  }
];
