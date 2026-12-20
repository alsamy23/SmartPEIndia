import React from 'react';
import type { SpreadDiagramSpec } from './recordFileTypes.ts';

const NAVY = '#0D2B52';
const GOLD = '#D4A017';
const WHITE = '#FFFFFF';

type Pt = [number, number];

interface SkeletonPose {
  head: Pt;
  r?: number;
  neck: Pt;
  mid: Pt; // mid-spine for smooth arch/curve
  hip: Pt;
  lElb: Pt;
  lHand: Pt;
  rElb: Pt;
  rHand: Pt;
  lKnee: Pt;
  lFoot: Pt;
  rKnee: Pt;
  rFoot: Pt;
  /** Optional extra SVG cues inside local 240x210 box */
  cue?: 'up' | 'down' | 'twist' | 'arch' | 'breath-alt' | 'breath-belly' | 'hold' | 'side';
  cueText?: string;
}

const PoseFigure: React.FC<{ pose: SkeletonPose; ox: number; oy: number }> = ({ pose, ox, oy }) => {
  const r = pose.r ?? 13;
  return (
    <g transform={`translate(${ox}, ${oy})`} strokeLinecap="round" strokeLinejoin="round">
      {/* Yoga mat strip */}
      <rect x={16} y={182} width={208} height={9} rx={4} fill={GOLD} fillOpacity={0.28} stroke={GOLD} strokeWidth={1.5} />
      <line x1={12} y1={191} x2={228} y2={191} stroke={NAVY} strokeOpacity={0.35} strokeWidth={1} />

      {/* Back limbs (subtle navy opacity for depth) */}
      <g stroke={NAVY} strokeOpacity={0.55} fill="none">
        <polyline points={`${pose.neck[0]},${pose.neck[1]} ${pose.rElb[0]},${pose.rElb[1]} ${pose.rHand[0]},${pose.rHand[1]}`} strokeWidth={6} />
        <polyline points={`${pose.hip[0]},${pose.hip[1]} ${pose.rKnee[0]},${pose.rKnee[1]} ${pose.rFoot[0]},${pose.rFoot[1]}`} strokeWidth={7} />
      </g>

      {/* Curved torso / spine */}
      <path
        d={`M ${pose.neck[0]} ${pose.neck[1]} Q ${pose.mid[0]} ${pose.mid[1]} ${pose.hip[0]} ${pose.hip[1]}`}
        stroke={NAVY}
        strokeWidth={11}
        fill="none"
      />
      {/* Spine alignment highlight */}
      <path
        d={`M ${pose.neck[0]} ${pose.neck[1]} Q ${pose.mid[0]} ${pose.mid[1]} ${pose.hip[0]} ${pose.hip[1]}`}
        stroke={GOLD}
        strokeWidth={2}
        strokeDasharray="3 3"
        fill="none"
      />

      {/* Front limbs */}
      <g stroke={NAVY} fill="none">
        <polyline points={`${pose.neck[0]},${pose.neck[1]} ${pose.lElb[0]},${pose.lElb[1]} ${pose.lHand[0]},${pose.lHand[1]}`} strokeWidth={6.5} />
        <polyline points={`${pose.hip[0]},${pose.hip[1]} ${pose.lKnee[0]},${pose.lKnee[1]} ${pose.lFoot[0]},${pose.lFoot[1]}`} strokeWidth={7.5} />
      </g>

      {/* Joint accents */}
      {[pose.lHand, pose.rHand, pose.lFoot, pose.rFoot].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={2.8} fill={GOLD} stroke={NAVY} strokeWidth={1} />
      ))}

      {/* Head */}
      <circle cx={pose.head[0]} cy={pose.head[1]} r={r} fill={WHITE} stroke={NAVY} strokeWidth={3.5} />
      <circle cx={pose.head[0]} cy={pose.head[1]} r={3} fill={GOLD} />

      {/* Motion / breath cues */}
      {pose.cue === 'up' && (
        <g stroke={GOLD} strokeWidth={2.5} fill="none">
          <line x1={pose.head[0] + 42} y1={95} x2={pose.head[0] + 42} y2={38} />
          <polyline points={`${pose.head[0] + 35},46 ${pose.head[0] + 42},36 ${pose.head[0] + 49},46`} />
        </g>
      )}
      {pose.cue === 'down' && (
        <g stroke={GOLD} strokeWidth={2.5} fill="none">
          <path d="M 155 75 Q 178 110 158 145" />
          <polyline points="152,138 158,147 166,140" />
        </g>
      )}
      {pose.cue === 'twist' && (
        <g stroke={GOLD} strokeWidth={2.5} fill="none">
          <path d="M 70 92 A 50 18 0 0 1 170 92" />
          <polyline points="163,84 171,93 160,96" />
          <polyline points="77,84 69,93 80,96" />
        </g>
      )}
      {pose.cue === 'arch' && (
        <g stroke={GOLD} strokeWidth={2} strokeDasharray="4 3" fill="none">
          <path d="M 65 110 Q 120 45 175 110" />
        </g>
      )}
      {pose.cue === 'side' && (
        <g stroke={GOLD} strokeWidth={2.5} fill="none">
          <path d="M 100 50 Q 148 48 166 86" />
          <polyline points="158,83 167,88 168,78" />
        </g>
      )}
      {pose.cue === 'breath-alt' && (
        <g stroke={GOLD} strokeWidth={2} fill="none">
          <path d="M 92 66 Q 72 52 80 34" />
          <polyline points="74,39 80,32 85,40" />
          <path d="M 148 66 Q 168 52 160 34" strokeDasharray="3 2" />
          <polyline points="145,58 148,68 156,62" />
          <text x={58} y={26} fontSize={9.5} fontWeight={700} fill={NAVY}>Inhale L</text>
          <text x={142} y={26} fontSize={9.5} fontWeight={700} fill={NAVY}>Exhale R</text>
        </g>
      )}
      {pose.cue === 'breath-belly' && (
        <g stroke={GOLD} strokeWidth={2} fill="none">
          <line x1={120} y1={134} x2={92} y2={134} />
          <polyline points="99,129 91,134 99,139" />
          <path d="M 92 62 Q 66 56 54 44" />
          <polyline points="55,52 53,43 62,45" />
          <text x={42} y={36} fontSize={9.5} fontWeight={700} fill={NAVY}>Active Exhale</text>
        </g>
      )}
      {pose.cue === 'hold' && (
        <g>
          <rect x={162} y={20} width={64} height={22} rx={6} fill={GOLD} fillOpacity={0.2} stroke={GOLD} strokeWidth={1.2} />
          <text x={194} y={34} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={NAVY}>Hold 15–30s</text>
        </g>
      )}

      {pose.cueText && (
        <text x={120} y={207} textAnchor="middle" fontSize={10} fontWeight={700} fill={NAVY} fillOpacity={0.85}>
          {pose.cueText}
        </text>
      )}
    </g>
  );
};

// Reusable standard start poses
const STAND_START: SkeletonPose = {
  head: [120, 46], neck: [120, 62], mid: [120, 88], hip: [120, 114],
  lElb: [104, 88], lHand: [102, 116], rElb: [136, 88], rHand: [138, 116],
  lKnee: [112, 148], lFoot: [110, 180], rKnee: [128, 148], rFoot: [130, 180],
  cueText: 'Stand tall, feet together'
};

const STAND_WIDE_START: SkeletonPose = {
  head: [120, 48], neck: [120, 64], mid: [120, 90], hip: [120, 116],
  lElb: [86, 68], lHand: [56, 68], rElb: [154, 68], rHand: [184, 68],
  lKnee: [96, 150], lFoot: [78, 180], rKnee: [144, 150], rFoot: [162, 180],
  cueText: 'Feet wide, arms relaxed/side'
};

const SUPINE_START: SkeletonPose = {
  head: [48, 166], neck: [64, 170], mid: [96, 172], hip: [124, 172],
  lElb: [90, 176], lHand: [116, 176], rElb: [88, 164], rHand: [114, 164],
  lKnee: [160, 174], lFoot: [198, 176], rKnee: [160, 168], rFoot: [196, 170],
  cueText: 'Lie flat on back, legs straight'
};

const PRONE_START: SkeletonPose = {
  head: [50, 168], neck: [66, 172], mid: [96, 174], hip: [126, 174],
  lElb: [86, 176], lHand: [66, 178], rElb: [92, 168], rHand: [72, 170],
  lKnee: [162, 176], lFoot: [198, 178], rKnee: [162, 170], rFoot: [196, 172],
  cueText: 'Lie flat on stomach, chin on mat'
};

const DANDASANA_START: SkeletonPose = {
  head: [78, 96], neck: [78, 112], mid: [78, 140], hip: [78, 168],
  lElb: [86, 142], lHand: [92, 176], rElb: [70, 142], rHand: [66, 176],
  lKnee: [132, 172], lFoot: [188, 174], rKnee: [130, 166], rFoot: [184, 168],
  cueText: 'Sit tall, legs stretched forward'
};

const KNEEL_START: SkeletonPose = {
  head: [118, 102], neck: [118, 118], mid: [118, 142], hip: [118, 162],
  lElb: [126, 142], lHand: [142, 160], rElb: [108, 142], rHand: [124, 160],
  lKnee: [146, 176], lFoot: [104, 178], rKnee: [142, 170], rFoot: [100, 172],
  cueText: 'Sit on heels (Vajrasana base)'
};

const CROSS_START: SkeletonPose = {
  head: [120, 88], neck: [120, 106], mid: [120, 134], hip: [120, 164],
  lElb: [94, 132], lHand: [82, 158], rElb: [146, 132], rHand: [158, 158],
  lKnee: [80, 168], lFoot: [118, 176], rKnee: [160, 168], rFoot: [122, 176],
  cueText: 'Sit comfortably cross-legged'
};

const ASANA_POSES: Record<string, { title: string; start: SkeletonPose; final: SkeletonPose; startLbl: string; finalLbl: string }> = {
  'yoga-tadasana': {
    title: 'Tadasana (Mountain / Palm Tree Pose)',
    startLbl: 'Start Position (Standing)',
    finalLbl: 'Final Position (On Toes)',
    start: STAND_START,
    final: {
      head: [120, 52], neck: [120, 68], mid: [120, 92], hip: [120, 116],
      lElb: [112, 42], lHand: [118, 18], rElb: [128, 42], rHand: [122, 18],
      lKnee: [114, 146], lFoot: [114, 178], rKnee: [126, 146], rFoot: [126, 178],
      cue: 'up', cueText: 'Arms stretched up, heels lifted'
    }
  },
  'yoga-katichakrasana': {
    title: 'Katichakrasana (Standing Spinal Twist)',
    startLbl: 'Start (Feet Shoulder-Width)',
    finalLbl: 'Final (Waist Twisted)',
    start: { ...STAND_WIDE_START, lFoot: [96, 180], rFoot: [144, 180], lKnee: [100, 148], rKnee: [140, 148], cueText: 'Feet shoulder-width apart' },
    final: {
      head: [132, 48], neck: [124, 64], mid: [120, 90], hip: [120, 116],
      lElb: [148, 72], lHand: [176, 68], rElb: [94, 78], rHand: [112, 98],
      lKnee: [100, 148], lFoot: [96, 180], rKnee: [140, 148], rFoot: [144, 180],
      cue: 'twist', cueText: 'Twist waist gently left & right'
    }
  },
  'yoga-pavanmuktasana': {
    title: 'Pavanmuktasana (Wind-Relieving Pose)',
    startLbl: 'Start (Supine on Mat)',
    finalLbl: 'Final (Knees Hugged to Chest)',
    start: SUPINE_START,
    final: {
      head: [78, 140], neck: [90, 152], mid: [112, 170], hip: [144, 168],
      lElb: [108, 148], lHand: [132, 134], rElb: [114, 154], rHand: [138, 140],
      lKnee: [124, 128], lFoot: [158, 148], rKnee: [130, 134], rFoot: [164, 154],
      cue: 'hold', cueText: 'Hug knees tight, nose near knees'
    }
  },
  'yoga-matsyasana': {
    title: 'Matsyasana (Fish Pose)',
    startLbl: 'Start (Supine on Mat)',
    finalLbl: 'Final (Chest Lifted, Crown Down)',
    start: SUPINE_START,
    final: {
      head: [58, 170], neck: [76, 152], mid: [100, 128], hip: [128, 170],
      lElb: [96, 176], lHand: [124, 174], rElb: [92, 170], rHand: [120, 168],
      lKnee: [162, 174], lFoot: [196, 176], rKnee: [162, 168], rFoot: [194, 170],
      cue: 'arch', cueText: 'Arch chest upward, crown touches mat'
    }
  },
  'yoga-halasana': {
    title: 'Halasana (Plough Pose)',
    startLbl: 'Start (Supine on Mat)',
    finalLbl: 'Final (Toes Behind Head)',
    start: SUPINE_START,
    final: {
      head: [116, 170], neck: [104, 162], mid: [112, 118], hip: [120, 82],
      lElb: [148, 174], lHand: [184, 176], rElb: [146, 168], rHand: [182, 170],
      lKnee: [82, 126], lFoot: [48, 178], rKnee: [88, 130], rFoot: [54, 178],
      cue: 'hold', cueText: 'Toes touch floor behind head'
    }
  },
  'yoga-paschimottanasana': {
    title: 'Paschimottanasana (Seated Forward Bend)',
    startLbl: 'Start (Dandasana)',
    finalLbl: 'Final (Folded Over Legs)',
    start: DANDASANA_START,
    final: {
      head: [148, 138], neck: [130, 140], mid: [102, 132], hip: [72, 168],
      lElb: [158, 152], lHand: [188, 168], rElb: [154, 146], rHand: [184, 164],
      lKnee: [130, 174], lFoot: [188, 174], rKnee: [128, 168], rFoot: [186, 168],
      cue: 'down', cueText: 'Exhale, bend forward, hold toes'
    }
  },
  'yoga-ardha-matsyendrasana': {
    title: 'Ardha Matsyendrasana (Half Spinal Twist)',
    startLbl: 'Start (Dandasana)',
    finalLbl: 'Final (Seated Twist)',
    start: DANDASANA_START,
    final: {
      head: [130, 88], neck: [122, 106], mid: [120, 136], hip: [118, 166],
      lElb: [94, 126], lHand: [114, 164], rElb: [144, 136], rHand: [156, 176],
      lKnee: [108, 128], lFoot: [126, 174], rKnee: [82, 170], rFoot: [146, 172],
      cue: 'twist', cueText: 'Twist spine over bent knee'
    }
  },
  'yoga-dhanurasana': {
    title: 'Dhanurasana (Bow Pose)',
    startLbl: 'Start (Prone on Mat)',
    finalLbl: 'Final (Bow Arch Shape)',
    start: PRONE_START,
    final: {
      head: [62, 92], neck: [74, 110], mid: [108, 170], hip: [146, 156],
      lElb: [116, 106], lHand: [164, 96], rElb: [118, 112], rHand: [166, 102],
      lKnee: [178, 134], lFoot: [168, 92], rKnee: [182, 138], rFoot: [170, 98],
      cue: 'arch', cueText: 'Hold ankles, lift chest & thighs'
    }
  },
  'yoga-ushtrasana': {
    title: 'Ushtrasana (Camel Pose)',
    startLbl: 'Start (Kneeling Tall)',
    finalLbl: 'Final (Backward Arch)',
    start: {
      head: [110, 68], neck: [110, 84], mid: [110, 112], hip: [110, 136],
      lElb: [102, 112], lHand: [106, 138], rElb: [120, 112], rHand: [116, 138],
      lKnee: [110, 176], lFoot: [156, 178], rKnee: [116, 172], rFoot: [160, 174],
      cueText: 'Kneel upright, hips above knees'
    },
    final: {
      head: [166, 98], neck: [148, 102], mid: [118, 106], hip: [102, 136],
      lElb: [156, 136], lHand: [164, 174], rElb: [162, 136], rHand: [170, 174],
      lKnee: [102, 176], lFoot: [162, 178], rKnee: [108, 172], rFoot: [168, 174],
      cue: 'arch', cueText: 'Push hips forward, hold heels'
    }
  },
  'yoga-trikonasana': {
    title: 'Trikonasana (Triangle Pose)',
    startLbl: 'Start (Wide Stance)',
    finalLbl: 'Final (Side Triangle)',
    start: STAND_WIDE_START,
    final: {
      head: [168, 96], neck: [152, 104], mid: [126, 110], hip: [102, 116],
      lElb: [152, 140], lHand: [158, 176], rElb: [152, 68], rHand: [152, 34],
      lKnee: [86, 148], lFoot: [70, 180], rKnee: [132, 148], rFoot: [158, 180],
      cue: 'side', cueText: 'Bend sideways, top arm vertical'
    }
  },
  'yoga-ardha-chakrasana': {
    title: 'Ardha Chakrasana (Half Wheel Pose)',
    startLbl: 'Start (Standing Tall)',
    finalLbl: 'Final (Gentle Backbend)',
    start: STAND_START,
    final: {
      head: [164, 72], neck: [148, 78], mid: [124, 92], hip: [104, 118],
      lElb: [136, 112], lHand: [118, 118], rElb: [142, 112], rHand: [122, 120],
      lKnee: [106, 150], lFoot: [108, 180], rKnee: [114, 150], rFoot: [116, 180],
      cue: 'arch', cueText: 'Hands support waist, arch back'
    }
  },
  'yoga-bhujangasana': {
    title: 'Bhujangasana (Cobra Pose)',
    startLbl: 'Start (Prone on Mat)',
    finalLbl: 'Final (Chest Raised)',
    start: PRONE_START,
    final: {
      head: [66, 78], neck: [72, 96], mid: [88, 146], hip: [124, 172],
      lElb: [80, 138], lHand: [76, 178], rElb: [88, 138], rHand: [86, 178],
      lKnee: [162, 176], lFoot: [200, 178], rKnee: [162, 170], rFoot: [198, 172],
      cue: 'arch', cueText: 'Palms under shoulders, navel down'
    }
  },
  'yoga-mandukasana': {
    title: 'Mandukasana (Frog Pose)',
    startLbl: 'Start (Vajrasana)',
    finalLbl: 'Final (Fists at Navel, Fold)',
    start: KNEEL_START,
    final: {
      head: [164, 128], neck: [146, 132], mid: [116, 134], hip: [90, 158],
      lElb: [128, 148], lHand: [114, 148], rElb: [132, 142], rHand: [118, 142],
      lKnee: [136, 176], lFoot: [84, 178], rKnee: [132, 170], rFoot: [80, 172],
      cue: 'down', cueText: 'Fists press navel, bend forward'
    }
  },
  'yoga-gomukhasana': {
    title: 'Gomukhasana (Cow Face Pose)',
    startLbl: 'Start (Seated)',
    finalLbl: 'Final (Hands Clasped Behind)',
    start: DANDASANA_START,
    final: {
      head: [120, 78], neck: [120, 96], mid: [120, 126], hip: [120, 158],
      lElb: [100, 62], lHand: [120, 114], rElb: [146, 136], rHand: [120, 120],
      lKnee: [120, 150], lFoot: [162, 176], rKnee: [120, 166], rFoot: [78, 176],
      cue: 'hold', cueText: 'Knees stacked, clasp hands behind'
    }
  },
  'yoga-shalabhasana': {
    title: 'Shalabhasana (Locust Pose)',
    startLbl: 'Start (Prone on Mat)',
    finalLbl: 'Final (Legs Lifted Straight)',
    start: PRONE_START,
    final: {
      head: [54, 164], neck: [70, 168], mid: [100, 172], hip: [128, 168],
      lElb: [94, 178], lHand: [122, 178], rElb: [92, 174], rHand: [120, 174],
      lKnee: [162, 142], lFoot: [198, 112], rKnee: [164, 148], rFoot: [200, 120],
      cue: 'up', cueText: 'Chin on mat, lift straight legs'
    }
  },
  'yoga-vajrasana': {
    title: 'Vajrasana (Thunderbolt / Diamond Pose)',
    startLbl: 'Start (Dandasana)',
    finalLbl: 'Final (Seated on Heels)',
    start: DANDASANA_START,
    final: { ...KNEEL_START, cue: 'hold', cueText: 'Spine straight, palms on knees' }
  },
  'yoga-sukhasana': {
    title: 'Sukhasana (Easy Cross-Legged Pose)',
    startLbl: 'Start (Dandasana)',
    finalLbl: 'Final (Calm Upright Sit)',
    start: DANDASANA_START,
    final: { ...CROSS_START, cue: 'hold', cueText: 'Back tall, eyes gently closed' }
  },
  'yoga-chakrasana': {
    title: 'Chakrasana (Wheel Pose)',
    startLbl: 'Start (Supine, Knees Bent)',
    finalLbl: 'Final (Full Wheel Arch)',
    start: {
      head: [48, 166], neck: [64, 170], mid: [96, 172], hip: [124, 172],
      lElb: [56, 152], lHand: [48, 176], rElb: [60, 148], rHand: [52, 172],
      lKnee: [152, 134], lFoot: [168, 178], rKnee: [158, 136], rFoot: [174, 178],
      cueText: 'Feet flat, palms beside ears'
    },
    final: {
      head: [78, 128], neck: [84, 108], mid: [120, 68], hip: [156, 108],
      lElb: [74, 142], lHand: [68, 178], rElb: [80, 142], rHand: [74, 178],
      lKnee: [168, 142], lFoot: [176, 178], rKnee: [174, 142], rFoot: [182, 178],
      cue: 'arch', cueText: 'Lift hips & chest into full wheel'
    }
  },
  'yoga-uttanpadasana': {
    title: 'Uttanpadasana (Raised Leg Pose)',
    startLbl: 'Start (Supine on Mat)',
    finalLbl: 'Final (Legs at 30°–45°)',
    start: SUPINE_START,
    final: {
      head: [48, 166], neck: [64, 170], mid: [96, 172], hip: [124, 172],
      lElb: [92, 176], lHand: [120, 176], rElb: [90, 168], rHand: [118, 168],
      lKnee: [158, 144], lFoot: [190, 114], rKnee: [162, 148], rFoot: [194, 120],
      cue: 'up', cueText: 'Lift straight legs to 30°–45°'
    }
  },
  'yoga-ardha-halasana': {
    title: 'Ardha Halasana (Half Plough Pose)',
    startLbl: 'Start (Supine on Mat)',
    finalLbl: 'Final (Legs Vertical at 90°)',
    start: SUPINE_START,
    final: {
      head: [48, 166], neck: [64, 170], mid: [96, 172], hip: [124, 172],
      lElb: [92, 176], lHand: [120, 176], rElb: [90, 168], rHand: [118, 168],
      lKnee: [124, 126], lFoot: [124, 76], rKnee: [132, 126], rFoot: [132, 76],
      cue: 'hold', cueText: 'Legs straight upright at 90°'
    }
  },
  'yoga-shavasana': {
    title: 'Shavasana (Corpse / Relaxation Pose)',
    startLbl: 'Start (Lie Down)',
    finalLbl: 'Final (Fully Relaxed)',
    start: SUPINE_START,
    final: {
      head: [48, 166], neck: [64, 170], mid: [96, 172], hip: [124, 172],
      lElb: [88, 180], lHand: [118, 182], rElb: [88, 158], rHand: [118, 156],
      lKnee: [160, 178], lFoot: [198, 182], rKnee: [160, 162], rFoot: [198, 158],
      cue: 'hold', cueText: 'Arms away, palms up, slow breath'
    }
  },
  'yoga-vakrasana': {
    title: 'Vakrasana (Twisted Pose)',
    startLbl: 'Start (Dandasana)',
    finalLbl: 'Final (One Leg Straight Twist)',
    start: DANDASANA_START,
    final: {
      head: [108, 92], neck: [100, 108], mid: [94, 138], hip: [90, 168],
      lElb: [74, 138], lHand: [62, 176], rElb: [118, 132], rHand: [130, 166],
      lKnee: [122, 130], lFoot: [132, 174], rKnee: [142, 172], rFoot: [192, 174],
      cue: 'twist', cueText: 'One leg straight, gentle spinal twist'
    }
  },
  'yoga-makarasana': {
    title: 'Makarasana (Crocodile Pose)',
    startLbl: 'Start (Prone on Mat)',
    finalLbl: 'Final (Relaxed on Stomach)',
    start: PRONE_START,
    final: {
      head: [58, 148], neck: [76, 160], mid: [104, 172], hip: [132, 174],
      lElb: [60, 178], lHand: [56, 158], rElb: [68, 174], rHand: [64, 156],
      lKnee: [166, 178], lFoot: [204, 180], rKnee: [166, 166], rFoot: [204, 162],
      cue: 'hold', cueText: 'Chin on palms, heels facing inward'
    }
  },
  'yoga-anulom-vilom': {
    title: 'Anulom Vilom (Alternate Nostril Breathing)',
    startLbl: 'Start (Calm Upright Sit)',
    finalLbl: 'Final (Vishnu Mudra)',
    start: CROSS_START,
    final: {
      ...CROSS_START,
      rElb: [148, 118], rHand: [124, 90],
      cue: 'breath-alt', cueText: 'Gentle breath: Inhale L → Exhale R'
    }
  },
  'yoga-kapalbhati': {
    title: 'Kapalbhati (Frontal Brain Cleansing)',
    startLbl: 'Start (Calm Upright Sit)',
    finalLbl: 'Final (Active Exhale, Passive In)',
    start: CROSS_START,
    final: {
      ...CROSS_START,
      cue: 'breath-belly', cueText: 'Quick exhale, belly pulls inward'
    }
  }
};

export const YOGA_DIAGRAM_KEYS = new Set<string>(['p2-intro', ...Object.keys(ASANA_POSES)]);

export function renderYogaDiagram(key: string, spec: SpreadDiagramSpec): React.ReactNode | null {
  if (key === 'p2-intro') {
    const diseases = [
      ['1. Obesity', 'Weight & core control', 'Pick 2 asanas'],
      ['2. Diabetes', 'Pancreas & metabolism', 'Pick 2 asanas'],
      ['3. Asthma', 'Lung & chest opening', 'Pick 2 asanas'],
      ['4. Hypertension', 'Calm mind & BP care', 'Pick 2 asanas'],
      ['5. Back Pain', 'Spine strength & ease', 'Pick 2 asanas'],
      ['6. Arthritis', 'Gentle joint mobility', 'Pick 2 asanas']
    ];
    return (
      <g>
        <rect x={16} y={16} width={568} height={388} rx={14} fill={WHITE} stroke={NAVY} strokeWidth={2.5} />
        <rect x={32} y={30} width={536} height={42} rx={8} fill={NAVY} />
        <text x={300} y={56} textAnchor="middle" fontSize={15} fontWeight={800} fill={WHITE}>
          PRACTICAL 2: YOGA ASANAS FOR 6 LIFESTYLE DISEASES
        </text>
        <text x={300} y={92} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={NAVY}>
          Select 2 prescribed asanas under each disease (shared asanas print once with separate benefits)
        </text>

        {diseases.map(([name, desc, note], i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const x = 36 + col * 270;
          const y = 110 + row * 78;
          return (
            <g key={name}>
              <rect x={x} y={y} width={258} height={64} rx={10} fill={GOLD} fillOpacity={0.12} stroke={NAVY} strokeWidth={1.8} />
              <rect x={x} y={y} width={8} height={64} rx={3} fill={GOLD} />
              <text x={x + 20} y={y + 24} fontSize={13.5} fontWeight={800} fill={NAVY}>{name}</text>
              <text x={x + 20} y={y + 42} fontSize={10.5} fontWeight={600} fill={NAVY} fillOpacity={0.8}>{desc}</text>
              <rect x={x + 168} y={y + 18} width={78} height={24} rx={6} fill={NAVY} />
              <text x={x + 207} y={y + 34} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={GOLD}>{note}</text>
            </g>
          );
        })}

        <rect x={36} y={352} width={528} height={36} rx={8} fill={NAVY} fillOpacity={0.07} stroke={GOLD} strokeWidth={1.5} />
        <text x={300} y={374} textAnchor="middle" fontSize={11} fontWeight={800} fill={NAVY}>
          Each Sheet Includes: Procedure · Benefits · Contraindications · 5 Viva Points · Start &amp; Final Pose
        </text>
      </g>
    );
  }

  const poseEntry = ASANA_POSES[key];
  if (!poseEntry) return null;

  const chips = (spec.labels || []).slice(0, 4);

  return (
    <g>
      <rect x={16} y={16} width={568} height={388} rx={14} fill={WHITE} stroke={NAVY} strokeWidth={2.5} />
      {/* Header strip */}
      <rect x={32} y={28} width={536} height={36} rx={8} fill={NAVY} />
      <text x={300} y={51} textAnchor="middle" fontSize={14} fontWeight={800} fill={WHITE}>
        {poseEntry.title}
      </text>

      {/* Left box: Start position */}
      <rect x={32} y={78} width={250} height={254} rx={10} fill={WHITE} stroke={NAVY} strokeWidth={1.6} strokeOpacity={0.5} />
      <rect x={32} y={78} width={250} height={26} rx={8} fill={NAVY} fillOpacity={0.08} />
      <text x={157} y={95} textAnchor="middle" fontSize={11} fontWeight={800} fill={NAVY}>
        {poseEntry.startLbl}
      </text>
      <PoseFigure pose={poseEntry.start} ox={37} oy={112} />

      {/* Transition arrow */}
      <g stroke={GOLD} strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <line x1={288} y1={205} x2={312} y2={205} />
        <polyline points="304,197 313,205 304,213" />
      </g>

      {/* Right box: Final position */}
      <rect x={318} y={78} width={250} height={254} rx={10} fill={GOLD} fillOpacity={0.06} stroke={GOLD} strokeWidth={2} />
      <rect x={318} y={78} width={250} height={26} rx={8} fill={GOLD} fillOpacity={0.25} />
      <text x={443} y={95} textAnchor="middle" fontSize={11} fontWeight={800} fill={NAVY}>
        {poseEntry.finalLbl}
      </text>
      <PoseFigure pose={poseEntry.final} ox={323} oy={112} />

      {/* Key callout label row */}
      <g transform="translate(32, 344)">
        <text x={0} y={13} fontSize={10} fontWeight={800} fill={NAVY}>KEY LABELS:</text>
        {chips.map((lbl, idx) => {
          const w = 128;
          const x = idx === 0 ? 0 : idx * 134;
          const clean = lbl.length > 22 ? lbl.slice(0, 21) + '…' : lbl;
          return (
            <g key={idx} transform={`translate(${x}, 20)`}>
              <rect x={0} y={0} width={w} height={26} rx={6} fill={WHITE} stroke={NAVY} strokeWidth={1.2} />
              <circle cx={9} cy={13} r={3} fill={GOLD} />
              <text x={16} y={16.5} fontSize={8.8} fontWeight={700} fill={NAVY}>{clean}</text>
            </g>
          );
        })}
      </g>
    </g>
  );
}
