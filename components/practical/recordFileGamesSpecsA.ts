export interface GameSkillSpec {
  name: string;
  shortName: string;
  focus: string;
  steps: string[];
  benefits: string[];
  safety: string[];
  draw: string[];
  labels: string[];
  viva: [string, string][];
}

export interface GameSpec {
  name: string;
  slug: string;
  surfaceLabel: string;
  origin: string;
  governingWorld: string;
  governingIndia: string;
  indiaHistory: string;
  olympicNote: string;
  playersPerTeam: string;
  matchDuration: string;
  scoringUnit: string;
  dimensionsSummary: string;
  dimensionsRows: [string, string, string][];
  equipment: string[];
  rules: string[];
  skills: [GameSkillSpec, GameSkillSpec, GameSkillSpec, GameSkillSpec];
  terms: [string, string][];
  playersRows: [string, string, string][];
  tournamentsRows: [string, string, string][];
  generalViva: [string, string][];
  courtNote?: string;
}

export const GAME_SPECS_PART_A: GameSpec[] = [
  {
    name: 'Basketball',
    slug: 'basketball',
    surfaceLabel: 'Court',
    origin: 'Invented in December 1891 by Dr. James Naismith at Springfield College, USA, using two peach baskets and a soccer ball.',
    governingWorld: 'FIBA (International Basketball Federation, founded 1932).',
    governingIndia: 'BFI (Basketball Federation of India, founded 1950).',
    indiaHistory: 'First played in India around 1930 in Kolkata and Chennai; the first Men’s National Championship was held in New Delhi in 1934.',
    olympicNote: 'Included in the Olympic Games in 1936 (Berlin) for men and 1976 (Montreal) for women.',
    playersPerTeam: '12 squad players (5 on court at a time, 7 substitutes).',
    matchDuration: '4 quarters of 10 minutes each (40 minutes total); 2-minute break after Q1 & Q3, 15-minute half-time.',
    scoringUnit: 'Points (1 free throw, 2 inside arc, 3 outside arc).',
    dimensionsSummary: '28 m long × 15 m wide (inner playing boundary).',
    dimensionsRows: [
      ['Court Length × Width', '28 m × 15 m', 'Flat hardwood or synthetic floor'],
      ['Centre Circle Radius', '1.80 m (180 cm)', 'Jump ball at tip-off'],
      ['Restricted Area (Key)', '5.80 m × 4.90 m', 'Rectangular painted area'],
      ['3-Point Arc Radius', '6.75 m', '6.60 m straight near sidelines'],
      ['Ring Height from Floor', '3.05 m (305 cm)', 'Ring inner diameter 45 cm'],
      ['Backboard Size', '1.80 m × 1.05 m', 'Inner rectangle 59 cm × 45 cm'],
      ['Boundary Line Width', '5 cm (0.05 m)', 'All lines same crisp colour']
    ],
    equipment: [
      'Basketball: Size 7 for men (circumference 74.9–78 cm, weight 567–650 g); Size 6 for women (72.4–73.7 cm, 510–567 g)',
      'Two backboards (1.80 m × 1.05 m) mounted with padded supports and metal rings (45 cm diameter) with white nets (40–45 cm long)',
      'Game clock, 24-second shot clock, scoreboard, and alternating possession arrow',
      'Foul markers (1 to 5), whistle, and scoresheet',
      'Non-marking basketball shoes, numbered jersey, and shorts'
    ],
    rules: [
      'Each match starts with a jump ball (tip-off) in the centre circle.',
      'A player must bounce (dribble) the ball while moving; taking more than two steps without dribbling is called travelling.',
      'Stopping a dribble and starting again, or dribbling with both hands at once, is a double-dribble violation.',
      'The attacking team has 8 seconds to cross the half-court line and 24 seconds to attempt a shot touching the rim.',
      'No attacking player may stay inside the opponent’s restricted key for more than 3 consecutive seconds.',
      'Pushing, holding, or hitting an opponent is a personal foul; 5 personal fouls disqualify a player from that game.',
      'School knock-out and league tournaments follow a Fixed match order published on the notice board before round one.'
    ],
    skills: [
      {
        name: 'Chest Pass',
        shortName: 'Chest Pass',
        focus: 'Quick, crisp two-handed passing to a nearby teammate',
        steps: [
          'Hold the ball close to the chest with both hands on the sides and thumbs behind pointing inward.',
          'Keep knees slightly bent, feet shoulder-width apart, and eyes on the teammate’s chest target.',
          'Step forward with one foot toward the receiver and extend both arms straight out together.',
          'Snap the wrists outward on release so the thumbs point down and palms face the sides with light backspin.'
        ],
        benefits: [
          'Moves the ball faster than dribbling to beat defenders.',
          'Builds shoulder, wrist, and forearm passing strength.',
          'Improves teamwork, court vision, and reaction timing.'
        ],
        safety: [
          'Warm up fingers and wrists to avoid jammed fingers.',
          'Call the teammate’s name and make eye contact before releasing the ball.',
          'Keep passes crisp but controlled for beginners.'
        ],
        draw: [
          'Draw two players facing each other: Passer (left) stepping forward and Receiver (right) with target hands up.',
          'Draw a straight horizontal dashed arrow at chest height from passer to receiver.',
          'Label Thumbs-Down Follow-Through, Step Forward, Chest-Level Flight, and Target Hands.'
        ],
        labels: ['Passer (Start)', 'Step Forward', 'Chest-Level Path', 'Thumbs-Down Finish', 'Receiver Target'],
        viva: [
          ['Where should you aim a chest pass?', 'At the teammate’s chest (target hands).'],
          ['Which way do thumbs point after releasing?', 'Downward and slightly outward.'],
          ['Why step forward while passing?', 'To add speed, balance, and power to the pass.'],
          ['What spin happens on a proper chest pass?', 'Slight backspin, making it easier to catch.'],
          ['When is a bounce pass preferred over a chest pass?', 'When a tall defender stands directly between passer and receiver.']
        ]
      },
      {
        name: 'Control Dribble',
        shortName: 'Control Dribble',
        focus: 'Moving safely with the ball under defender pressure',
        steps: [
          'Drop into an athletic stance with knees bent, back straight, and head up scanning the court.',
          'Spread the fingers wide and push the ball downward with the finger pads (never slap with the palm).',
          'Keep the bounce below waist height beside the outside hip, away from the defender.',
          'Raise the opposite free arm lightly near the side to guard the ball without pushing the opponent.'
        ],
        benefits: [
          'Improves hand-eye coordination and ball control in tight spaces.',
          'Strengthens thigh muscles and lower-body balance.',
          'Helps create open passing and shooting angles.'
        ],
        safety: [
          'Keep your head up to avoid colliding with teammates or poles.',
          'Check that the court floor is dry and free of loose grit.',
          'Avoid keeping the hand underneath the ball (carrying violation).'
        ],
        draw: [
          'Draw a player in a low crouched stance pushing the ball downward with finger pads.',
          'Show bounce height below the waist and arrows pointing down and up on the ball.',
          'Label Head Up (Eyes Forward), Guard Arm, Finger Pads Only, Waist-Height Bounce, and Bent Knees.'
        ],
        labels: ['Head Up (Eyes Forward)', 'Guard Arm', 'Finger Pads', 'Bounce Below Waist', 'Low Stance'],
        viva: [
          ['Which part of the hand touches the ball while dribbling?', 'The finger pads, not the flat palm.'],
          ['How high should a control dribble bounce?', 'Below waist height for safety and quick control.'],
          ['Why keep the head up while dribbling?', 'To spot open teammates, defenders, and the basket.'],
          ['What happens if you stop and dribble again?', 'It is a double-dribble violation; the other team gets the ball.'],
          ['What is the speed dribble used for?', 'Moving rapidly up an open court on a fast break.']
        ]
      },
      {
        name: 'Set Shot (BEEF Method)',
        shortName: 'Set Shot',
        focus: 'Accurate stationary shooting for free throws and jump shots',
        steps: [
          'Balance: Stand with feet shoulder-width apart, shooting-side foot slightly ahead, knees flexed.',
          'Eyes: Focus steadily on the front or back rim of the basket (do not watch the ball).',
          'Elbow: Rest the ball on the shooting-hand finger pads with elbow tucked under the ball; guide hand lightly on the side.',
          'Follow-Through: Extend legs and shooting arm upward in one smooth line, snapping the wrist so fingers point into the rim.'
        ],
        benefits: [
          'Increases scoring consistency on free throws and mid-range shots.',
          'Develops full-body timing between legs, core, and arms.',
          'Builds calm focus under match pressure.'
        ],
        safety: [
          'Do not jump-land onto another player’s feet underneath the basket.',
          'Check backboard padding and rim bolts before practice.',
          'Keep unused balls stored away from the shooting lane.'
        ],
        draw: [
          'Draw a shooter from side view extending upward toward a hoop at 3.05 m height.',
          'Draw a high curved parabolic flight arc from fingertips into the ring.',
          'Label BEEF: Balance, Eyes on Rim, Elbow Under Ball, Follow-Through, and 3.05 m Rim.'
        ],
        labels: ['B: Balance', 'E: Eyes on Rim', 'E: Elbow Tucked', 'F: Follow-Through', 'Rim (3.05 m)'],
        viva: [
          ['What does BEEF stand for in shooting?', 'Balance, Eyes, Elbow, Follow-Through.'],
          ['What is the role of the non-shooting hand?', 'Only to steady/guide the ball on the side, not to push it.'],
          ['How many points is a free throw worth?', '1 point.'],
          ['How high is the basketball ring from the floor?', '3.05 m (10 feet).'],
          ['Why is a high arc better than a flat shot?', 'A steeper arc gives the ball a larger target opening inside the rim.']
        ]
      },
      {
        name: 'Right-Hand Lay-Up Shot',
        shortName: 'Lay-Up Shot',
        focus: 'High-percentage close-range running shot off the backboard',
        steps: [
          'Dribble toward the right side of the basket at about a 45° angle with controlled speed.',
          'Gather the ball with two hands while stepping on the right foot, then take a short step on the left foot.',
          'Drive the right knee sharply upward and spring vertically off the left foot toward the hoop.',
          'Extend the right arm high and lay the ball softly against the top-right corner of the backboard rectangle.'
        ],
        benefits: [
          'Produces the highest-percentage close-range finish in a match.',
          'Sharpens footwork, takeoff rhythm, and single-leg explosive power.',
          'Improves running body control near defenders.'
        ],
        safety: [
          'Land softly on both feet with knees slightly bent after releasing.',
          'Keep clear space behind the baseline with padded pole covers.',
          'Practice first at walking pace before full-speed lay-ups.'
        ],
        draw: [
          'Draw the 45° approach path showing Step 1 (Right Foot), Step 2 (Left Takeoff), and upward jump to the backboard.',
          'Mark the top-right corner of the inner rectangle (59 × 45 cm) as the aim spot.',
          'Label 45° Approach, Right-Left Footwork, Knee Drive, Aim Spot on Backboard, and Soft Release.'
        ],
        labels: ['45° Approach', 'Step 1 (Right)', 'Takeoff (Left)', 'Right Knee Drive', 'Backboard Target'],
        viva: [
          ['Which foot do you take off from on a right-hand lay-up?', 'The left foot (opposite foot to the shooting hand).'],
          ['Where on the backboard should you aim?', 'The top-right corner of the small painted square.'],
          ['How many steps are allowed after gathering the ball?', 'Two steps (right-left for a right-hand lay-up).'],
          ['What is the best approach angle for a lay-up?', 'Roughly 45 degrees to the backboard.'],
          ['How many points does a lay-up score?', '2 points.']
        ]
      }
    ],
    terms: [
      ['Tip-Off (Jump Ball)', 'Tossing the ball in the centre circle to begin the match.'],
      ['Travelling', 'Taking illegal steps while holding the ball without dribbling.'],
      ['Double Dribble', 'Dribbling with both hands or restarting after stopping.'],
      ['Rebound', 'Catching the ball after a missed shot bounces off rim or board.'],
      ['Assist', 'A pass that leads directly to a teammate scoring a basket.'],
      ['Air Ball', 'A shot attempt that misses both the rim and the backboard completely.'],
      ['Pivot', 'Keeping one foot planted while turning the body with the other foot.'],
      ['Fast Break', 'Rapid attack down the court before the defence can set up.'],
      ['Three-Second Violation', 'Attacker staying inside opponent’s key longer than 3 seconds.']
    ],
    playersRows: [
      ['Ajmer Singh', 'India', 'Arjuna Awardee (1982); star centre at 1980 Olympics'],
      ['Sarabjeet Singh', 'India', 'Arjuna Awardee (1961); first Indian basketball Arjuna winner'],
      ['Geethu Anna Jose', 'India', 'Former India women’s captain; Arjuna Awardee (2014)'],
      ['Prashanti Singh', 'India', 'Padma Shri (2019) & Arjuna Awardee (2017)'],
      ['Satnam Singh Bhamara', 'India', 'First Indian-born player drafted into the NBA (2015)'],
      ['Michael Jordan', 'USA (World)', '6-time NBA champion and 2-time Olympic gold medallist'],
      ['LeBron James', 'USA (World)', 'NBA all-time leading scorer and Olympic gold medallist'],
      ['Stephen Curry', 'USA (World)', '4-time NBA champion; renowned 3-point shooter']
    ],
    tournamentsRows: [
      ['FIBA Basketball World Cup', 'World', 'Premier senior international tournament'],
      ['Olympic Basketball Tournament', 'World', 'Held every 4 years at Summer Olympics'],
      ['NBA Championship', 'USA / Global', 'Top professional basketball league worldwide'],
      ['FIBA Asia Cup', 'Asia', 'Continental championship for Asian nations'],
      ['Senior National Championship', 'India', 'Annual inter-state tournament run by BFI'],
      ['Federation Cup', 'India', 'Top-eight state teams annual knockout/league event'],
      ['CBSE National Basketball', 'School (India)', 'Inter-school championship using Fixed match order']
    ],
    generalViva: [
      ['Who invented basketball and in which year?', 'Dr. James Naismith in 1891 (USA).'],
      ['What are the exact court dimensions?', '28 m long by 15 m wide.'],
      ['How long is a standard FIBA basketball match?', '40 minutes, split into four 10-minute quarters.'],
      ['How many players are on the court per team?', '5 players on court (out of 12 squad members).'],
      ['What is the shot-clock limit to attempt a basket?', '24 seconds (with 8 seconds to cross half-court).']
    ]
  },
  {
    name: 'Football',
    slug: 'football',
    surfaceLabel: 'Field',
    origin: 'Modern association football rules were codified in 1863 by the Football Association (FA) in London, England.',
    governingWorld: 'FIFA (founded 21 May 1904 in Paris; headquarters in Zurich).',
    governingIndia: 'AIFF (All India Football Federation, founded 23 June 1937).',
    indiaHistory: 'The Durand Cup began in Shimla in 1888 (one of the oldest tournaments in the world). India won Asian Games gold in 1951 and 1962.',
    olympicNote: 'Played at the Olympic Games since 1900; India finished 4th at the 1956 Melbourne Olympics.',
    playersPerTeam: '11 players on field (including 1 goalkeeper); 7–12 substitutes (up to 5 changes per match).',
    matchDuration: '90 minutes: two halves of 45 minutes with a 15-minute half-time break.',
    scoringUnit: 'Goals (1 point per ball completely crossing the goal line between posts).',
    dimensionsSummary: '90–120 m long × 45–90 m wide (standard international: 105 m × 68 m).',
    dimensionsRows: [
      ['Field Length × Width', '105 m × 68 m', 'Allowed: 90–120 m × 45–90 m'],
      ['Centre Circle Radius', '9.15 m', 'Around central kick-off spot'],
      ['Penalty Area', '40.32 m × 16.50 m', '16.5 m (18 yards) from goal line'],
      ['Goal Area (6-yard box)', '18.32 m × 5.50 m', '5.5 m from goal line'],
      ['Penalty Spot Distance', '11 m', 'From midpoint of goal line'],
      ['Goalpost Size (Inner)', '7.32 m wide × 2.44 m high', 'Post width max 12 cm'],
      ['Corner Arc Radius', '1 m (100 cm)', 'Flag post min 1.50 m high']
    ],
    equipment: [
      'Football (Size 5): circumference 68–70 cm, weight 410–450 g, properly inflated',
      'Two goalposts (7.32 m × 2.44 m) with firmly anchored nets and 4 corner flags (≥ 1.5 m)',
      'Referee’s whistle, yellow and red cards, stopwatch, and assistant flags',
      'Team jersey, shorts, long stockings, shin guards (compulsory), and football studs/boots',
      'Goalkeeper gloves and distinct-colour jersey'
    ],
    rules: [
      'Match begins with a kick-off at the centre spot; defenders must stay at least 9.15 m away.',
      'Only the goalkeeper may intentionally handle the ball, and only inside their own penalty area.',
      'A goal is scored when the whole ball crosses completely over the goal line between the posts and under the crossbar.',
      'Throw-in restarts play when the ball crosses the touchline; both feet stay on the ground behind the line and both hands throw overhead.',
      'A direct free kick or penalty kick (inside penalty area) is awarded for serious fouls like tripping, kicking, or handball.',
      'Offside occurs when an attacker is nearer the opponent’s goal line than both the ball and second-last defender when the ball is played and becomes involved.',
      'Yellow card means caution; red card (or two yellows) sends the player off the field.'
    ],
    skills: [
      {
        name: 'Push Pass (Inside of Foot)',
        shortName: 'Push Pass',
        focus: 'Most accurate short and medium ground pass',
        steps: [
          'Place the non-kicking (supporting) foot beside the ball, about 10–15 cm away, toes pointing straight at the target.',
          'Turn the kicking foot outward at 90° and lock the ankle firmly so the broad inside arch faces the ball.',
          'Swing the kicking leg smoothly from the hip, keeping head steady and eyes on the middle of the ball.',
          'Strike the centre of the ball cleanly and follow through straight toward the teammate.'
        ],
        benefits: [
          'Ensures accurate ball possession and crisp passing combinations.',
          'Develops balance on the supporting leg and hip coordination.',
          'Easy for beginners to control cleanly under light pressure.'
        ],
        safety: [
          'Wear shin guards and properly tied boots during passing drills.',
          'Always warm up hamstrings, groins, and ankles before kicking.',
          'Keep the ankle locked to avoid twisting it on impact.'
        ],
        draw: [
          'Draw a top-down and side sketch of the supporting foot beside the ball and kicking foot turned outward.',
          'Show a dashed ground arrow toward the receiver.',
          'Label Supporting Foot (Points at Target), Inside of Foot (90°), Locked Ankle, and Ball Path.'
        ],
        labels: ['Supporting Foot', 'Inside Arch (90°)', 'Locked Ankle', 'Strike Centre', 'Ground Pass Path'],
        viva: [
          ['Which part of the foot is used for a push pass?', 'The broad inside (instep arch) of the foot.'],
          ['Where should the supporting foot point?', 'Directly toward the intended target.'],
          ['Why must the ankle be locked at contact?', 'To give a firm, accurate strike and protect the ankle.'],
          ['Which pass covers long aerial distances?', 'The instep drive or lofted pass.'],
          ['What does follow-through control?', 'Both the accuracy and power of the pass.']
        ]
      },
      {
        name: 'Ball Dribbling',
        shortName: 'Dribbling',
        focus: 'Running closely with the ball past opponents',
        steps: [
          'Lean slightly forward over the ball with knees softly bent and arms out for balance.',
          'Push the ball gently forward using the inside and outside edges of both feet (never the toe point).',
          'Take short, quick soft touches so the ball stays within one playing stride.',
          'Glance up between touches to read defender positions and open teammates.'
        ],
        benefits: [
          'Improves agility, foot speed, and change of direction.',
          'Builds confidence when keeping possession in tight midfield zones.',
          'Boosts overall aerobic stamina and balance.'
        ],
        safety: [
          'Check grass/turf for holes, stones, or puddles.',
          'Keep distance between cones so students do not bump into each other.',
          'Wear fitted boots suited to the surface.'
        ],
        draw: [
          'Draw a zigzag dribble path around 4 marker cones with soft touch points shown.',
          'Sketch the runner leaning slightly forward using inside/outside of foot.',
          'Label Start Cone, Inside/Outside Touches, Close Ball Control, Head Up, and Finish Cone.'
        ],
        labels: ['Start Position', 'Inside/Outside Foot', 'Zigzag Path', 'Head Up', 'Close Control'],
        viva: [
          ['Which surfaces of the foot are used while dribbling?', 'Inside, outside, and laces (not the sharp toe).'],
          ['Why keep the ball close to the feet?', 'So you can turn quickly and prevent tackles.'],
          ['Why practice dribbling with both feet?', 'It makes you unpredictable and able to beat defenders on either side.'],
          ['How often should a player look up while dribbling?', 'Quickly between every two or three touches.'],
          ['What is a feint in dribbling?', 'A body fake used to trick a defender into moving the wrong way.']
        ]
      },
      {
        name: 'Trapping (Inside Foot Control)',
        shortName: 'Trapping',
        focus: 'Stopping and cushioning a moving ball cleanly',
        steps: [
          'Move directly behind the line of the incoming ball on the balls of the feet.',
          'Plant the supporting leg comfortably and lift the receiving foot slightly off the ground, turned outward.',
          'Keep the ankle relaxed and soft as the ball meets the inside arch.',
          'Pull the receiving foot gently backward on contact (“cushioning”) so the ball drops softly near your feet.'
        ],
        benefits: [
          'Gives extra time to pass, dribble, or shoot on the next touch.',
          'Prevents turnovers caused by the ball bouncing away.',
          'Sharpens timing, coordination, and spatial awareness.'
        ],
        safety: [
          'Never hold a stiff leg when receiving a fast pass.',
          'Keep hands down naturally to avoid accidental handball.',
          'Warm up ankles before receiving driven passes.'
        ],
        draw: [
          'Draw an incoming ball arrow, the receiving foot drawing slightly back to cushion, and the ball resting close.',
          'Label Incoming Ball, Relaxed Ankle, Pull Back (Cushion), and Controlled Ball.'
        ],
        labels: ['Incoming Ball', 'Supporting Foot', 'Relaxed Inside Foot', 'Cushion Arrow', 'Stopped Ball'],
        viva: [
          ['What is trapping in football?', 'Stopping and bringing a moving ball smoothly under control.'],
          ['Why withdraw the foot slightly on contact?', 'To absorb the ball’s speed so it does not bounce away.'],
          ['Name two other body parts used for trapping.', 'Thigh and chest (also sole of the foot).'],
          ['Can a player use the upper arm to trap the ball?', 'No, that is a handball offence.'],
          ['What is a “first touch”?', 'The very first contact used to control and set up the next move.']
        ]
      },
      {
        name: 'Instep Kick (Shooting)',
        shortName: 'Instep Kick',
        focus: 'Powerful low drive using the shoelace area',
        steps: [
          'Approach the ball at a slight 30°–45° angle with smooth, accelerated strides.',
          'Plant the non-kicking foot beside the ball pointing at the goal, chest and knee leaning slightly over the ball.',
          'Point the toes of the kicking foot straight down, lock the ankle, and strike the ball centre with the shoelaces.',
          'Follow through low and powerfully across the body, landing forward on the kicking foot.'
        ],
        benefits: [
          'Generates high shot power for scoring from distance.',
          'Builds quadriceps, hip flexor, and core strength.',
          'Develops balance and striking accuracy.'
        ],
        safety: [
          'Ensure no one stands directly behind or inside the goal without a goalkeeper ready.',
          'Check goalposts are safely anchored so they cannot tip over.',
          'Strike through the ball, not into the hard ground, to protect toes.'
        ],
        draw: [
          'Draw a kicker striking the ball with the shoelaces leaning forward toward the goal.',
          'Show a low straight arrow into the bottom corner of the 7.32 m × 2.44 m goal.',
          'Label 30° Approach, Chest Over Ball, Laces (Instep), Toes Down, and Low Drive.'
        ],
        labels: ['Angled Approach', 'Chest Over Ball', 'Shoelaces (Instep)', 'Follow-Through', 'Goal (7.32 × 2.44 m)'],
        viva: [
          ['Which part of the boot strikes an instep kick?', 'The top of the foot (shoelace area).'],
          ['Why lean the chest slightly over the ball?', 'To keep the shot low instead of sailing over the crossbar.'],
          ['What is the distance of the penalty spot from the goal?', '11 metres (12 yards).'],
          ['What happens if the toes are not pointed down?', 'You may stub the ground or hit an inaccurate toe-poke.'],
          ['What is the inner size of a standard goalpost?', '7.32 m wide by 2.44 m high.']
        ]
      }
    ],
    terms: [
      ['Kick-Off', 'Starting or restarting play from the centre spot.'],
      ['Offside', 'Illegal attacking position ahead of ball and second-last defender.'],
      ['Throw-In', 'Two-handed overhead restart after ball crosses touchline.'],
      ['Corner Kick', 'Kick from corner arc when defender sends ball over own goal line.'],
      ['Penalty Kick', 'Free shot from 11 m after a direct-free-kick foul in penalty box.'],
      ['Hat-Trick', 'One player scoring three goals in a single match.'],
      ['Dribbling', 'Moving the ball downfield using controlled foot touches.'],
      ['Free Kick', 'Restart after a foul (direct can score immediately; indirect needs a touch).']
    ],
    playersRows: [
      ['Sunil Chhetri', 'India', 'Padma Shri & Khel Ratna; India’s all-time top goalscorer'],
      ['Bhaichung Bhutia', 'India', 'Padma Shri; former captain nicknamed Sikkimese Sniper'],
      ['I. M. Vijayan', 'India', 'Arjuna Awardee; 3-time Indian Player of the Year'],
      ['P. K. Banerjee', 'India', '1962 Asian Games gold medallist and famed coach'],
      ['Bala Devi', 'India', 'First Indian woman to score in a European pro league'],
      ['Pelé', 'Brazil (World)', 'Only player to win 3 FIFA World Cups'],
      ['Diego Maradona', 'Argentina (World)', 'Led Argentina to 1986 FIFA World Cup victory'],
      ['Lionel Messi', 'Argentina (World)', '2022 World Cup winner; record Ballon d’Or winner']
    ],
    tournamentsRows: [
      ['FIFA World Cup', 'World', 'Held every 4 years for senior national teams'],
      ['UEFA Champions League', 'Europe', 'Top annual club tournament in Europe'],
      ['AFC Asian Cup', 'Asia', 'Premier national championship of Asia'],
      ['Durand Cup', 'India', 'Oldest tournament in India (started 1888)'],
      ['Santosh Trophy', 'India', 'Inter-state senior national championship'],
      ['Indian Super League (ISL)', 'India', 'Top-tier domestic league in India'],
      ['Subroto Cup', 'School (India)', 'Historic inter-school tournament with Fixed match order']
    ],
    generalViva: [
      ['What is the standard international football field size?', '105 m long × 68 m wide (range 90–120 m × 45–90 m).'],
      ['How long is a standard football match?', '90 minutes (two 45-minute halves) plus 15-minute half-time.'],
      ['How many players play per team on the field?', '11 players, including 1 goalkeeper.'],
      ['What is the distance from the goal line to the penalty spot?', '11 metres.'],
      ['When was the Durand Cup first held?', 'In 1888 in Shimla, India.']
    ]
  },
  {
    name: 'Volleyball',
    slug: 'volleyball',
    surfaceLabel: 'Court',
    origin: 'Invented in 1895 by William G. Morgan at the YMCA in Holyoke, Massachusetts, USA; originally called Mintonette.',
    governingWorld: 'FIVB (International Volleyball Federation, founded 1947).',
    governingIndia: 'VFI (Volleyball Federation of India, founded 1951).',
    indiaHistory: 'Introduced in India by the YMCA around 1900. India won Asian Games bronze (1958, 1986) and silver (1962).',
    olympicNote: 'Added to the Summer Olympic Games at Tokyo 1964 for both men and women.',
    playersPerTeam: '12 squad players (6 on court in 2 rows of 3; includes optional Libero defender).',
    matchDuration: 'Best of 5 sets (first 4 sets to 25 points; 5th deciding set to 15 points; must win by 2).',
    scoringUnit: 'Rally points (every rally awards 1 point regardless of who served).',
    dimensionsSummary: '18 m long × 9 m wide (divided into two 9 m × 9 m halves).',
    dimensionsRows: [
      ['Court Length × Width', '18 m × 9 m', 'Two 9 m × 9 m halves'],
      ['Attack Line (3 m line)', '3 m (300 cm) from centre line', 'Divides front and back zones'],
      ['Free Zone Around Court', 'Min 3 m all sides', '5 m side / 6.5 m end international'],
      ['Net Height (Men)', '2.43 m (243 cm)', 'Measured at centre of net'],
      ['Net Height (Women)', '2.24 m (224 cm)', 'Measured at centre of net'],
      ['Net Length × Width', '9.50–10 m × 1.00 m', 'Square mesh 10 cm × 10 cm'],
      ['Antenna Length', '1.80 m (180 cm)', 'Extends 80 cm above net'],
      ['Line Width', '5 cm (0.05 m)', 'Included inside court area']
    ],
    equipment: [
      'Volleyball: circumference 65–67 cm, weight 260–280 g, soft leather/synthetic panels',
      'Two adjustable upright posts (2.55 m tall) placed 0.5–1.0 m outside sidelines with protective pads',
      'Net (9.5–10 m × 1 m) with white top band (7 cm), side bands, and two fibreglass antennae (1.80 m)',
      'Referee stand, whistle, scoreboard, line-judge flags, and antenna sleeves',
      'Indoor/court shoes with grip, jersey, shorts, and optional knee pads'
    ],
    rules: [
      'Rally point scoring: every completed rally gives 1 point and service right to the winning team.',
      'A team rotates one position clockwise each time it wins the right to serve back from the opponent.',
      'Each team may touch the ball up to 3 times before sending it over the net (a block touch does not count as one of the 3).',
      'No single player may hit the ball twice in a row (except immediately after blocking).',
      'The ball must be hit cleanly — catching, holding, or lifting the ball is a fault.',
      'Players must not touch the top band of the net during play or step on the end line while serving (foot fault).',
      'The Libero wears a contrasting jersey, plays only in the back row, and cannot serve-block or spike above net height.'
    ],
    skills: [
      {
        name: 'Underhand Service',
        shortName: 'Underhand Service',
        focus: 'Safe, reliable serve to start a rally accurately',
        steps: [
          'Stand behind the 9 m end line with left foot slightly forward (for right-hander) and knees softly bent.',
          'Hold the ball steady in the non-hitting (left) palm at waist height in front of the hitting shoulder.',
          'Swing the right arm straight back, keeping the hand in a firm flat fist (thumb tucked outside, not inside).',
          'Swing straight forward, strike the lower-back of the ball directly off the left palm (do not toss high), and step into court.'
        ],
        benefits: [
          'Offers high accuracy and very few service errors for beginners.',
          'Teaches steady rhythm and shoulder-arm timing.',
          'Helps teams place the ball into open spaces on the opponent’s court.'
        ],
        safety: [
          'Keep thumb tucked along the side of the fist to prevent thumb injury.',
          'Stand strictly behind the end line to avoid slipping or foot fault.',
          'Warm up shoulders with gentle arm circles first.'
        ],
        draw: [
          'Draw a server behind the end line striking the ball from waist height over the net.',
          'Show a clean upward arc over the net (2.43 m / 2.24 m) into the opposite court.',
          'Label Behind End Line, Flat Fist Contact, Swing Arc, Net (2.43 / 2.24 m), and Target Zone.'
        ],
        labels: ['Behind End Line', 'Left Foot Forward', 'Waist-Height Strike', 'Net (2.43/2.24 m)', 'Target Court'],
        viva: [
          ['Where must the server stand?', 'Behind the 9 m end line without stepping on it before contact.'],
          ['What is a foot fault on service?', 'Stepping on or over the end line while hitting the serve.'],
          ['Which part of the hand hits an underhand serve?', 'The heel/flat surface of the firm fist (or open palm).'],
          ['How many seconds does a server get after the whistle?', '8 seconds.'],
          ['Name a faster advanced service.', 'Overhand float serve or jump serve.']
        ]
      },
      {
        name: 'Forearm Pass (Underarm Bump)',
        shortName: 'Forearm Pass',
        focus: 'Receiving serves and digging hard spikes',
        steps: [
          'Take a low ready stance with feet wider than shoulders, knees bent, and weight forward on the toes.',
          'Join both hands together (one fist wrapped in the other palm, thumbs side by side pointing down) to form a flat platform.',
          'Lock the elbows straight and keep arms away from the body at a slight downward angle.',
          'Contact the ball on the fleshy flat forearms above the wrists and lift smoothly by straightening the legs (do not swing arms wildly).'
        ],
        benefits: [
          'First line of defence against serves and spikes.',
          'Builds strong legs, core posture, and reaction agility.',
          'Directs a calm high ball to the setter to start an attack.'
        ],
        safety: [
          'Never lace fingers together tightly (risk of jammed or broken fingers).',
          'Avoid hitting the ball on the bony wrist joint.',
          'Keep eyes on the ball and shout “Mine!” to prevent teammate collisions.'
        ],
        draw: [
          'Draw a crouched defender with straight joined arms creating a flat forearm platform.',
          'Include a small inset showing thumbs parallel and contact point on the forearms.',
          'Label Low Knees, Flat Forearm Platform, Straight Elbows, and High Pass to Setter.'
        ],
        labels: ['Low Ready Stance', 'Elbows Locked', 'Flat Forearm Contact', 'Thumbs Parallel', 'Pass to Setter'],
        viva: [
          ['Which part of the arm contacts the ball in a forearm pass?', 'The flat fleshy inside of the forearms above the wrists.'],
          ['Where should the power come from in a forearm pass?', 'Smoothly lifting with the legs and shoulders, not swinging elbows.'],
          ['Why should you not cross fingers during a bump?', 'It can injure fingers and makes the platform uneven.'],
          ['What is another name for receiving a hard spike?', 'A dig.'],
          ['Who is the usual target of the first pass?', 'The setter near the front-right of the net.']
        ]
      },
      {
        name: 'Overhead Pass (Setting)',
        shortName: 'Overhead Set',
        focus: 'Placing a high soft ball accurately for the attacker',
        steps: [
          'Move quickly underneath the ball with right foot slightly forward and knees bent.',
          'Raise both hands just above the forehead; shape thumbs and index fingers into an open triangle window.',
          'Meet the ball cleanly with the pads of all ten spread fingers (never let it touch the palms).',
          'Push smoothly upward and outward using knees, hips, and wrists together to send a high target ball.'
        ],
        benefits: [
          'Creates clean attacking chances for spikers.',
          'Builds finger strength, soft touch, and fast decision-making.',
          'Improves court awareness and timing with teammates.'
        ],
        safety: [
          'Warm up fingers and wrists before setting heavy balls.',
          'Look through the finger window so the ball does not hit the face.',
          'Avoid catching/holding the ball (lift violation).'
        ],
        draw: [
          'Draw a player standing under the ball pushing upward above the forehead toward the net.',
          'Add a small inset of the two-hand triangle window formed by thumbs and index fingers.',
          'Label Triangle Hand Window, Finger Pads Only, Forehead Level, and High Set Arc.'
        ],
        labels: ['Forehead Level', 'Triangle Window', 'Finger Pads Only', 'Leg Extension', 'High Set Arc'],
        viva: [
          ['Which touch in a rally is normally the set?', 'The second touch.'],
          ['What shape should the thumbs and index fingers form?', 'An open triangle window just above the forehead.'],
          ['Which part of the hands touches the ball?', 'Only the finger pads, never the palms.'],
          ['What happens if the ball rests in the hands too long?', 'The referee calls a catch/held-ball fault.'],
          ['Why bend the knees before setting?', 'To supply smooth upward power and soft control.']
        ]
      },
      {
        name: 'Spike (Attack Smash)',
        shortName: 'Spike (Smash)',
        focus: 'Powerfully driving the ball down over the net',
        steps: [
          'Take a three-step approach (left, right-left for right-hander) starting near the 3 m attack line.',
          'Swing both arms back on the final two steps, then swing them forcefully upward to jump straight up off both feet.',
          'Draw the hitting elbow high and back while pointing the non-hitting hand toward the ball for aim.',
          'Contact the ball at maximum jump height with an open palm, snapping the wrist downward for topspin; land softly on both feet.'
        ],
        benefits: [
          'Primary scoring weapon in volleyball.',
          'Develops explosive vertical jump, timing, and shoulder power.',
          'Enhances eye-hand-foot coordination.'
        ],
        safety: [
          'Jump straight up and land cleanly on your own side without touching the net or crossing under it.',
          'Land with softly bent knees to protect ankles and knees.',
          'Do not spike without a thorough shoulder and ankle warm-up.'
        ],
        draw: [
          'Draw the 3-step approach from the 3 m line, high jump near the net, and downward arrow across the net.',
          'Label 3 m Attack Line, Approach Steps, Peak Contact (Open Palm), Wrist Snap, and Downward Path.'
        ],
        labels: ['3 m Attack Line', 'Two-Foot Takeoff', 'Peak Contact', 'Wrist Snap', 'Downward Smash'],
        viva: [
          ['What is a spike in volleyball?', 'Jumping to strike the ball forcefully downward over the net.'],
          ['From where must a back-row player take off to spike?', 'Behind the 3 m attack line.'],
          ['What is the purpose of snapping the wrist on a spike?', 'To add topspin so the ball drops sharply inside the court.'],
          ['What is the maximum net height for men and women?', '2.43 m for men and 2.24 m for women.'],
          ['Is touching the top net tape allowed while spiking?', 'No, it is a net fault and awards a point to the opponent.']
        ]
      }
    ],
    terms: [
      ['Ace', 'A legal serve that lands untouched or cannot be returned cleanly.'],
      ['Dig', 'A defensive underarm save of a hard-driven spike.'],
      ['Block', 'Jumping close to the net with raised arms to stop an attack.'],
      ['Libero', 'Specialist back-row defender wearing a different-colour jersey.'],
      ['Rotation', 'Clockwise shift of all 6 players after winning service right.'],
      ['Antenna', '1.80 m striped rod marking the side boundary above the net.'],
      ['Double Contact', 'One player hitting the ball twice in succession.'],
      ['Deuce', 'Tied score at 24–24 (or 14–14 in 5th set); must win by 2.']
    ],
    playersRows: [
      ['Jimmy George', 'India', 'Arjuna Awardee (1976); legendary Indian attacker'],
      ['A. Palanisamy', 'India', 'First volleyball player to win Arjuna Award (1961)'],
      ['G. E. Sridharan', 'India', 'Dronacharya Awardee & Arjuna Awardee; 1986 Asian Games'],
      ['Tom Joseph', 'India', 'Former India captain; Arjuna Awardee (2014)'],
      ['Nirmal Saini', 'India', 'Former captain of India women’s national team'],
      ['Karch Kiraly', 'USA (World)', 'Only person with Olympic gold in both indoor & beach'],
      ['Giba', 'Brazil (World)', 'Olympic gold medallist and 3-time World Champion'],
      ['Zhu Ting', 'China (World)', 'Olympic gold medallist and MVP (Rio 2016)']
    ],
    tournamentsRows: [
      ['FIVB World Championship', 'World', 'Premier international tournament'],
      ['Olympic Volleyball', 'World', 'Held every 4 years since 1964'],
      ['Volleyball Nations League', 'World', 'Annual elite international competition'],
      ['Asian Volleyball Championship', 'Asia', 'Continental championship'],
      ['Senior National Championship', 'India', 'Annual VFI inter-state event'],
      ['Federation Cup', 'India', 'Top-ranked Indian state teams tournament'],
      ['SGFI & CBSE Nationals', 'School (India)', 'School tournaments run on Fixed match order']
    ],
    generalViva: [
      ['Who invented volleyball and what was its old name?', 'William G. Morgan in 1895; originally called Mintonette.'],
      ['What is the size of a volleyball court?', '18 m long × 9 m wide.'],
      ['What is the net height for men and women?', '2.43 m for men and 2.24 m for women.'],
      ['How many touches may a team take before returning?', 'Up to 3 touches (a block does not count).'],
      ['In which direction do players rotate?', 'Clockwise, after winning back the service.']
    ]
  },
  {
    name: 'Badminton',
    slug: 'badminton',
    surfaceLabel: 'Court',
    origin: 'Evolved from the Indian game “Poona” played in Pune during the 1860s; modern rules were named after Badminton House in England (1873).',
    governingWorld: 'BWF (Badminton World Federation, founded 1934 as IBF).',
    governingIndia: 'BAI (Badminton Association of India, founded 1934).',
    indiaHistory: 'Poona inspired modern badminton. Prakash Padukone (1980) and Pullela Gopichand (2001) won the All England Open.',
    olympicNote: 'Became a full Olympic medal sport at Barcelona 1992; Saina Nehwal (2012) and P. V. Sindhu (2016, 2020) won Olympic medals.',
    playersPerTeam: '1 per side (Singles) or 2 per side (Doubles / Mixed Doubles).',
    matchDuration: 'Best of 3 games to 21 points each (rally point scoring; max cap 30 points at 29–29).',
    scoringUnit: 'Rally points (21 points per game; win by 2 up to 30).',
    dimensionsSummary: '13.40 m long × 6.10 m wide (Doubles); 13.40 m × 5.18 m (Singles).',
    dimensionsRows: [
      ['Full Court (Doubles)', '13.40 m × 6.10 m', 'Outer sidelines & back line'],
      ['Singles Court Width', '5.18 m (length 13.40 m)', 'Inner sidelines'],
      ['Short Service Line', '1.98 m (198 cm) from net', 'Front border of service court'],
      ['Doubles Long Service Line', '0.76 m (76 cm) from back', 'Inside back boundary line'],
      ['Side Alley Width (each)', '0.46 m (46 cm)', 'Used only in doubles'],
      ['Net Height (Posts / Centre)', '1.55 m / 1.524 m', '155 cm posts, 152.4 cm centre'],
      ['Line Width', '4 cm (0.04 m)', 'Part of the area bounded']
    ],
    equipment: [
      'Racket: max length 68 cm, max width 23 cm, weight typically 75–95 g, lightweight frame with strung head',
      'Shuttlecock: 16 feathers (or nylon skirt), weight 4.74–5.50 g, cork base diameter 25–28 mm',
      'Net: depth 76 cm, length at least 6.10 m, top white tape 7.5 cm wide; posts 1.55 m tall',
      'Non-marking indoor court shoes, grip tape, athletic shirt and shorts/skirt',
      'Scoreboard, whistle/umpire chair, and shuttle tube'
    ],
    rules: [
      'Toss decides who serves/receives first or chooses the court end.',
      'A game is played to 21 points using rally point scoring; at 20–20 a side must lead by 2 (at 29–29, 30 wins).',
      'Server hits the shuttle below 1.15 m height using an upward underarm motion into the diagonally opposite service box.',
      'Serve from the right box when the server’s score is even (0, 2, 4…) and from the left box when odd (1, 3, 5…).',
      'A shuttle touching the outer boundary line is counted IN.',
      'Touching the net with racket or body, hitting twice, or letting the shuttle hit the body is a fault.',
      'A 60-second interval is given at 11 points and a 2-minute break between games (players change ends after each game).'
    ],
    skills: [
      {
        name: 'Forehand & Backhand Grip',
        shortName: 'Basic Grip',
        focus: 'Correct relaxed hold for crisp, injury-free strokes',
        steps: [
          'Forehand Grip (“Handshake”): Hold the racket vertically edge-on like shaking hands with the handle.',
          'Form a clear “V” between the thumb and index finger resting along the top-left bevel of the handle.',
          'Keep the index finger slightly separated (trigger finger) and grip relaxed until the moment of impact.',
          'Backhand Grip: Turn the handle slightly and place the flat pad of the thumb along the broad back bevel for extra push.'
        ],
        benefits: [
          'Allows quick switching between forehand, backhand, and net shots.',
          'Increases wrist snap power while keeping the arm relaxed.',
          'Prevents tennis elbow and wrist strain from “panhandle” squeezing.'
        ],
        safety: [
          'Replace worn or slippery grip tape so the racket cannot fly off.',
          'Do not squeeze tightly between rallies.',
          'Warm up wrists and forearms before playing.'
        ],
        draw: [
          'Draw two close-up racket handles: Forehand (“V” shape on bevel) and Backhand (thumb flat on wide bevel).',
          'Label Handshake Hold, V-Shape, Trigger Index Finger, and Thumb on Wide Bevel.'
        ],
        labels: ['Forehand: V-Shape', 'Handshake Hold', 'Trigger Finger', 'Backhand: Flat Thumb'],
        viva: [
          ['What is another name for the basic forehand grip?', 'The handshake grip.'],
          ['Where does the thumb rest in a backhand grip?', 'Flat against the broad back surface (bevel) of the handle.'],
          ['When should you tighten your grip during a stroke?', 'Just at the instant of hitting the shuttlecock.'],
          ['Why avoid a panhandle grip for overhead shots?', 'It restricts wrist rotation and reduces stroke power.'],
          ['What is the maximum legal length of a badminton racket?', '68 cm.']
        ]
      },
      {
        name: 'Low & High Service',
        shortName: 'Service',
        focus: 'Legal diagonal start of every rally',
        steps: [
          'Stand inside the correct service box (even score = right, odd score = left) without touching any line.',
          'For High Serve (singles): Hold shuttle by the feathers in front, drop softly, and swing forehand upward to send it high to the back line.',
          'For Low Backhand Serve (doubles): Stand near the short service line, hold shuttle lightly by the skirt in front, and push smoothly just over the net tape.',
          'Ensure the whole shuttle is struck below 1.15 m from the floor and travels diagonally into the opponent’s service court.'
        ],
        benefits: [
          'Prevents easy early smashes by the receiver.',
          'Pushes singles opponents deep to open the front court.',
          'Establishes calm control at the start of every point.'
        ],
        safety: [
          'Keep both feet steady on the court without jumping or sliding.',
          'Ensure your partner (in doubles) stands clear of your backswing.',
          'Watch the opponent’s return quickly with racket raised.'
        ],
        draw: [
          'Draw side-view court showing Server behind the 1.98 m short service line and net at 1.524 m.',
          'Plot two dashed paths: Low Serve (skimming net) and High Serve (deep to back line).',
          'Label Short Service Line (1.98 m), Contact < 1.15 m, Low Serve Path, High Serve Path, and Net.'
        ],
        labels: ['Contact < 1.15 m', 'Short Service (1.98 m)', 'Low Serve', 'High Serve', 'Net (1.524 m)'],
        viva: [
          ['From which box do you serve when your score is odd?', 'The left service court.'],
          ['What is the maximum legal service contact height?', '1.15 m from the court surface.'],
          ['In which direction must every serve travel?', 'Diagonally into the opponent’s opposite service box.'],
          ['Which serve is most common in doubles?', 'The low backhand serve (just over the net).'],
          ['Is a serve touching the net and falling in the right box legal?', 'Yes, play continues under current rules.']
        ]
      },
      {
        name: 'Overhead Forehand Clear',
        shortName: 'Overhead Clear',
        focus: 'Sending the shuttle high and deep to the opponent’s baseline',
        steps: [
          'Turn sideways to the net with non-racket foot forward and point the non-racket hand up toward the falling shuttle.',
          'Drop the racket head behind the back with the elbow raised high.',
          'Rotate hips and shoulders forward, extend the hitting arm high, and strike the shuttle in front of the forehead with wrist snap.',
          'Follow through smoothly downward across the non-racket hip and recover to the centre base.'
        ],
        benefits: [
          'Buys time to return to the centre of the court during defence.',
          'Forces the opponent backward, opening space for drop shots.',
          'Develops full-body throwing mechanics and shoulder strength.'
        ],
        safety: [
          'Avoid arching the lower back too sharply when hitting behind the head.',
          'Wear non-marking shoes to prevent sudden slips while lunging backward.',
          'Warm up shoulders thoroughly.'
        ],
        draw: [
          'Draw a sideways player hitting the shuttle high above the head with a tall arc toward the back boundary.',
          'Label Sideways Stance, High Contact Point, High Arc Flight, and Opponent Back Line.'
        ],
        labels: ['Sideways Stance', 'High Contact', 'High Deep Arc', 'Follow-Through', 'Back Line Target'],
        viva: [
          ['Where should an overhead clear land?', 'Deep near the opponent’s back boundary line.'],
          ['Why turn sideways before swinging?', 'To use hip and shoulder rotation for greater power.'],
          ['What are the two types of overhead clear?', 'Defensive (high slow arc) and attacking (flatter fast arc).'],
          ['Where should you move after playing a clear?', 'Back to the centre base position of the court.'],
          ['Should the shuttle be hit behind or in front of the body?', 'Slightly in front of the forehead at the highest reach.']
        ]
      },
      {
        name: 'Forehand Smash',
        shortName: 'Forehand Smash',
        focus: 'Fast downward attacking shot to win the rally',
        steps: [
          'Use the same sideways setup as the clear (to disguise the shot) and get directly behind the shuttle.',
          'Raise the racket elbow high and let the racket drop behind the shoulder.',
          'Explode forward with body rotation, striking the shuttle slightly farther in front at full upward reach.',
          'Pronate the forearm and snap the wrist sharply downward so the shuttle dives steeply into the opponent’s mid-court.'
        ],
        benefits: [
          'Fastest winning shot in badminton.',
          'Builds explosive shoulder, forearm, and core power.',
          'Rewards good positioning and quick footwork.'
        ],
        safety: [
          'Do not force smashes with a cold shoulder; warm up with clears first.',
          'Land softly if doing a jump smash to protect knees and ankles.',
          'Ensure partner communicates so rackets never clash.'
        ],
        draw: [
          'Draw a player reaching high and driving a steep straight dashed arrow downward just over the net.',
          'Label Steep Downward Angle, Contact in Front, Sharp Wrist Snap, Net (1.524 m), and Mid-Court Target.'
        ],
        labels: ['High Reach in Front', 'Sharp Wrist Snap', 'Steep Smash Path', 'Net (1.524 m)', 'Target Spot'],
        viva: [
          ['What is the main difference between a clear and a smash?', 'A clear travels high and deep; a smash travels sharply downward at high speed.'],
          ['Why keep the setup identical to a clear?', 'To disguise the shot until the last moment.'],
          ['Where should contact happen for a steep smash?', 'High and slightly farther in front of the body.'],
          ['What is the weight of a standard shuttlecock?', '4.74 to 5.50 grams (16 feathers).'],
          ['How many points win a badminton game?', '21 points (lead by 2; capped at 30).']
        ]
      }
    ],
    terms: [
      ['Shuttlecock (Birdie)', 'Feathered or nylon projectile weighing 4.74–5.50 g.'],
      ['Drop Shot', 'Soft shot falling just over the net into the front court.'],
      ['Let', 'Halt and replay of a rally due to an unexpected interruption.'],
      ['Rally', 'Exchange of legal strokes starting from the serve until a fault.'],
      ['Deuce (Setting)', 'Tied score at 20–20; play continues until a 2-point lead (max 30).'],
      ['Alley', '0.46 m side strip used in doubles, or 0.76 m back strip.'],
      ['Drive', 'Fast, flat horizontal shot skimming just above the net.'],
      ['Smash', 'Powerfully struck steep downward attacking shot.']
    ],
    playersRows: [
      ['P. V. Sindhu', 'India', '2-time Olympic medallist (2016 silver, 2020 bronze); World Champion'],
      ['Saina Nehwal', 'India', 'First Indian Olympic badminton medallist (2012 bronze); former World No. 1'],
      ['Prakash Padukone', 'India', 'First Indian All England champion (1980)'],
      ['Pullela Gopichand', 'India', '2001 All England champion; Dronacharya Awardee coach'],
      ['Lakshya Sen / Kidambi Srikanth', 'India', '2022 Thomas Cup winning Indian team stars'],
      ['Lin Dan', 'China (World)', '2-time Olympic gold & 5-time World Champion'],
      ['Lee Chong Wei', 'Malaysia (World)', '3-time Olympic silver medallist; former World No. 1'],
      ['Viktor Axelsen', 'Denmark (World)', '2-time Olympic gold medallist (2020, 2024)']
    ],
    tournamentsRows: [
      ['BWF World Championships', 'World', 'Top annual individual championship'],
      ['All England Open', 'World (UK)', 'World’s oldest badminton tournament (1899)'],
      ['Thomas Cup / Uber Cup', 'World', 'Men’s and women’s world team championships (India won Thomas Cup 2022)'],
      ['Sudirman Cup', 'World', 'World mixed-team championship'],
      ['Senior National Championship', 'India', 'Annual BAI national tournament'],
      ['Syed Modi International', 'India', 'BWF World Tour event hosted in Lucknow'],
      ['CBSE National Badminton', 'School (India)', 'Inter-school event using Fixed match order']
    ],
    generalViva: [
      ['Which Indian city inspired the origin of badminton?', 'Pune (from the game “Poona”).'],
      ['Give singles and doubles court widths.', 'Singles: 5.18 m; Doubles: 6.10 m (both 13.40 m long).'],
      ['What is the net height at the centre and at the posts?', '1.524 m at centre and 1.55 m at the posts.'],
      ['How many feathers are in a standard shuttlecock?', '16 feathers (weight 4.74–5.50 g).'],
      ['What is the maximum possible score in a single game?', '30–29 (if tied at 29–29, next point wins).']
    ]
  },
  {
    name: 'Cricket',
    slug: 'cricket',
    surfaceLabel: 'Pitch & Ground',
    origin: 'Originated in south-east England in the 16th century; the Marylebone Cricket Club (MCC) published formal Laws in 1788.',
    governingWorld: 'ICC (International Cricket Council, founded 1909; headquarters in Dubai).',
    governingIndia: 'BCCI (Board of Control for Cricket in India, founded December 1928).',
    indiaHistory: 'First recorded match in India was in 1721. India played its first Test in 1932 and won ODI World Cups (1983, 2011) and T20 World Cups (2007, 2024).',
    olympicNote: 'Played at 1900 Paris Olympics and confirmed to return in T20 format at Los Angeles 2028.',
    playersPerTeam: '11 players on the field (plus substitutes for fielding if injured).',
    matchDuration: 'T20: 20 overs/side (~3 hrs); ODI: 50 overs/side (~8 hrs); Test: up to 5 days.',
    scoringUnit: 'Runs (1–3 run between wickets, 4 along ground to boundary, 6 over boundary on the full).',
    dimensionsSummary: 'Pitch 20.12 m (22 yards) long × 3.05 m wide; boundary 59.4–82.3 m (typically 65–75 m).',
    dimensionsRows: [
      ['Pitch Length (stump to stump)', '20.12 m (22 yards)', 'Flat rolled turf or matting'],
      ['Pitch Width', '3.05 m (10 feet)', 'Between wide return lines'],
      ['Popping Crease Distance', '1.22 m (122 cm)', 'In front of bowling crease'],
      ['Bowling Crease Length', '2.64 m (264 cm)', 'Stumps placed on its line'],
      ['Stump Height & Set Width', '71.1 cm high × 22.86 cm wide', '3 stumps + 2 bails (10.95 cm)'],
      ['30-Yard Circle Radius', '27.43 m (men) / 23 m (women)', 'Fielding restriction circle'],
      ['Boundary Distance', '65–75 m (typical)', 'Min 59.43 m, max 82.29 m']
    ],
    equipment: [
      'Cricket bat: max length 96.5 cm (38 in), max blade width 10.8 cm (4.25 in), willow wood',
      'Cricket ball: leather with cork core; men 155.9–163 g (circumference 22.4–22.9 cm); women 140–151 g',
      'Two sets of 3 wooden stumps (71.1 cm) and 4 bails (10.95 cm each)',
      'Protective gear: helmet with grille, batting pads, gloves, thigh guard, abdominal guard',
      'Wicket-keeping gloves and pads, sight screens, boundary rope, and scoreboard'
    ],
    rules: [
      'One over consists of 6 legal deliveries bowled alternately from opposite ends of the 20.12 m pitch.',
      'A batter is out by 10 standard modes — common ones are Bowled, Caught, LBW, Run Out, Stumped, and Hit Wicket.',
      'A No-Ball (e.g., front foot fully over the popping crease) gives 1 extra run plus an extra delivery (and Free Hit in white-ball matches).',
      'A Wide ball out of the batter’s fair reach gives 1 extra run and must be re-bowled.',
      'In limited-overs matches, only 2 fielders may stay outside the 27.43 m (30-yard) circle during initial Powerplay overs.',
      'The bowler must keep the bowling arm straight (no illegal throwing/chucking beyond 15° elbow extension).',
      'Teams play two innings in Tests and one innings each in ODI and T20 matches.'
    ],
    skills: [
      {
        name: 'Forward Defence & Stance',
        shortName: 'Batting Stance',
        focus: 'Balanced grip, stance, and safe protection of the stumps',
        steps: [
          'Grip the bat handle with both hands close together forming two “V”s pointing between splice and outside edge.',
          'Stand sideways with feet parallel, shoulder-width apart, knees relaxed, eyes level facing the bowler, and bat tapped behind the crease.',
          'Watch the ball from the bowler’s hand and step the front foot straight toward the pitch of the ball.',
          'Bring the bat face straight down beside the front pad (no gap), head over the front knee, stopping the ball gently downward.'
        ],
        benefits: [
          'Protects the wicket against accurate good-length deliveries.',
          'Builds still head balance and strong shot judgment.',
          'Forms the base for every attacking front-foot stroke.'
        ],
        safety: [
          'Always wear helmet, abdominal guard, pads, and gloves against a leather ball.',
          'Never walk across the pitch behind the batter during net practice.',
          'Use a soft tennis ball first when teaching beginners.'
        ],
        draw: [
          'Draw a batter stepping forward with a straight vertical bat angled slightly downward beside the front pad.',
          'Show stumps behind and the popping crease (1.22 m) line.',
          'Label Eyes Level, Head Over Knee, Bat Close to Pad, No Bat-Pad Gap, and Popping Crease (1.22 m).'
        ],
        labels: ['Eyes Level', 'Head Over Knee', 'Straight Bat Face', 'Bat Close to Pad', 'Popping Crease (1.22 m)'],
        viva: [
          ['Why keep the head still while batting?', 'So the eyes can judge the ball’s line and length accurately.'],
          ['Why angle the bat slightly downward in forward defence?', 'So the ball drops into the turf and cannot be caught in the air.'],
          ['What is the maximum length of a cricket bat?', '96.5 cm (38 inches).'],
          ['Why leave no gap between bat and pad?', 'To prevent the ball slipping through and hitting the stumps.'],
          ['How far is the popping crease from the stumps?', '1.22 metres.']
        ]
      },
      {
        name: 'Straight Drive',
        shortName: 'Straight Drive',
        focus: 'Classic attacking shot along the ground past the bowler',
        steps: [
          'Lift the bat smoothly straight back as the bowler releases a full-pitched (over-pitched) ball.',
          'Stride the front foot close to the pitch of the ball with front toe and shoulder pointing straight down the ground.',
          'Lead with the high front elbow and swing the full vertical bat face cleanly through the line of the ball under the eyes.',
          'Finish with a high balanced follow-through, hands pointing toward the sky, sending the ball crisply along the carpet.'
        ],
        benefits: [
          'Scores safe boundaries with minimal risk of being caught.',
          'Teaches timing rather than wild hard swinging.',
          'Improves lower-body balance and eye-hand coordination.'
        ],
        safety: [
          'Wear full protective batting gear during hard-ball nets.',
          'Ensure the bowler and nearby fielders stay alert for crisp straight returns.',
          'Avoid over-striding on a damp, slippery pitch.'
        ],
        draw: [
          'Draw a batter playing a full straight drive with high front elbow and a straight ground arrow toward mid-off/straight.',
          'Label High Front Elbow, Head Over Ball, Full Bat Face, Front Toe to Target, and Ground Path.'
        ],
        labels: ['High Front Elbow', 'Head Over Ball', 'Full Bat Face', 'Front Foot to Pitch', 'Straight Ground Path'],
        viva: [
          ['Which length of ball is best for a straight drive?', 'A full-pitched (over-pitched) delivery.'],
          ['Which elbow guides the straight drive?', 'The top (front) elbow, kept high toward the target.'],
          ['How many runs are scored if the ball touches the rope along the ground?', '4 runs.'],
          ['How many runs if it clears the rope without bouncing?', '6 runs.'],
          ['Where should the batter contact the ball?', 'Directly beneath the eyes near the front pad.']
        ]
      },
      {
        name: 'Medium-Pace Bowling Action',
        shortName: 'Bowling Action',
        focus: 'Rhythmic run-up, straight-arm release, and follow-through',
        steps: [
          'Measure a smooth, repeatable run-up leading straight toward the popping crease.',
          'Gather cleanly at the crease, landing the back foot parallel behind the crease, front arm raised high toward the target.',
          'Plant the front foot behind the 1.22 m popping crease (no foot-fault), pull the front arm down, and bowl over the top with a straight arm.',
          'Release the ball along the seam toward the batter’s off-stump and follow through smoothly off the middle of the pitch.'
        ],
        benefits: [
          'Improves bowling accuracy, line, and length control.',
          'Builds shoulder stability, core strength, and running stamina.',
          'Reduces wasted No-Ball extras.'
        ],
        safety: [
          'Warm up back, hamstrings, shoulders, and ankles thoroughly.',
          'Avoid excessive mixed twisting of shoulders and hips to protect the lower back.',
          'Follow through to the side of the pitch (not down the danger area).'
        ],
        draw: [
          'Draw the bowling crease and 1.22 m popping crease with the bowler releasing the ball over the top.',
          'Show seam grip inset and ball flight curving onto a good-length spot.',
          'Label Smooth Run-Up, Front Foot Behind 1.22 m, Straight Arm Release, and Follow-Through.'
        ],
        labels: ['Run-Up Path', 'Behind 1.22 m Crease', 'High Straight Arm', 'Seam Release', 'Good-Length Spot'],
        viva: [
          ['How many legal balls make one over?', '6 legal deliveries.'],
          ['When is a front-foot No-Ball called?', 'When no part of the bowler’s front foot lands behind the popping crease.'],
          ['What is the length of a cricket pitch?', '20.12 metres (22 yards).'],
          ['What is the weight of a men’s cricket ball?', '155.9 to 163 grams.'],
          ['Why should a bowler avoid running down the centre of the pitch?', 'It damages the playing surface for the batter and leads to umpire warnings.']
        ]
      },
      {
        name: 'High Catch & Low Catch',
        shortName: 'Catching',
        focus: 'Safe soft-handed catching to dismiss batters',
        steps: [
          'Move quickly beneath or behind the ball, keeping the head steady and both eyes fixed on it.',
          'For a low catch (below waist): cup hands with little fingers touching (“English cup”), fingers pointing down.',
          'For a high catch (above chest): use either cupped little-fingers-together at eye level or thumbs-together (“reverse cup”) fingers pointing up.',
          'Watch the ball right into the fleshy base of the fingers and draw both hands softly toward the chest to absorb the impact.'
        ],
        benefits: [
          'Directly creates wickets and saves runs for the team.',
          'Sharpens reflexes, depth perception, and agility.',
          'Builds calm team confidence in the field.'
        ],
        safety: [
          'Never point stiff fingertips straight at a fast-moving ball.',
          'Call “Mine!” loudly so two fielders do not collide.',
          'Practice first with soft balls before hard leather balls.'
        ],
        draw: [
          'Draw two side-by-side hand shapes: Low Catch (little fingers together) and High Catch (reverse cup / cupped hands).',
          'Add soft arrows pulling the ball inward toward the body.',
          'Label Low Catch (Little Fingers), High Catch (Soft Cup), Eyes on Ball, and Give With Impact.'
        ],
        labels: ['Eyes on Ball', 'Low Catch (Fingers Down)', 'High Catch (Cupped)', 'Soft Cushion Pull'],
        viva: [
          ['Why pull the hands back while catching?', 'To cushion the ball’s momentum so it does not pop out or hurt the palms.'],
          ['Which fingers touch in a standard low catch?', 'The two little fingers.'],
          ['When must a fielder shout “Mine!”?', 'Whenever going for a catch near another fielder to prevent collision.'],
          ['What happens if a catcher steps on the boundary rope while holding the ball?', 'It is not out — 6 runs are awarded to the batter.'],
          ['Which fielder may wear catching gloves and pads?', 'Only the wicket-keeper.']
        ]
      }
    ],
    terms: [
      ['Over', 'Set of 6 legal balls bowled from one end.'],
      ['LBW', 'Leg Before Wicket — batter’s pad blocks a ball heading for stumps.'],
      ['Yorker', 'Ball pitched right at the batter’s feet / popping crease.'],
      ['Maiden Over', 'An over in which zero runs are scored off the bat.'],
      ['Powerplay', 'Overs with strict limits on fielders outside the 30-yard circle.'],
      ['Stumped', 'Wicket-keeper breaks stumps while batter is out of crease.'],
      ['Duck', 'A batter getting dismissed without scoring any run (0).'],
      ['No-Ball', 'Illegal delivery awarding 1 extra run and a re-bowl.']
    ],
    playersRows: [
      ['Sachin Tendulkar', 'India', 'Bharat Ratna; 100 international centuries'],
      ['Kapil Dev', 'India', 'Captain of India’s 1983 World Cup winning team'],
      ['M. S. Dhoni', 'India', 'Captained India to 2007 T20, 2011 ODI & 2013 Champions Trophy'],
      ['Mithali Raj', 'India', 'Highest run-scorer in women’s international cricket'],
      ['Virat Kohli / Smriti Mandhana', 'India', 'Modern Indian batting icons across formats'],
      ['Sir Donald Bradman', 'Australia (World)', 'Test batting average of 99.94'],
      ['Ellyse Perry', 'Australia (World)', 'Multiple-time Women’s World Cup winning all-rounder'],
      ['Muttiah Muralitharan', 'Sri Lanka (World)', '800 Test wickets (all-time record)']
    ],
    tournamentsRows: [
      ['ICC Cricket World Cup (ODI)', 'World', 'Premier 50-over tournament every 4 years'],
      ['ICC T20 World Cup', 'World', 'Global 20-over championship (men & women)'],
      ['ICC World Test Championship', 'World', 'Two-year Test league championship'],
      ['Ranji Trophy', 'India', 'Premier domestic first-class tournament (since 1934)'],
      ['IPL & WPL', 'India', 'Leading T20 franchise leagues in India'],
      ['Cooch Behar / Vijay Merchant', 'India (Youth)', 'National under-19 and under-16 tournaments'],
      ['C. K. Nayudu / School Nationals', 'India', 'Age-group & school events using Fixed match order']
    ],
    generalViva: [
      ['What is the exact length of a cricket pitch?', '20.12 metres (22 yards).'],
      ['Give the height and total width of the stumps.', 'Height 71.1 cm; total width of 3 stumps is 22.86 cm.'],
      ['What is the maximum length of a cricket bat?', '96.5 cm (38 inches).'],
      ['How many balls are in one legal over?', '6 legal balls.'],
      ['When did India win its first ODI Cricket World Cup?', 'In 1983 under captain Kapil Dev.']
    ]
  },
  {
    name: 'Kho-Kho',
    slug: 'kho-kho',
    surfaceLabel: 'Court',
    origin: 'A traditional indigenous Indian tag game from Maharashtra; first structured rules were drafted by Deccan Gymkhana, Pune (1914).',
    governingWorld: 'IKKF (International Kho-Kho Federation, founded 2018).',
    governingIndia: 'KKFI (Kho-Kho Federation of India, founded 1955).',
    indiaHistory: 'First All-India Championship was held in 1959–60 in Vijayawada; women’s nationals began in 1960–61 in Kolhapur. Demonstrated at the 1936 Berlin Olympics.',
    olympicNote: 'Demonstrated at the 1936 Berlin Olympics; regular medal sport at the South Asian Games and National Games of India.',
    playersPerTeam: '12 players in squad (9 on court: 8 seated chasers + 1 active chaser; 3 defenders enter per batch).',
    matchDuration: '2 innings per team; each turn (chasing or running) is 9 minutes (5-minute break between turns, 9-minute break between innings).',
    scoringUnit: 'Points (1 point for each defender legally tagged out).',
    dimensionsSummary: '27 m long × 16 m wide (post-to-post distance 24 m).',
    dimensionsRows: [
      ['Court Length × Width', '27 m × 16 m', 'Flat clay, grass, or mat'],
      ['Free Zone (each end)', '1.50 m × 16 m', 'Behind each wooden post'],
      ['Post-to-Post Distance', '24 m', 'Central lane length'],
      ['Central Lane Width', '30 cm (0.30 m)', 'Runs between the 2 posts'],
      ['Cross Lanes (8 lanes)', '16 m long × 35 cm wide', 'Form 8 squares of 30 × 35 cm'],
      ['First Cross Lane from Post', '2.55 m (centre-to-post)', '2.55 m, then 2.30 m between squares'],
      ['Post Height & Diameter', '1.20–1.25 m high × 9–10 cm', 'Smooth round wooden/fibre posts']
    ],
    equipment: [
      'Two smooth cylindrical wooden posts (1.20–1.25 m tall above ground, 9–10 cm diameter)',
      'Measuring tape, lime powder or floor tape for crisp 3–5 cm lines',
      'Two stopwatches, whistle, scoreboard, and scoresheet',
      'Time-keeper placards (indicating remaining minutes)',
      'Flat canvas/grip shoes or barefoot (as permitted), numbered jersey and shorts'
    ],
    rules: [
      '8 chasers sit in the 30 × 35 cm squares facing alternate opposite sides; the 9th chaser (active) starts at a post.',
      'Defenders enter in batches of 3; when all 3 are out, the next batch must enter before the next “Kho” is given.',
      'To give a “Kho”, the active chaser touches a seated teammate’s back from behind and loudly says “Kho!” (touch and sound together).',
      'An active chaser may NOT cross the central lane except by going around a post inside the free zone.',
      'An active chaser must continue facing and moving in the chosen direction toward one post until turning around a post.',
      'Defenders may cross the central lane freely at any point inside the 27 × 16 m court.',
      'A team scores 1 point for each defender tagged out with the palm (without pushing or holding).'
    ],
    skills: [
      {
        name: 'Giving Kho (Simple & Early)',
        shortName: 'Giving Kho',
        focus: 'Passing the chase cleanly without a foul',
        steps: [
          'Sprint close behind the target seated chaser while keeping balance on the balls of the feet.',
          'Tap gently on the back (between the shoulder blades and waist) with an open palm from behind.',
          'Say the word “KHO!” clearly and loudly at the exact instant of touching (touch first/simultaneous, never word before touch).',
          'Stop immediately and sit cleanly inside the vacated 30 × 35 cm square, facing the same direction the teammate faced.'
        ],
        benefits: [
          'Transfers speed quickly to trap dodging defenders.',
          'Prevents costly Late-Kho or Early-Kho fouls.',
          'Sharpens rhythm and teamwork between chasers.'
        ],
        safety: [
          'Tap firmly with an open palm — never strike or shove the back.',
          'Keep your feet clear of the central lane boundary.',
          'Practice sitting down smoothly without sliding knees on hard ground.'
        ],
        draw: [
          'Draw the 30 cm central lane with two seated chasers facing opposite sides and an active chaser tapping one on the back.',
          'Show speech bubble “KHO!” and arrow as the new chaser bursts forward.',
          'Label Central Lane (30 cm), Tap on Back + “KHO!”, Square (30 × 35 cm), and New Chaser Start.'
        ],
        labels: ['Active Chaser', 'Open-Palm Tap + “KHO!”', 'Square (30 × 35 cm)', 'Opposite Facing', 'New Chaser Burst'],
        viva: [
          ['What are the two requirements for a legal “Kho”?', 'Touching the seated teammate’s back from behind and loudly saying “Kho!” simultaneously.'],
          ['What is the size of each sitting square?', '30 cm × 35 cm.'],
          ['Which way do the 8 seated chasers face?', 'Alternate opposite directions along the central lane.'],
          ['What happens if a chaser says “Kho” before touching?', 'It is a foul (Early Kho); the chase must pause/follow referee signal.'],
          ['May the seated chaser rise before being touched?', 'No, rising early is a foul.']
        ]
      },
      {
        name: 'Pole Dive & Pole Turn',
        shortName: 'Pole Dive',
        focus: 'Turning swiftly around the post or diving to tag a runner',
        steps: [
          'Sprint down the lane toward the 1.20 m wooden post as the defender runs near the free zone.',
          'Plant the inside foot close to the post and grip the top half of the post firmly with the near hand.',
          'For Pole Turn: swing the body tightly around the post into the opposite half-court in one rapid step.',
          'For Pole Dive: hold the post with one hand and extend the body and opposite arm fully outward to tap the defender safely.'
        ],
        benefits: [
          'Turns the chaser around rapidly to keep relentless pressure.',
          'Extends reach by more than a metre near the free zone.',
          'Strengthens grip, shoulders, and explosive agility.'
        ],
        safety: [
          'Check that the wooden post is smooth, splinter-free, and firmly fixed.',
          'Never kick legs wildly while swinging around the post.',
          'Use a soft mat when first learning pole dives.'
        ],
        draw: [
          'Draw the 1.20–1.25 m post in the 1.50 m free zone with a chaser gripping the post and reaching to tag a runner.',
          'Label Post (1.20–1.25 m), Free Zone (1.50 m), Firm Grip, Extended Reach, and Tight Turn Arrow.'
        ],
        labels: ['Post (1.20–1.25 m)', 'Free Zone (1.50 m)', 'Grip Hand', 'Extended Tag Reach', 'Turn Direction'],
        viva: [
          ['What is the height of a Kho-Kho post?', '1.20 to 1.25 m above the ground.'],
          ['How wide is the free zone behind each post?', '1.50 m × 16 m.'],
          ['Is the active chaser allowed to change direction in the free zone?', 'Yes, inside the free zone or around the post.'],
          ['What is the distance between the two posts?', '24 metres.'],
          ['What is a pole dive?', 'Holding the post with one hand while stretching outward to tag a defender.']
        ]
      },
      {
        name: 'Single Chain Running (Defence)',
        shortName: 'Chain Running',
        focus: 'Weaving smoothly around seated chasers to avoid tags',
        steps: [
          'Run in a smooth zigzag (“S” curve) crossing the central lane behind the back of one seated chaser and behind the back of the next.',
          'Stay light on the toes with short, quick strides so you can reverse suddenly.',
          'Watch the active chaser over your shoulder as you cross behind each seated player.',
          'Avoid running too close to the post when an attacker is ready to pole-dive.'
        ],
        benefits: [
          'Forces the chasing team to spend time giving repeated Khos.',
          'Builds speed, endurance, and sharp footwork.',
          'Safe, smart pattern for keeping a defender on court longer.'
        ],
        safety: [
          'Never step on or kick a seated chaser inside the square.',
          'Keep space so your batch teammates do not collide.',
          'Stay inside the 27 × 16 m boundary lines.'
        ],
        draw: [
          'Draw a top view of 5 consecutive sitting squares with a smooth “S”-shaped zigzag runner path weaving behind them.',
          'Label Sitting Squares (30 × 35 cm), Facing Arrows, Single Chain Path, and Cross Central Lane.'
        ],
        labels: ['Sitting Squares', 'Facing Directions', 'Zigzag Chain Path', 'Safe Clearance'],
        viva: [
          ['Can a defender cross the central lane?', 'Yes, defenders may cross the central lane freely.'],
          ['How many defenders enter the court in one batch?', '3 defenders per batch.'],
          ['What is the difference between single chain and double chain?', 'Single chain weaves around every 1 square; double chain weaves around every 2 squares.'],
          ['How many points are awarded when a defender is tagged?', '1 point.'],
          ['What happens if a defender steps outside the court boundary?', 'The defender is declared out.']
        ]
      },
      {
        name: 'Ring Game (Defence)',
        shortName: 'Ring Game',
        focus: 'Circling safely around one seated chaser facing away',
        steps: [
          'Choose a seated chaser facing the side opposite to where the active chaser is running.',
          'Keep the seated chaser directly between yourself and the active chaser like a moving shield.',
          'Take short side-shuffles around the back of that square while watching for a sudden Kho.',
          'The instant a Kho is given toward your side, sprint smoothly across the central lane to the next open square.'
        ],
        benefits: [
          'Uses up chasing clock seconds without tiring the defender.',
          'Improves peripheral vision and reaction speed.',
          'Great counter-tactic when trapped near the sidelines.'
        ],
        safety: [
          'Do not push or touch the seated chaser while circling.',
          'Keep knees softly bent for balanced quick side-steps.',
          'Warm up ankles before lateral shuffling.'
        ],
        draw: [
          'Draw one central sitting square with a circular dashed defender path around it and the attacker opposite.',
          'Label Seated Chaser (Shield), Defender Ring Path, Active Chaser, and Escape Arrow.'
        ],
        labels: ['Seated Chaser', 'Ring Path', 'Active Chaser', 'Quick Escape'],
        viva: [
          ['What is the ring game in Kho-Kho?', 'A defensive skill of circling around a seated chaser to keep them between you and the attacker.'],
          ['How many minutes is one chasing turn?', '9 minutes (7 minutes for sub-juniors).'],
          ['How many players play on the court for the chasing team?', '9 players (8 seated + 1 active).'],
          ['What is the ring size? Is there a drawn ring?', 'No ring is drawn; it is an imaginary circle around one sitting square.'],
          ['How does the chasing team break a ring game?', 'By using a quick fake Kho or timing a chain attack with teammates.']
        ]
      }
    ],
    terms: [
      ['Chaser', 'Attacking player sitting in a square or actively tagging.'],
      ['Runner (Defender)', 'Defending player trying to avoid being tagged for 9 minutes.'],
      ['Central Lane', '30 cm wide strip running 24 m between the two posts.'],
      ['Cross Lane', 'Eight 35 cm wide lanes crossing the central lane.'],
      ['Free Zone', '1.50 m × 16 m area behind each post.'],
      ['Late Kho', 'Foul when chaser fails to give Kho cleanly/promptly on touch.'],
      ['Fake Kho', 'Pretending to give a Kho to mislead the defender without touching.'],
      ['Lona / All Out', 'All defenders dismissed rapidly; bonus noted per event format.']
    ],
    playersRows: [
      ['Sudhir Parab', 'India', 'First Kho-Kho player to win the Arjuna Award (1970)'],
      ['Shobha Narayan', 'India', 'Arjuna Awardee (1998); famed women’s Kho-Kho star'],
      ['Sarika Kale', 'India', 'Former India women’s captain; Arjuna Awardee (2020)'],
      ['Pratik Waikar', 'India', 'Captain of India men’s Kho-Kho team'],
      ['Priyanka Ingle', 'India', 'Captain of India women’s team at 2025 Kho-Kho World Cup'],
      ['M. S. Tyagi', 'India', 'Veteran Indian Kho-Kho leader & promoter'],
      ['Sumeet Bhatia', 'India', 'Senior National & Arjuna nominee defender'],
      ['Nepal / Sri Lanka Stars', 'South Asia', 'Regular finalists in South Asian & World events']
    ],
    tournamentsRows: [
      ['Kho-Kho World Cup', 'World', 'Inaugural edition hosted in New Delhi (2025)'],
      ['Asian Kho-Kho Championship', 'Asia', 'Continental championship for men & women'],
      ['South Asian Games', 'South Asia', 'Regional multi-sport event'],
      ['Senior National Championship', 'India', 'Annual KKFI championship (since 1959–60)'],
      ['Federation Cup', 'India', 'Top-ranked Indian state teams tournament'],
      ['Ultimate Kho-Kho', 'India', 'Professional indoor mat league in India'],
      ['SGFI & CBSE Nationals', 'School (India)', 'School tournaments using Fixed match order']
    ],
    generalViva: [
      ['What is the size of a senior Kho-Kho court?', '27 m long × 16 m wide.'],
      ['How many players are on the court per chasing team?', '9 players (8 seated + 1 active).'],
      ['What is the distance between the two posts?', '24 metres (with 1.50 m free zones behind each).'],
      ['What is the size of each sitting square?', '30 cm × 35 cm.'],
      ['How long is each turn in a senior match?', '9 minutes (2 innings per team).']
    ]
  }
];
