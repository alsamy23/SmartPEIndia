import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, ClipboardCopy, Hand, Play, RotateCcw, ShieldCheck, Square, TriangleAlert, VideoOff } from 'lucide-react';
import { BIOMECH_SETUPS, analyseSession, assessFraming, type BiomechResult, type BiomechTestId, type PoseFrame } from '../../utils/academyBiomechanics.ts';
import { loadPoseLandmarker, type PoseLandmarkerLike } from '../../utils/mediapipePoseLoader.ts';
import { SKELETON_CONNECTIONS, type PoseLandmark } from '../../utils/poseBiomechanics.ts';

export const AcademyCameraSkillLab: React.FC = () => {
  const [testId, setTestId] = useState<BiomechTestId>('jump');
  const setup = BIOMECH_SETUPS.find((s) => s.id === testId)!;
  const [heightCm, setHeightCm] = useState(150);
  const [distanceM, setDistanceM] = useState(20);
  const [manualValue, setManualValue] = useState('');
  const [cameraOn, setCameraOn] = useState(false);
  const [recording, setRecording] = useState(false);
  const [status, setStatus] = useState('Choose test. Place phone as shown. Then start camera.');
  const [framing, setFraming] = useState(assessFraming(undefined));
  const [result, setResult] = useState<BiomechResult | null>(null);
  const [saved, setSaved] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('smartpe_biomech_results') || '[]'); } catch { return []; } });
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<PoseLandmarkerLike | null>(null);
  const rafRef = useRef(0);
  const framesRef = useRef<PoseFrame[]>([]);
  const recordingRef = useRef(false);
  const lastDetectRef = useRef(0);

  const stopCamera = () => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null; setCameraOn(false); setRecording(false); recordingRef.current = false;
  };
  useEffect(() => () => stopCamera(), []);

  const draw = (lm?: PoseLandmark[]) => {
    const canvas = canvasRef.current, video = videoRef.current; if (!canvas || !video) return;
    canvas.width = video.clientWidth; canvas.height = video.clientHeight;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Safe frame: keep player inside gold box
    ctx.strokeStyle = '#D4A017'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
    ctx.strokeRect(canvas.width * 0.06, canvas.height * 0.05, canvas.width * 0.88, canvas.height * 0.9);
    ctx.setLineDash([]);
    if (!lm) return;
    ctx.strokeStyle = '#22c55e'; ctx.fillStyle = '#facc15'; ctx.lineWidth = 3;
    for (const [a, b] of SKELETON_CONNECTIONS) { const p = lm[a], q = lm[b]; if (!p || !q) continue; ctx.beginPath(); ctx.moveTo(p.x * canvas.width, p.y * canvas.height); ctx.lineTo(q.x * canvas.width, q.y * canvas.height); ctx.stroke(); }
    for (const p of lm) { ctx.beginPath(); ctx.arc(p.x * canvas.width, p.y * canvas.height, 4, 0, Math.PI * 2); ctx.fill(); }
  };

  const loop = () => {
    const video = videoRef.current;
    if (video && landmarkerRef.current && video.readyState >= 2) {
      const now = performance.now();
      if (now - lastDetectRef.current >= 33) {
        lastDetectRef.current = now;
        try {
          const detected = landmarkerRef.current.detectForVideo(video, now);
          const lm = detected?.landmarks?.[0] as PoseLandmark[] | undefined;
          draw(lm);
          if (lm) {
            setFraming(assessFraming(lm));
            if (recordingRef.current) framesRef.current.push({ t: now, landmarks: lm });
          }
        } catch { /* one bad frame must not kill session */ }
      }
    }
    rafRef.current = requestAnimationFrame(loop);
  };

  const startCamera = async () => {
    setResult(null); setStatus('Loading on-device pose AI…');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera not available in this browser.');
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      landmarkerRef.current = await loadPoseLandmarker();
      setCameraOn(true); setStatus('Camera on. Keep full body inside gold box. Green skeleton = player detected.');
      cancelAnimationFrame(rafRef.current); loop();
    } catch (e: any) {
      setStatus(`Camera/AI could not start: ${e?.message || 'permission denied'}. Use manual entry below — test still counts.`);
      stopCamera();
    }
  };

  const startTest = () => { framesRef.current = []; setResult(null); recordingRef.current = true; setRecording(true); setStatus('Recording movement on this phone only. Do the test now, then tap Stop & Measure.'); };
  const stopTest = () => {
    recordingRef.current = false; setRecording(false);
    const manual = manualValue ? Number(manualValue) : undefined;
    const r = testId === 'bmi'
      ? analyseSession(testId, [], { heightCm, manualValue: manual })
      : analyseSession(testId, framesRef.current, { heightCm, distanceM, manualValue: manual });
    setResult(r); setStatus('Result ready. Coach check, then save or retest with same phone position.');
  };
  const save = () => {
    if (!result) return;
    const line = `${new Date().toLocaleString('en-IN')} · ${setup.label}: ${result.headline} · Confidence ${result.confidence}${manualValue ? ` · Manual/official: ${manualValue}` : ''}`;
    const next = [line, ...saved].slice(0, 30); setSaved(next);
    try { localStorage.setItem('smartpe_biomech_results', JSON.stringify(next)); } catch {}
  };

  return (
    <section className="space-y-4">
      <div className="bg-[#0D2B52] text-white rounded-3xl p-4 sm:p-5">
        <h2 className="text-xl sm:text-2xl font-black flex items-center gap-2"><Camera className="text-[#D4A017]" /> AI Camera Skill Lab</h2>
        <p className="text-sm text-slate-200 mt-1">Fitness + academy game skills. Phone camera measures movement on-device — <b>no video is uploaded or saved</b>. Only the result you save stays on this phone.</p>
        <p className="text-xs text-amber-200 mt-2 flex gap-1.5"><ShieldCheck size={15} /> One player only in frame. Other children stay behind camera. Coach manual score is official if camera and coach disagree.</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Camera tests">
        {BIOMECH_SETUPS.map((s) => (
          <button key={s.id} type="button" onClick={() => { setTestId(s.id); setResult(null); if (s.id === 'sprint') setDistanceM(50); if (s.id === 'agility') setDistanceM(20); if (s.id === 'run_600m') setDistanceM(600); }}
            className={`min-h-[44px] shrink-0 px-3 rounded-xl text-xs font-extrabold border ${testId === s.id ? 'bg-[#D4A017] text-[#0D2B52] border-[#D4A017]' : 'bg-white text-[#0D2B52] border-slate-300'}`}>
            {s.label}<span className="block text-[10px] font-bold opacity-70">{s.group}</span>
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white border-2 border-[#0D2B52] rounded-3xl p-4 space-y-3">
          <h3 className="font-black text-[#0D2B52]">1. Place phone correctly — {setup.label}</h3>
          {/* Top-view setup diagram */}
          <svg viewBox="0 0 320 150" className="w-full rounded-2xl bg-[#F5F7FA] border" role="img" aria-label={`Camera setup diagram for ${setup.label}`}>
            <rect x="118" y="18" width="84" height="104" rx="10" fill="none" stroke="#D4A017" strokeWidth="3" strokeDasharray="7 6" />
            <circle cx="160" cy="70" r="13" fill="#0D2B52" /><text x="160" y="105" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#0D2B52">PLAYER</text>
            <rect x="18" y="58" width="34" height="24" rx="5" fill="#0D2B52" /><text x="35" y="100" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#0D2B52">PHONE</text>
            <path d="M52 70 L112 70" stroke="#D4A017" strokeWidth="4" markerEnd="url(#arr)" />
            <defs><marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L7 3 L0 6 Z" fill="#D4A017" /></marker></defs>
            <text x="82" y="58" textAnchor="middle" fontSize="11" fontWeight="bold">{setup.distance}</text>
            <text x="160" y="142" textAnchor="middle" fontSize="11">{setup.angle}</text>
          </svg>
          <ul className="text-sm space-y-1.5">
            <li><b>Angle:</b> {setup.angle}</li><li><b>Distance:</b> {setup.distance}</li>
            <li><b>Phone height:</b> {setup.height}</li><li><b>Phone direction:</b> {setup.orientation} — use tripod / wall support, do not hold and walk</li>
            <li><b>Cover:</b> {setup.lane}</li><li><b>Measures:</b> {setup.metric}</li>
          </ul>
          <p className="text-xs bg-amber-50 border border-amber-300 rounded-xl p-2.5 flex gap-1.5"><TriangleAlert size={15} className="shrink-0" />{setup.honest}</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-bold">Player height (cm)<input type="number" min={80} max={220} value={heightCm} onChange={(e) => setHeightCm(Number(e.target.value))} className="mt-1 w-full min-h-[44px] border rounded-xl px-3 text-base" /></label>
            <label className="text-xs font-bold">Distance (m, run/agility)<input type="number" min={1} value={distanceM} onChange={(e) => setDistanceM(Number(e.target.value))} className="mt-1 w-full min-h-[44px] border rounded-xl px-3 text-base" /></label>
          </div>
          <label className="block text-xs font-bold"><Hand size={14} className="inline" /> Manual / official value ({setup.manual}){testId === 'bmi' ? ' — enter weight kg' : ''}
            <input inputMode="decimal" value={manualValue} onChange={(e) => setManualValue(e.target.value)} placeholder="Optional — coach score stays official" className="mt-1 w-full min-h-[44px] border rounded-xl px-3 text-base" /></label>
        </div>

        <div className="bg-slate-950 rounded-3xl p-3 space-y-3">
          <div className="relative aspect-video bg-slate-900 rounded-2xl overflow-hidden">
            <video ref={videoRef} playsInline muted className="absolute inset-0 w-full h-full object-cover" />
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
            {!cameraOn && <div className="absolute inset-0 grid place-items-center text-slate-300 text-center p-4"><div><VideoOff className="mx-auto mb-2" /><p className="text-sm font-bold">Camera preview here</p><p className="text-xs">Gold box = safe area. Full body inside it.</p></div></div>}
            {recording && <span className="absolute top-2 left-2 bg-red-600 text-white text-xs font-black px-2 py-1 rounded-full">● MEASURING</span>}
          </div>
          <div className={`rounded-xl p-3 text-sm font-bold ${framing.ready ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}`}>
            {framing.ready ? <CheckCircle2 size={16} className="inline mr-1" /> : <TriangleAlert size={16} className="inline mr-1" />}
            Framing {framing.score}/100 · Body {framing.bodyHeightPct}% of frame · Joints visible {framing.visibilityPct}%
            <span className="block font-semibold mt-0.5">{framing.messages.join(' · ')}</span>
          </div>
          <p className="text-slate-200 text-sm" aria-live="polite">{status}</p>
          <div className="flex flex-wrap gap-2">
            {!cameraOn
              ? <button type="button" onClick={startCamera} className="min-h-[48px] px-4 rounded-xl bg-[#D4A017] text-[#0D2B52] font-black flex items-center gap-2"><Camera size={18} /> Start camera</button>
              : <button type="button" onClick={stopCamera} className="min-h-[48px] px-4 rounded-xl bg-white font-black flex items-center gap-2"><VideoOff size={18} /> Camera off</button>}
            {cameraOn && !recording && <button type="button" onClick={startTest} className="min-h-[48px] px-4 rounded-xl bg-emerald-500 text-white font-black flex items-center gap-2"><Play size={18} /> Start test</button>}
            {recording && <button type="button" onClick={stopTest} className="min-h-[48px] px-4 rounded-xl bg-red-600 text-white font-black flex items-center gap-2"><Square size={18} /> Stop &amp; measure</button>}
            {testId === 'bmi' && <button type="button" onClick={stopTest} className="min-h-[48px] px-4 rounded-xl bg-emerald-500 text-white font-black">Calculate BMI</button>}
          </div>
          {result && (
            <div className="bg-white rounded-2xl p-4 space-y-2">
              <p className="text-xl font-black text-[#0D2B52]">{result.headline}</p>
              <p className="text-xs font-black uppercase">Confidence: {result.confidence}</p>
              <dl className="grid grid-cols-2 gap-2 text-sm">{result.metrics.map((m) => <div key={m.label} className="bg-[#F5F7FA] rounded-xl p-2"><dt className="text-xs font-bold text-slate-500">{m.label}</dt><dd className="font-black">{m.value}</dd></div>)}</dl>
              <p className="text-xs text-slate-600">{result.note}</p>
              <div className="flex gap-2">
                <button type="button" onClick={save} className="min-h-[44px] px-4 rounded-xl bg-[#0D2B52] text-white font-black">Save result on phone</button>
                <button type="button" onClick={() => { setResult(null); framesRef.current = []; }} className="min-h-[44px] px-4 rounded-xl border font-black flex items-center gap-1"><RotateCcw size={16} /> Retest</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {saved.length > 0 && (
        <div className="bg-white border rounded-3xl p-4">
          <h3 className="font-black text-[#0D2B52] flex items-center gap-2"><ClipboardCopy size={17} /> Saved on this phone (no video)</h3>
          <ul className="text-sm mt-2 space-y-1">{saved.slice(0, 8).map((s, i) => <li key={i} className="border-b py-1">{s}</li>)}</ul>
        </div>
      )}
      <p className="text-xs text-slate-600">Research basis: single-phone markerless pose (MediaPipe, 33 landmarks) is good for broad movement, jump and rep trends under fixed setup; precise joint angles, contact timing and ball speed need lab/high-speed systems. SmartPE therefore labels camera values as estimates and keeps coach/manual measurement official.</p>
    </section>
  );
};
export default AcademyCameraSkillLab;
