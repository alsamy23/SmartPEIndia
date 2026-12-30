import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase.ts';
import { validateLead, type LeadInput } from '../utils/contactLead.ts';

/**
 * Save a contact/pilot enquiry to Firestore `leads` so it is never lost
 * even if email delivery (Brevo) is not configured or fails.
 * Rules: validated create by anyone; read/delete super-admin only.
 */
export async function saveLead(input: LeadInput): Promise<{ ok: boolean; error?: string }> {
  const v = validateLead(input);
  if (!v.ok) return { ok: false, error: v.error };
  try {
    await addDoc(collection(db, 'leads'), { ...v.payload, createdAt: serverTimestamp() });
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not save your enquiry.' };
  }
}
